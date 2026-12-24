/**
 * The Steel traps (#5582, #5583), after `docs/art/5273-steel-traps-study.md`:
 * the Ranger leaves something on the ground, and it goes off later, away
 * from the Ranger. This is the trap kit, the five that spring once and are
 * gone (Barbed Trap, Viper's Nest, Tripwire, Snare and Piercing Trap), the
 * three that spring and pulse on (Flame, Dust and Spike Trap), Smoke Trap,
 * and Healing Spring, a trap by type only.
 *
 * - **The laid thing**, a `groundAura` drawn only from the Ranger's team's
 *   own trap list (the host sends a foe none): one small flat shape at the
 *   centre, lit from the north-west with a short south-east shadow, still.
 *   The coil, the nest, the wire, the noose, the bodkin, the pot, the bag,
 *   the board, the bomb. No trigger ring: the trigger radius is not on the
 *   wire. When the trap leaves the list it fades as it lay, never a spring.
 *   The pulse area a sprung trap leaves under the same id is not `armed`, so
 *   it draws none (`areaArtOf`): the renderer's plain area, for everyone.
 * - **The well** (Healing Spring), a `groundPulse` everyone sees: a ring of
 *   water and ten stones round the renderer's icon, and the welling at each
 *   pulse on its schedule, whether or not anyone was healed.
 * - **The gather** (the cast): four bits of the trap drawn in to the
 *   Ranger's rim at the diagonals over the bar, gone under the body at the
 *   release.
 * - **The spring**, at the trap's centre (the message's `area`), over the
 *   renderer's area flash: the snap, the lash, the twang, the cinch, the
 *   bolt, the flare, the billow, the spikes, the smoke. Each later pulse of a
 *   sprung trap is its own message and replays the spring. The laying
 *   message has no hits and draws nothing.
 * - **The marks** on each body hit, keyed on its own fields, in the colour
 *   of the renderer's cue each hands over to: the nick (`damage`), the jaw
 *   (`crippled`), the bleed (`bleeding`), the fangs (`poison`), the lick
 *   (`burned`), the veil (`blind`, its star with `dazed`), the snuff
 *   (`interrupted`), the rise (`healed`), and Tripwire's trip or Spike
 *   Trap's heave (`knocked`) in the nick's place. Every mark faces the trap,
 *   never the Ranger, so a dead owner's trap draws the same.
 *
 * Nothing reaches a body's bar line (`underLine`); the spring holds under
 * the smallest body's standing on the trap's centre and, in each sprung
 * body's column, under that body's own line (`underLines`). No amount
 * drives a look, and nothing of ours loops.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { DROP_COLOUR, DUST_COLOUR, SMOKE_COLOUR, SPARK_COLOUR } from "./body-conditions.js";
import type { Box } from "./graphics-cull.js";
import { capped, clamp01, easeOut, TURN } from "./signature-kit.js";
import type {
  CastArt,
  GroundAuraArt,
  GroundAuraFrame,
  GroundPulseArt,
  GroundPulseFrame,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { underLine } from "./spirit-weapon-vocab.js";
import { OVER_HEAD, PLAIN, type Arrow } from "./steel-arrows.js";
import { pinned } from "./steel-interrupts.js";
import {
  CHAR,
  EMBER,
  EMBER_TIP,
  paintEmber,
  paintTongue,
  VENOM,
  VENOM_DARK,
} from "./steel-venoms.js";
import {
  along,
  CASTER_TALL,
  ELITE_GOLD,
  ENERGY,
  headAt,
  IRON,
  IRON_DARK,
  SPARK,
  star,
  STEEL,
  STEEL_EDGE,
  step,
  turn,
} from "./steel-vocab.js";
import { castAlpha, castK, topOf } from "./steel-wild.js";

const X: Point = { x: 1, y: 0 };
const Y: Point = { x: 0, y: 1 };

/** Board I's wood and rope, the study's `TRAP`. */
const WOOD_LIT = 0xa8845a;
const WOOD_DARK = 0x3a2a18;
const TWIG = 0x6e5432;
const ROPE = 0xc8a874;
const ROPE_DARK = 0x5e4a2c;
const WOOD = 0x7a5a36;
const CLAY = 0x6a4030;
const CLAY_LIT = 0x9a6444;
const GRIT = 0xa39478;
const GRIT_LIT = 0xc4b698;
const GRIT_DARK = 0x4a4234;
const BOMB = 0x2c2c36;
const BOMB_LIT = 0x5a5a6a;
/** The blind cue's smoke edge: `SMOKE_COLOUR`'s own rim. */
const SMOKE_EDGE = 0x7d7d99;
export const WATER = 0x9fe0d6;
const WATER_DEEP = 0x2e6e68;
const STONE = 0x9a958a;
const STONE_DARK = 0x45413a;
/** The bleed's dark edge under the cue's drop red. */
const BLOOD_DARK = 0x3a0e0c;
const SHADOW = 0x000000;
const SHADOW_ALPHA = 0.35;

/** The way Tripwire's wire runs on screen: a little off level, so it is never read as a bar. */
export const WIRE: Point = { x: Math.cos(-0.32), y: Math.sin(-0.32) };
/** The share of the renderer's pool the laid thing keeps under it. */
export const POOL_SHARE = 0.8;
/** How long a laid thing takes to fade once its trap is gone, s. */
export const LAID_FADE = 0.3;
/** The farthest a laid thing reaches from its centre, u: the noose's peg. */
const LAID_REACH = 18;
/** The smallest standing body: the spring holds under its bar line on the trap's centre. */
export const SMALL_TALL = 10;
/** How far either side of a body its bar line reaches, u: half the health bar and a little over. */
export const LINE_HALF = 22;
/** How far past the spring's area a mark reaches, u: the trip along a lying body, the bleed's drops. */
const MARK_REACH = 40;
/** How long each mark lasts, s. */
const NICK_SECONDS = 0.4;
const MARK_SECONDS = 0.5;
const KNOCK_SECONDS = 0.4;
const LICK_SECONDS = 0.45;
const SNUFF_SECONDS = 0.4;
const RISE_SECONDS = 0.6;
/** Where the well's stones sit, u: outside the icon a pulse area keeps at its centre. */
export const WELL_R = 15;
/** How long the welling takes at each pulse, s. */
export const WELLING_SECONDS = 0.6;
/** Nothing caps a point by a body's line: the held painter has done it. */
const NO_TOP = -Infinity;
/** Under reduced motion a spring and its marks hold this far through. */
const STILL_K = 0.5;

// --- Shapes ------------------------------------------------------------------------

function on(c: Point, r: number, a: number): Point {
  return { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r };
}

function unitAt(a: number): Point {
  return { x: Math.cos(a), y: Math.sin(a) };
}

function ellipse(c: Point, rx: number, ry: number, count = 16): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const a = (index / count) * TURN;
    return { x: c.x + Math.cos(a) * rx, y: c.y + Math.sin(a) * ry };
  });
}

function arc(c: Point, r: number, from: number, to: number, count = 8): Point[] {
  return Array.from({ length: count + 1 }, (_, index) =>
    on(c, r, from + ((to - from) * index) / count),
  );
}

function line(
  painter: SignaturePainter,
  points: readonly Point[],
  width: number,
  colour: number,
  alpha: number,
): void {
  painter.lineStyle(width, colour, alpha);
  painter.strokePoints(points, false);
}

function ring(
  painter: SignaturePainter,
  c: Point,
  r: number,
  width: number,
  colour: number,
  alpha: number,
): void {
  painter.lineStyle(width, colour, alpha);
  painter.strokeCircle(c.x, c.y, r);
}

/** The short south-east shadow every laid thing casts, `rx` u wide. */
function shadow(painter: SignaturePainter, c: Point, rx: number, ry: number, alpha: number): void {
  painter.fillStyle(SHADOW, SHADOW_ALPHA * alpha);
  painter.fillPoints(ellipse({ x: c.x + 0.84, y: c.y + 1.12 }, rx, ry), true);
}

/** An upright steel point standing `h` u off its foot `b`, `w` u wide, iron-edged, lit on its west face. */
function point(painter: SignaturePainter, b: Point, h: number, w: number, alpha: number): void {
  const tip = { x: b.x, y: b.y - h };
  const left = { x: b.x - w, y: b.y };
  const right = { x: b.x + w, y: b.y };
  painter.fillStyle(IRON, alpha);
  painter.fillPoints([left, tip, right], true);
  painter.lineStyle(0.6, IRON_DARK, alpha);
  painter.strokePoints([left, tip, right], true);
  painter.fillStyle(STEEL, alpha);
  painter.fillPoints([{ x: b.x - w * 0.75, y: b.y }, tip, b], true);
  line(painter, [{ x: tip.x, y: tip.y + h * 0.4 }, tip], 0.6, STEEL_EDGE, alpha);
}

/** A venom drop at `p` flying along `d`: a bead with a tail `long` u back, edged dark. */
function drop(
  painter: SignaturePainter,
  p: Point,
  d: Point,
  long: number,
  r: number,
  alpha: number,
): void {
  const across = turn(d, Math.PI / 2);
  const tail = step(p, d, -long);
  painter.fillStyle(VENOM_DARK, alpha);
  painter.fillPoints([tail, step(p, across, r * 0.9), step(p, across, -r * 0.9)], true);
  painter.fillCircle(p.x, p.y, r + 0.5);
  painter.fillStyle(VENOM, alpha);
  painter.fillPoints(
    [step(tail, d, 0.6), step(p, across, r * 0.6), step(p, across, -r * 0.6)],
    true,
  );
  painter.fillCircle(p.x, p.y, r);
}

/** A peg seen from above: a dark disc, a lit cap. */
function peg(painter: SignaturePainter, q: Point, alpha: number): void {
  shadow(painter, q, 2, 1.6, alpha);
  painter.fillStyle(WOOD_DARK, alpha);
  painter.fillCircle(q.x, q.y, 1.9);
  painter.fillStyle(WOOD_LIT, alpha);
  painter.fillCircle(q.x - 0.4, q.y - 0.4, 1.2);
}

// --- The laid things: small, flat, lit, still --------------------------------------

/** The coil: Barbed Trap. An iron ring r 6.5 u with eight barbs out, the north-west arc lit. */
function coil(painter: SignaturePainter, p: Point, alpha: number): void {
  shadow(painter, p, 7.5, 6, alpha);
  ring(painter, p, 6.5, 2.4, IRON_DARK, alpha);
  for (let index = 0; index < 8; index += 1) {
    const a = (index * TURN) / 8 + 0.2;
    const b = on(p, 6.5, a);
    const out = unitAt(a);
    const side = turn(out, Math.PI / 2);
    painter.fillStyle(IRON, alpha);
    painter.fillPoints([step(b, side, 1.1), step(b, out, 3), step(b, side, -1.1)], true);
    line(painter, [b, step(b, out, 2.6)], 0.6, STEEL, alpha);
  }
  ring(painter, p, 6.5, 1.1, STEEL, alpha);
  line(painter, arc(p, 6.5, Math.PI * 0.95, Math.PI * 1.55), 0.7, STEEL_EDGE, alpha);
}

/** The coil of the nest, from its rim in to its head. */
function nestCoil(p: Point): Point[] {
  return Array.from({ length: 27 }, (_, k) => on(p, 4.6 - k * 0.15, k * 0.42));
}

/** The nest: Viper's Nest. A ring of twigs r 7 u, a venom-green coil inside it, the head at the middle. */
function nest(painter: SignaturePainter, p: Point, alpha: number): void {
  shadow(painter, p, 8, 6, alpha);
  for (let index = 0; index < 11; index += 1) {
    const a = (index * TURN) / 11;
    const q = on(p, 6.8, a);
    const tangent = turn(unitAt(a), Math.PI / 2 + 0.3);
    line(painter, [step(q, tangent, -2.6), step(q, tangent, 2.6)], 1.6, WOOD_DARK, alpha);
    const lit = index % 3 === 0 ? WOOD_LIT : TWIG;
    line(painter, [step(q, tangent, -2.2), step(q, tangent, 2.2)], 0.9, lit, alpha);
  }
  const coilPoints = nestCoil(p);
  line(painter, coilPoints, 2.4, VENOM_DARK, alpha);
  line(painter, coilPoints, 1.4, VENOM, alpha);
  const head = coilPoints[coilPoints.length - 1] ?? p;
  painter.fillStyle(VENOM, alpha);
  painter.fillCircle(head.x, head.y, 1.3);
}

/** The wire's two pegs, 16 u apart along `WIRE`. */
function wireEnds(p: Point): [Point, Point] {
  return [step(p, WIRE, -8), step(p, WIRE, 8)];
}

/** The wire: Tripwire. Two pegs and a taut steel line between them. */
function wire(painter: SignaturePainter, p: Point, alpha: number): void {
  const [l, r] = wireEnds(p);
  const sink = { x: 0.6, y: 0.8 };
  line(painter, [step(l, sink, 1), step(r, sink, 1)], 0.8, SHADOW, SHADOW_ALPHA * alpha);
  peg(painter, l, alpha);
  peg(painter, r, alpha);
  line(painter, [l, r], 1.1, IRON_DARK, alpha);
  line(painter, [l, r], 0.5, STEEL_EDGE, alpha);
}

/** Where the noose's knot and peg lie for a loop of radius `r` round `p`. */
function nooseEnds(p: Point): { knot: Point; peg: Point } {
  const knot = on(p, 5.5, 0.3);
  return { knot, peg: step(knot, unitAt(0.3), 6) };
}

/** The noose: Snare. A rope loop r 5.5 u and its tail to a peg. */
function noose(painter: SignaturePainter, p: Point, alpha: number): void {
  const ends = nooseEnds(p);
  shadow(painter, p, 6.5, 5, alpha);
  ring(painter, p, 5.5, 2.4, ROPE_DARK, alpha);
  ring(painter, p, 5.5, 1.3, ROPE, alpha);
  line(painter, [ends.knot, ends.peg], 2.2, ROPE_DARK, alpha);
  line(painter, [ends.knot, ends.peg], 1.1, ROPE, alpha);
  painter.fillStyle(ROPE, alpha);
  painter.fillCircle(ends.knot.x, ends.knot.y, 1.5);
  peg(painter, ends.peg, alpha);
}

/** The bodkin's iron plate. */
function plate(painter: SignaturePainter, p: Point, alpha: number): void {
  painter.fillStyle(IRON_DARK, alpha);
  painter.fillPoints(ellipse(p, 4.6, 3.4), true);
}

/** The bodkin: Piercing Trap. One long steel point standing 8 u on an iron plate. */
function bodkin(painter: SignaturePainter, p: Point, alpha: number): void {
  shadow(painter, p, 5.5, 4, alpha);
  plate(painter, p, alpha);
  painter.fillStyle(IRON, alpha);
  painter.fillPoints(ellipse({ x: p.x - 0.35, y: p.y - 0.35 }, 3.6, 2.5), true);
  point(painter, { x: p.x, y: p.y + 0.8 }, 8, 2, alpha);
}

/** The pot: Flame Trap. A clay pot r 5.8 u seen from above, its lid split by an ember cross. */
function pot(painter: SignaturePainter, p: Point, alpha: number): void {
  shadow(painter, p, 6.5, 5, alpha);
  painter.fillStyle(CLAY, alpha);
  painter.fillCircle(p.x, p.y, 5.8);
  painter.fillStyle(CLAY_LIT, alpha);
  painter.fillCircle(p.x - 1.2, p.y - 1.2, 3.6);
  ring(painter, p, 5.8, 0.8, WOOD_DARK, alpha);
  for (const [half, width, colour] of [
    [2.8, 1.8, CHAR],
    [2.4, 0.9, EMBER],
  ] as const) {
    line(painter, [step(p, X, -half), step(p, X, half)], width, colour, alpha);
    line(painter, [step(p, Y, -half), step(p, Y, half)], width, colour, alpha);
  }
  painter.fillStyle(EMBER_TIP, alpha);
  painter.fillCircle(p.x, p.y, 0.9);
}

/** The bag: Dust Trap. A lumpy grit sack, dark under-lumps, a lit north-west face, its neck tied north. */
function bag(painter: SignaturePainter, p: Point, alpha: number): void {
  const lumps = [
    [-2.4, 1, 4],
    [2.4, 1.2, 3.8],
    [0, -1, 4.2],
  ] as const;
  shadow(painter, p, 7, 5, alpha);
  painter.fillStyle(GRIT_DARK, alpha);
  for (const [dx, dy, r] of lumps) {
    painter.fillCircle(p.x + dx, p.y + dy, r + 0.6);
  }
  painter.fillStyle(GRIT, alpha);
  for (const [dx, dy, r] of lumps) {
    painter.fillCircle(p.x + dx, p.y + dy, r);
  }
  painter.fillStyle(GRIT_LIT, alpha);
  painter.fillCircle(p.x - 1.4, p.y - 1.6, 2.2);
  const neck = { x: p.x, y: p.y - 4.8 };
  line(painter, [step(neck, X, -1.6), step(neck, X, 1.6)], 1.6, ROPE_DARK, alpha);
  painter.fillStyle(GRIT, alpha);
  painter.fillPoints(
    [
      step(neck, X, -1.8),
      { x: neck.x + 1.2, y: neck.y - 3 },
      { x: neck.x - 1.2, y: neck.y - 3 },
      step(neck, X, 1.8),
    ],
    true,
  );
}

/** The board: Spike Trap, the elite. A plank 12 u across, gold-rimmed, a three-by-three grid of short points. */
function board(painter: SignaturePainter, p: Point, alpha: number): void {
  const plank = (inset: number): Point[] => [
    { x: p.x - 6 + inset, y: p.y - 4.8 + inset },
    { x: p.x + 6 - inset, y: p.y - 4.8 + inset },
    { x: p.x + 6 - inset, y: p.y + 4.8 - inset },
    { x: p.x - 6 + inset, y: p.y + 4.8 - inset },
  ];
  shadow(painter, p, 7.5, 5.5, alpha);
  painter.fillStyle(WOOD_DARK, alpha);
  painter.fillPoints(plank(0), true);
  painter.fillStyle(WOOD, alpha);
  painter.fillPoints(plank(0.8), true);
  painter.lineStyle(0.8, ELITE_GOLD, alpha);
  painter.strokePoints(plank(0), true);
  for (let i = -1; i <= 1; i += 1) {
    for (let j = -1; j <= 1; j += 1) {
      point(painter, { x: p.x + i * 3.6, y: p.y + j * 3 + 1 }, 2.8, 0.9, alpha);
    }
  }
}

/** The bomb: Smoke Trap, the elite. A dark clay ball r 5.2 u under a gold band, a lit cap, its fuse unlit. */
function bomb(painter: SignaturePainter, p: Point, alpha: number): void {
  const fuse = on(p, 5, -Math.PI / 4);
  shadow(painter, p, 6, 4.6, alpha);
  painter.fillStyle(BOMB, alpha);
  painter.fillCircle(p.x, p.y, 5.2);
  painter.fillStyle(BOMB_LIT, alpha);
  painter.fillCircle(p.x - 1.5, p.y - 1.5, 2.2);
  ring(painter, p, 3.6, 0.8, ELITE_GOLD, alpha);
  line(
    painter,
    [fuse, on(fuse, 3.2, -1.1), on(on(fuse, 3.2, -1.1), 4.6, -0.4)],
    1,
    ROPE_DARK,
    alpha,
  );
}

/** The well: Healing Spring. A ring of water r 12 to 15 u and ten stones on it, round the renderer's icon. */
function well(painter: SignaturePainter, p: Point, alpha: number): void {
  ring(painter, { x: p.x + 0.84, y: p.y + 1.12 }, WELL_R, 4, SHADOW, 0.3 * alpha);
  ring(painter, p, WELL_R - 1.5, 4, WATER_DEEP, alpha);
  ring(painter, p, WELL_R - 2, 1.6, WATER, 0.85 * alpha);
  for (let index = 0; index < 10; index += 1) {
    const q = on(p, WELL_R, (index * TURN) / 10 + 0.3);
    painter.fillStyle(STONE_DARK, alpha);
    painter.fillCircle(q.x, q.y, 2.2);
    painter.fillStyle(STONE, alpha);
    painter.fillCircle(q.x - 0.4, q.y - 0.5, 1.5);
  }
}

// --- The gather: the cast ----------------------------------------------------------

/** How far out the gather's bits start past the rim, and where they end inside it, u. */
const GATHER_FROM = 14;
const GATHER_TO = 1;
const BIT_SCALE = 1.6;

/** One bit of a trap at `p`, `d` the way in, as the gather draws it. */
type Bit = (painter: SignaturePainter, p: Point, d: Point, alpha: number) => void;

const BARB_BIT: Bit = (painter, p, d, alpha) => {
  const s = BIT_SCALE;
  const side = turn(d, 1.6);
  painter.fillStyle(STEEL, alpha);
  painter.fillPoints([step(p, side, 1.3 * s), step(p, d, -2.8 * s), step(p, side, -1.3 * s)], true);
};
const VENOM_BIT: Bit = (painter, p, d, alpha) => {
  drop(painter, p, { x: -d.x, y: -d.y }, 2.4 * BIT_SCALE, 1.1 * BIT_SCALE, alpha);
};
const PEG_BIT: Bit = (painter, p, _d, alpha) => {
  painter.fillStyle(WOOD_DARK, alpha);
  painter.fillCircle(p.x, p.y, 1.9 * BIT_SCALE);
  painter.fillStyle(WOOD_LIT, alpha);
  painter.fillCircle(p.x - 0.6, p.y - 0.6, 1.2 * BIT_SCALE);
};
const LOOP_BIT: Bit = (painter, p, _d, alpha) => {
  ring(painter, p, 1.6 * BIT_SCALE, 1.4, ROPE, alpha);
};
const POINT_BIT: Bit = (painter, p, _d, alpha) => {
  point(painter, { x: p.x, y: p.y + 1.6 * BIT_SCALE }, 4 * BIT_SCALE, 1.1 * BIT_SCALE, alpha);
};
const EMBER_BIT: Bit = (painter, p, _d, alpha) => {
  paintEmber(painter, p, 1.3 * BIT_SCALE, NO_TOP, alpha);
};
const GRIT_BIT: Bit = (painter, p, _d, alpha) => {
  painter.fillStyle(GRIT_DARK, alpha);
  painter.fillCircle(p.x, p.y, 2 * BIT_SCALE);
  painter.fillStyle(GRIT, alpha);
  painter.fillCircle(p.x, p.y, 1.4 * BIT_SCALE);
};
const SPIKE_BIT: Bit = (painter, p, _d, alpha) => {
  point(painter, { x: p.x, y: p.y + 1.2 * BIT_SCALE }, 3 * BIT_SCALE, BIT_SCALE, alpha);
};
const BOMB_BIT: Bit = (painter, p, _d, alpha) => {
  painter.fillStyle(BOMB, alpha);
  painter.fillCircle(p.x, p.y, 1.8 * BIT_SCALE);
  painter.fillStyle(ELITE_GOLD, alpha);
  painter.fillCircle(p.x, p.y, 0.8 * BIT_SCALE);
};
const STONE_BIT: Bit = (painter, p, _d, alpha) => {
  painter.fillStyle(STONE_DARK, alpha);
  painter.fillCircle(p.x, p.y, 1.7 * BIT_SCALE);
  painter.fillStyle(WATER, alpha);
  painter.fillCircle(p.x, p.y, 1.1 * BIT_SCALE);
};

/** The gather: four bits drawn in from r+14 to the rim at the four diagonals over the bar. */
function gather(bit: Bit): CastArt {
  return {
    paintGround(painter, frame) {
      const alpha = castAlpha(frame.beat, frame.reducedMotion);
      if (alpha <= 0) {
        return;
      }
      const k = castK(frame.beat, frame.reducedMotion);
      const held = underLine(painter, frame.feet.y - CASTER_TALL - OVER_HEAD);
      const reach = ACTOR_RADIUS + GATHER_FROM - (GATHER_FROM - GATHER_TO) * k;
      for (let index = 0; index < 4; index += 1) {
        const a = Math.PI / 4 + (index * Math.PI) / 2;
        const p = on(frame.feet, reach, a);
        held.fillStyle(SHADOW, 0.3 * alpha);
        held.fillCircle(p.x + 0.8, p.y + 1.1, 3.2);
        bit(held, p, unitAt(a), alpha * (0.6 + 0.4 * k));
      }
    },
    paintAir() {
      // Nothing in the hands: the trap is laid at the feet.
    },
  };
}

// --- The standing trap -------------------------------------------------------------

type Laid = (painter: SignaturePainter, p: Point, alpha: number) => void;

/** The laid thing standing for the Ranger's team: still, at the centre, no edge of ours. */
function laidAura(laid: Laid): GroundAuraArt {
  return {
    paintGround(painter, frame: GroundAuraFrame) {
      if (frame.clock < frame.endsAt) {
        laid(painter, frame, 1);
      }
    },
    paintEdge() {
      // No trigger ring: its radius is not on the wire. The edge is the renderer's.
    },
    paintAftermath(painter, frame, alpha) {
      laid(painter, frame, alpha);
    },
    poolShare: () => POOL_SHARE,
    aftermathSeconds: LAID_FADE,
    bounds: (x, y) => ({
      left: x - LAID_REACH,
      top: y - LAID_REACH,
      right: x + LAID_REACH,
      bottom: y + LAID_REACH,
    }),
  };
}

// --- The springs: at the trap's centre ---------------------------------------------

/** A spring at `p`, `k` 0..1 through, faded `alpha`, for an area `radius` px across. */
type Spring = (
  painter: SignaturePainter,
  p: Point,
  k: number,
  alpha: number,
  radius: number,
) => void;

/** The snap: the coil broken open, its barbs thrown out flat 7 to 17 u, four bleeding flecks. */
const snap: Spring = (painter, p, k, alpha) => {
  const fade = alpha * (1 - 0.5 * k);
  ring(painter, p, 4 + 3 * k, 1.4, IRON, fade * 0.8);
  for (let index = 0; index < 8; index += 1) {
    const a = (index * TURN) / 8 + 0.2 + 0.25 * k;
    const out = unitAt(a);
    const b = on(p, 7 + 10 * k, a);
    const side = turn(out, Math.PI / 2);
    line(painter, [step(b, out, -3.5), b], 0.7, STEEL, fade * 0.6);
    painter.fillStyle(STEEL, fade);
    painter.fillPoints([step(b, side, 1.2), step(b, out, 3), step(b, side, -1.2)], true);
  }
  painter.fillStyle(DROP_COLOUR, fade);
  for (let index = 0; index < 4; index += 1) {
    const q = on(p, 4 + 7 * k, (index * TURN) / 4 + 0.7);
    painter.fillCircle(q.x, q.y, 1.1);
  }
};

/** A serpent's S-curve from `p` along `d`, `long` u, venom green, its head a drop. */
function serpent(painter: SignaturePainter, p: Point, d: Point, long: number, alpha: number): void {
  const side = turn(d, Math.PI / 2);
  const points = Array.from({ length: 13 }, (_, index) => {
    const t = index / 12;
    return step(step(p, d, long * t), side, 2.4 * Math.sin(t * TURN * 1.1) * (1 - 0.4 * t));
  });
  line(painter, points, 2.6, VENOM_DARK, alpha);
  line(painter, points, 1.5, VENOM, alpha);
  const head = points[points.length - 1] ?? p;
  drop(painter, head, d, 2.2, 1.5, alpha);
  painter.fillStyle(CHAR, alpha);
  painter.fillCircle(head.x, head.y, 0.5);
}

/** The lash: three venom serpents strike out of the nest along the ground, 6 to 24 u. */
const lash: Spring = (painter, p, k, alpha) => {
  const fade = alpha * (1 - 0.45 * k);
  painter.fillStyle(VENOM_DARK, 0.6 * fade);
  painter.fillCircle(p.x, p.y, 4);
  for (let index = 0; index < 3; index += 1) {
    serpent(painter, p, unitAt(-Math.PI / 2 + 0.5 + (index * TURN) / 3), 6 + 18 * k, fade);
  }
};

/** The twang: the wire parts at its middle and each half whips back to its peg, curling. */
const twang: Spring = (painter, p, k, alpha) => {
  const fade = alpha * (1 - 0.4 * k);
  const [l, r] = wireEnds(p);
  const side = turn(WIRE, Math.PI / 2);
  const reach = 8 * (1 - 0.45 * k);
  peg(painter, l, alpha);
  peg(painter, r, alpha);
  for (const [end, sign] of [
    [l, 1],
    [r, -1],
  ] as const) {
    const tip = step(step(end, WIRE, sign * reach), side, -7 * k);
    const mid = step(step(end, WIRE, sign * reach * 0.6), side, 4 * k);
    const curve = Array.from({ length: 9 }, (_, index) => {
      const t = index / 8;
      const u = 1 - t;
      return {
        x: u * u * end.x + 2 * u * t * mid.x + t * t * tip.x,
        y: u * u * end.y + 2 * u * t * mid.y + t * t * tip.y,
      };
    });
    line(painter, curve, 1.8, IRON_DARK, fade);
    line(painter, curve, 0.9, STEEL_EDGE, fade);
    star(painter, tip, 2.2, SPARK, fade);
  }
  for (const sign of [-1, 1]) {
    const q = step(step(p, side, -(3 + 6 * k)), WIRE, sign * 2.5);
    line(painter, [step(q, side, 3), q], 0.8, STEEL_EDGE, fade);
  }
};

/** The cinch: the noose drawn tight to its peg, r 6 to 2 u, four lash ticks round it. */
const cinch: Spring = (painter, p, k, alpha) => {
  const r = 6 - 4 * k;
  const fade = alpha * (1 - 0.3 * k);
  const knot = on(p, r, 0.3);
  const { peg: at } = nooseEnds(p);
  peg(painter, at, alpha);
  ring(painter, p, r, 2.4, ROPE_DARK, fade);
  ring(painter, p, r, 1.3, ROPE, fade);
  line(painter, [knot, at], 2.2, ROPE_DARK, fade);
  line(painter, [knot, at], 1.1, ROPE, fade);
  for (let index = 0; index < 4; index += 1) {
    const a = (index * TURN) / 4 + 0.9;
    line(painter, [on(p, r + 2, a), on(p, r + 5, a)], 0.8, ROPE, fade * 0.8);
  }
};

/** The bolt: the bodkin driven up off its plate, a spark at its tip and two shards thrown off. */
const bolt: Spring = (painter, p, k, alpha) => {
  const h = 8 + 8 * Math.sin((Math.PI / 2) * Math.min(1, k * 1.6));
  const fade = alpha * (1 - 0.3 * k);
  const tip = { x: p.x, y: p.y - h - 0.8 };
  plate(painter, p, fade);
  point(painter, { x: p.x, y: p.y + 0.8 }, h, 2.2, fade);
  star(painter, tip, 3.4, SPARK, fade);
  for (const a of [-2.4, -0.7]) {
    const d = unitAt(a);
    line(painter, [step(tip, d, 2), step(tip, d, 5)], 0.7, STEEL_EDGE, fade);
  }
};

/** The flare: board H's tongue three times off the pot, 9 to 15 u up, and six embers rising under the line. */
const flare: Spring = (painter, p, k, alpha) => {
  const h = 9 + 6 * Math.sin(Math.PI * k);
  const fade = alpha * (1 - 0.4 * k);
  painter.fillStyle(EMBER, 0.25 * fade);
  painter.fillCircle(p.x, p.y, 7);
  paintTongue(
    painter,
    step(p, X, -3),
    unitAt(-Math.PI / 2 - 0.25),
    { h: h * 0.75, w: 2.2 },
    NO_TOP,
    fade,
  );
  paintTongue(
    painter,
    step(p, X, 3),
    unitAt(-Math.PI / 2 + 0.25),
    { h: h * 0.75, w: 2.2 },
    NO_TOP,
    fade,
  );
  paintTongue(painter, p, { x: 0, y: -1 }, { h, w: 2.8 }, NO_TOP, fade);
  for (let index = 0; index < 6; index += 1) {
    const q = { x: p.x + (index - 2.5) * 2.6, y: p.y - (5 + 8 * k + (index % 2) * 1.5) };
    paintEmber(painter, q, 1.1, NO_TOP, fade * (1 - 0.4 * k));
  }
};

/** A soft cloud of four discs round `p`, `r` u, edged `dark`. */
function cloud(
  painter: SignaturePainter,
  p: Point,
  r: number,
  fill: number,
  dark: number,
  alpha: number,
): void {
  const parts = [
    [-0.75, 0.2, 0.7],
    [0.75, 0.25, 0.65],
    [0, -0.3, 1],
    [0, 0.45, 0.6],
  ] as const;
  painter.fillStyle(dark, 0.9 * alpha);
  for (const [dx, dy, share] of parts) {
    painter.fillCircle(p.x + r * dx, p.y + r * dy, r * share + 0.6);
  }
  painter.fillStyle(fill, alpha);
  for (const [dx, dy, share] of parts) {
    painter.fillCircle(p.x + r * dx, p.y + r * dy, r * share);
  }
}

/** The billow: eight grit clouds rolling out low from the bag to 0.45 of the area, under the bodies. */
const billow: Spring = (painter, p, k, alpha, radius) => {
  const fade = alpha * (1 - 0.55 * k);
  cloud(painter, p, 4.5, GRIT_LIT, GRIT_DARK, fade);
  for (let index = 0; index < 8; index += 1) {
    const q = on(p, 6 + (radius * 0.45 - 6) * k, (index * TURN) / 8 + 0.4);
    cloud(painter, q, 2.6 + 1.6 * k, GRIT, GRIT_DARK, 0.85 * fade);
  }
};

/** Where the spikes stand off the board, u, and how tall each is at full thrust. */
const SPIKES = [
  [-7, 1, 9],
  [-3.5, -2.5, 12],
  [0, 2, 15],
  [3.5, -2.5, 12.5],
  [7, 1, 9.5],
  [-3, 5, 10],
  [3.5, 5.5, 10.5],
] as const;

/** The spikes: seven steel points thrust up 9 to 15 u round the elite's gold ring, settling a little. */
const spikes: Spring = (painter, p, k, alpha) => {
  const up = k < 0.25 ? k / 0.25 : 1 - (0.3 * (k - 0.25)) / 0.75;
  const fade = alpha * (1 - 0.3 * k);
  ring(painter, p, 8, 0.9, ELITE_GOLD, 0.9 * fade);
  for (const [dx, dy, h] of SPIKES) {
    point(painter, { x: p.x + dx, y: p.y + dy }, h * Math.max(0.2, up), 2.1, fade);
  }
};

/** The smoke: a ring of the blind cue's dark clouds rolling out low to 0.5 of the area round the gold ring. */
const smoke: Spring = (painter, p, k, alpha, radius) => {
  const fade = alpha * (1 - 0.5 * k);
  ring(painter, p, 7, 0.9, ELITE_GOLD, 0.9 * fade);
  cloud(painter, p, 5, SMOKE_COLOUR, SMOKE_EDGE, 0.95 * fade);
  for (let index = 0; index < 10; index += 1) {
    const q = on(p, 8 + (radius * 0.5 - 8) * k, (index * TURN) / 10);
    cloud(painter, q, 3 + 2 * k, SMOKE_COLOUR, SMOKE_EDGE, 0.8 * fade);
  }
};

/** The welling: water rising off the stones and a ripple running out to the area's edge, `k` through. */
function welling(
  painter: SignaturePainter,
  p: Point,
  radius: number,
  k: number,
  alpha: number,
): void {
  const fade = alpha * (1 - 0.6 * k);
  ring(painter, p, WELL_R + (radius - WELL_R) * k, 1.2, WATER, 0.85 * fade);
  ring(painter, p, WELL_R + (radius - WELL_R) * 0.6 * k, 0.7, WATER, 0.5 * fade);
  ring(painter, p, WELL_R - 1.5, 3, WATER, 0.6 * fade);
  for (let index = 0; index < 6; index += 1) {
    const q = on(p, WELL_R - 1.5, (index * TURN) / 6 + 0.55);
    const y = q.y - (2 + 4 * Math.sin(Math.PI * k));
    painter.fillStyle(WATER_DEEP, fade);
    painter.fillCircle(q.x, y, 1.3);
    painter.fillStyle(WATER, fade);
    painter.fillCircle(q.x, y, 0.85);
  }
}

// --- The marks on each body the spring took ----------------------------------------

/** The body's rim point facing the trap, a little low: where the ground bit it. */
function bitten(t: Point, trap: Point): Point {
  const toward = Math.hypot(trap.x - t.x, trap.y - t.y) > 1e-6 ? along(t, trap) : { x: 1, y: 0 };
  return { x: t.x + toward.x * (ACTOR_RADIUS - 1), y: t.y + toward.y * (ACTOR_RADIUS - 1) + 3 };
}

/** The legs: the body's south rim, where its disc meets the ground. */
function legs(t: Point): Point {
  return { x: t.x, y: t.y + ACTOR_RADIUS };
}

/** The nick: a steel chevron on the rim facing the trap, pointing up out of the ground, and a spark. */
function nick(painter: SignaturePainter, t: Point, trap: Point, alpha: number): void {
  const b = bitten(t, trap);
  const chevron = [
    { x: b.x - 3.6 * 0.82, y: b.y + 3.6 * 0.57 },
    { x: b.x, y: b.y - 2.4 },
    { x: b.x + 3.6 * 0.82, y: b.y + 3.6 * 0.57 },
  ];
  line(painter, chevron, 2.6, IRON_DARK, alpha);
  line(painter, chevron, 1.3, STEEL_EDGE, alpha);
  star(painter, { x: b.x, y: b.y - 3.4 }, 2.8, SPARK, alpha * 0.95);
}

/** The jaw: two steel jaws closing on the south rim like a clamp, two puffs of the crippled cue's dust. */
function jaw(painter: SignaturePainter, t: Point, alpha: number): void {
  const l = legs(t);
  painter.fillStyle(DUST_COLOUR, 0.8 * alpha);
  painter.fillCircle(l.x - 8.5, l.y + 1.6, 2.4);
  painter.fillStyle(DUST_COLOUR, 0.7 * alpha);
  painter.fillCircle(l.x + 8.5, l.y + 1.8, 2.1);
  for (const sign of [-1, 1]) {
    const blade = [
      { x: l.x + sign * 6, y: l.y - 3 },
      { x: l.x + sign * 4.2, y: l.y + 1.4 },
      { x: l.x + sign * 1, y: l.y + 2 },
    ];
    line(painter, blade, 2.8, IRON_DARK, alpha);
    line(painter, blade, 1.4, STEEL, alpha);
    painter.fillStyle(STEEL_EDGE, alpha);
    for (const q of blade.slice(0, 2)) {
      painter.fillCircle(q.x, q.y - 0.2, 0.6);
    }
  }
}

/** The bleed: two drops in the cue's red falling off the jaw onto the ground. */
export function bleed(painter: SignaturePainter, t: Point, alpha: number): void {
  const l = legs(t);
  for (const [dx, dy, r] of [
    [3.4, 5.6, 1.5],
    [-3, 6.6, 1.3],
  ] as const) {
    const q = { x: l.x + dx, y: l.y + dy };
    painter.fillStyle(BLOOD_DARK, 0.8 * alpha);
    painter.fillCircle(q.x, q.y, r + 0.6);
    painter.fillStyle(DROP_COLOUR, alpha);
    painter.fillPoints(
      [
        { x: q.x, y: q.y - r * 2.4 },
        { x: q.x + r, y: q.y },
        { x: q.x - r, y: q.y },
      ],
      true,
    );
    painter.fillCircle(q.x, q.y, r);
  }
}

/** The fangs: two punctures on the south rim and two venom drops rising off them, `k` through. */
function fangs(painter: SignaturePainter, t: Point, k: number, alpha: number): void {
  const l = legs(t);
  for (const sign of [-1, 1]) {
    const p = { x: l.x + sign * 3, y: l.y - 1 };
    painter.fillStyle(VENOM_DARK, alpha);
    painter.fillCircle(p.x, p.y, 1.9);
    painter.fillStyle(CHAR, alpha);
    painter.fillCircle(p.x, p.y, 1);
    drop(
      painter,
      { x: p.x, y: p.y - 4 - 3 * k },
      { x: 0, y: -1 },
      2.8,
      1.6,
      alpha * (1 - 0.25 * k),
    );
  }
}

/** The trip: the wire taut across the shins of the renderer's lying body, at the wire's slant. */
function trip(painter: SignaturePainter, t: Point, alpha: number): void {
  const m = { x: t.x, y: t.y + 7 };
  const l = step(m, WIRE, -17);
  const r = step(m, WIRE, 17);
  line(painter, [l, r], 1.4, IRON_DARK, alpha);
  line(painter, [l, r], 0.7, STEEL_EDGE, alpha);
  line(
    painter,
    [
      { x: l.x, y: l.y - 1 },
      { x: l.x - 1.2, y: l.y - 4 },
    ],
    0.6,
    STEEL_EDGE,
    alpha,
  );
  line(
    painter,
    [
      { x: r.x, y: r.y - 1 },
      { x: r.x + 1.2, y: r.y - 4 },
    ],
    0.6,
    STEEL_EDGE,
    alpha,
  );
}

/** The heave: three points standing up under the renderer's lying body along its south edge. */
function heave(painter: SignaturePainter, t: Point, alpha: number): void {
  for (const dx of [-7, 0, 7]) {
    point(painter, { x: t.x + dx, y: t.y + 12.5 }, dx === 0 ? 6 : 4.5, 1.3, alpha);
  }
}

/** The lick: two of board H's tongues off the legs and an ember, `k` through. */
function lick(painter: SignaturePainter, t: Point, k: number, alpha: number): void {
  const l = legs(t);
  const h = 5 + 3 * Math.sin(Math.PI * k);
  paintTongue(painter, step(l, X, -3), { x: 0, y: -1 }, { h, w: 1.8 }, NO_TOP, alpha);
  paintTongue(painter, step(l, X, 2.6), { x: 0, y: -1 }, { h: h * 0.8, w: 1.6 }, NO_TOP, alpha);
  paintEmber(painter, { x: l.x + 0.2 * (h + 1), y: l.y - (h + 1) }, 1, NO_TOP, alpha);
}

/** The veil: a band of the blind cue's smoke across the head, edged; with `dazed` one pale star at its end. */
function veil(painter: SignaturePainter, hit: ImpactHit, dazed: boolean, alpha: number): void {
  const head = headAt(hit.at, hit.tall);
  const h = { x: head.x, y: head.y + 2 };
  const band = [
    { x: h.x - 8.5, y: h.y + 1 },
    { x: h.x, y: h.y - 0.5 },
    { x: h.x + 8.5, y: h.y + 1 },
  ];
  line(painter, band, 4.6, SMOKE_EDGE, 0.9 * alpha);
  line(painter, band, 3.2, SMOKE_COLOUR, 0.95 * alpha);
  if (dazed) {
    star(
      painter,
      { x: h.x + 9.5, y: Math.max(h.y + 0.5, topOf(hit.at, hit.tall) + 2.8) },
      2.8,
      SPARK_COLOUR,
      alpha,
    );
  }
}

/** Smoke Trap's snuff as board B places it: the near hand, faced to the trap. */
const SNUFFED: Arrow = { ...PLAIN, id: "ranger.smoke-trap" };

/** The snuff: an Energy-blue spark at the near hand, half put out under a cap of the blind smoke. */
function snuff(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit, alpha: number): void {
  const { hand } = pinned({ ...frame, caster: frame.at }, hit, SNUFFED);
  const h = { x: hand.x, y: hand.y + 1 };
  star(painter, h, 5, ENERGY, 0.9 * alpha);
  painter.fillStyle(STEEL_EDGE, alpha);
  painter.fillCircle(h.x, h.y, 1.2);
  const cap = ellipse({ x: h.x, y: h.y - 2.2 }, 4.6, 2.4);
  painter.fillStyle(SMOKE_COLOUR, 0.95 * alpha);
  painter.fillPoints(cap, true);
  painter.lineStyle(0.8, SMOKE_EDGE, alpha);
  painter.strokePoints(cap, true);
}

/** The rise: a pale water ring at the body's feet and three drops up its south side, `k` through. */
function rise(painter: SignaturePainter, t: Point, k: number, alpha: number): void {
  const l = { x: t.x, y: t.y + ACTOR_RADIUS + 2 };
  painter.lineStyle(1, WATER, 0.9 * alpha * (1 - 0.4 * k));
  painter.strokePoints(ellipse(l, 7 + 3 * k, 2.6 + k), true);
  for (const [dx, dy] of [
    [-5, 2],
    [0, 5],
    [5, 3],
  ] as const) {
    const q = { x: l.x + dx, y: l.y - (dy + 6 * k) };
    painter.fillStyle(WATER_DEEP, alpha);
    painter.fillCircle(q.x, q.y, 1.3);
    painter.fillStyle(WATER, alpha);
    painter.fillCircle(q.x, q.y, 0.85);
  }
}

// --- The impact --------------------------------------------------------------------

/** A knockdown's look in the nick's place, at the lying body's centre. */
type Knock = (painter: SignaturePainter, t: Point, alpha: number) => void;

/** One trap: its laid thing, its gather's bit, its spring and how long that takes. */
interface Trap {
  readonly laid: Laid;
  readonly bit: Bit;
  readonly spring: Spring;
  readonly seconds: number;
  /** Whether the spring flies (over bodies): the bolt, the flare, the spikes. Every other one lies on the ground. */
  readonly air: boolean;
  /**
   * Whether it rolls out wide over the area, the billow and the smoke: held only under the
   * lines of the bodies it took, never flattened to the centre's.
   */
  readonly wide: boolean;
  /** Its `knocked`, drawn in the nick's place: Tripwire's trip, Spike Trap's heave. */
  readonly knock: Knock | undefined;
}

/** How far through `seconds` a beat is, eased; held at `STILL_K` under reduced motion. */
function kOf(frame: ImpactFrame, seconds: number): number {
  return frame.reducedMotion ? STILL_K : easeOut(clamp01(frame.age / seconds));
}

/** A beat's fade: whole, then gone over its last 40 %; whole under reduced motion. */
function fadeOf(frame: ImpactFrame, seconds: number): number {
  return frame.reducedMotion ? 1 : 1 - clamp01((frame.age / seconds - 0.6) / 0.4);
}

/** Whether a beat of `seconds` still shows. */
function showing(frame: ImpactFrame, seconds: number): boolean {
  return frame.reducedMotion || frame.age < seconds;
}

/**
 * `painter` holding every point under `top` and, in each body's column (`LINE_HALF` either side),
 * under that body's own bar line.
 */
function underLines(
  painter: SignaturePainter,
  top: number,
  hits: readonly ImpactHit[],
): SignaturePainter {
  // The highest line over any column from `x - r` to `x + r`.
  const topAt = (x: number, r = 0): number =>
    hits.reduce(
      (most, hit) =>
        Math.abs(x - hit.at.x) <= LINE_HALF + r ? Math.max(most, topOf(hit.at, hit.tall)) : most,
      top,
    );
  const hold = (p: Point): Point => ({ x: p.x, y: Math.max(p.y, topAt(p.x)) });
  return {
    fillStyle: (colour, alpha) => painter.fillStyle(colour, alpha),
    lineStyle: (width, colour, alpha) => painter.lineStyle(width, colour, alpha),
    fillCircle: (x, y, r) => painter.fillCircle(x, Math.max(y, topAt(x, r) + r), r),
    strokeCircle: (x, y, r) => painter.strokeCircle(x, Math.max(y, topAt(x, r) + r), r),
    fillPoints: (points, close) => painter.fillPoints(points.map(hold), close),
    strokePoints: (points, close) => painter.strokePoints(points.map(hold), close),
    fillTriangle: (x0, y0, x1, y1, x2, y2) =>
      painter.fillTriangle(
        x0,
        Math.max(y0, topAt(x0)),
        x1,
        Math.max(y1, topAt(x1)),
        x2,
        Math.max(y2, topAt(x2)),
      ),
    lineBetween: (x0, y0, x1, y1) =>
      painter.lineBetween(x0, Math.max(y0, topAt(x0)), x1, Math.max(y1, topAt(x1))),
  };
}

/**
 * The spring, held under each sprung body's own line in its column and, unless it rolls out
 * wide, under the bar line of the smallest body standing on the trap's centre.
 */
function paintSpring(painter: SignaturePainter, frame: ImpactFrame, trap: Trap): void {
  if (!showing(frame, trap.seconds)) {
    return;
  }
  const top = trap.wide ? NO_TOP : frame.at.y - SMALL_TALL - OVER_HEAD;
  const held = underLines(painter, top, frame.hits);
  trap.spring(held, frame.at, kOf(frame, trap.seconds), fadeOf(frame, trap.seconds), frame.radius);
}

/** The marks on one body a trap took, keyed on its own fields, facing the trap. */
function paintMarks(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  knock: Knock | undefined,
): void {
  const held = underLine(painter, topOf(hit.at, hit.tall));
  if (hit.knocked && knock !== undefined) {
    if (showing(frame, KNOCK_SECONDS)) {
      knock(held, hit.at, fadeOf(frame, KNOCK_SECONDS));
    }
  } else if (hit.damage >= 1 && showing(frame, NICK_SECONDS)) {
    nick(held, hit.at, frame.at, fadeOf(frame, NICK_SECONDS));
  }
  if (showing(frame, MARK_SECONDS)) {
    const alpha = fadeOf(frame, MARK_SECONDS);
    if (hit.applied.includes("crippled")) {
      jaw(held, hit.at, alpha);
    }
    if (hit.applied.includes("bleeding")) {
      bleed(held, hit.at, alpha);
    }
    if (hit.applied.includes("poison")) {
      fangs(held, hit.at, kOf(frame, MARK_SECONDS), alpha);
    }
    if (hit.applied.includes("blind")) {
      veil(held, hit, hit.applied.includes("dazed"), alpha);
    }
  }
  if (hit.burned && showing(frame, LICK_SECONDS)) {
    lick(held, hit.at, kOf(frame, LICK_SECONDS), fadeOf(frame, LICK_SECONDS));
  }
  if (hit.interrupted && showing(frame, SNUFF_SECONDS)) {
    snuff(held, frame, hit, fadeOf(frame, SNUFF_SECONDS));
  }
  if (hit.healed >= 1 && showing(frame, RISE_SECONDS)) {
    rise(held, hit.at, kOf(frame, RISE_SECONDS), fadeOf(frame, RISE_SECONDS));
  }
}

/** The bounds of every mark round an area at `x`, `y`. */
function markBounds(x: number, y: number, radius: number): Box {
  return {
    left: x - radius - MARK_REACH,
    top: y - radius - MARK_REACH,
    right: x + radius + MARK_REACH,
    bottom: y + radius + MARK_REACH,
  };
}

function springImpact(trap: Trap): ImpactArt {
  return {
    life: () => Math.max(trap.seconds, MARK_SECONDS, RISE_SECONDS),
    paintGround(painter, frame) {
      // The laying message has no hits: the gather was the take, and it draws nothing.
      if (frame.hits.length > 0 && !trap.air) {
        paintSpring(painter, frame, trap);
      }
    },
    paintAir(painter, frame) {
      if (frame.hits.length === 0) {
        return;
      }
      if (trap.air) {
        paintSpring(painter, frame, trap);
      }
      for (const hit of frame.hits) {
        paintMarks(painter, frame, hit, trap.knock);
      }
    },
    bounds: markBounds,
  };
}

function trapSignature(trap: Trap): SkillSignature {
  return capped({
    cast: gather(trap.bit),
    groundAura: laidAura(trap.laid),
    impact: springImpact(trap),
  });
}

export const BARBED_TRAP = trapSignature({
  laid: coil,
  bit: BARB_BIT,
  spring: snap,
  seconds: 0.4,
  air: false,
  wide: false,
  knock: undefined,
});
export const VIPERS_NEST = trapSignature({
  laid: nest,
  bit: VENOM_BIT,
  spring: lash,
  seconds: 0.45,
  air: false,
  wide: false,
  knock: undefined,
});
export const TRIPWIRE = trapSignature({
  laid: wire,
  bit: PEG_BIT,
  spring: twang,
  seconds: 0.3,
  air: false,
  wide: false,
  knock: trip,
});
export const SNARE = trapSignature({
  laid: noose,
  bit: LOOP_BIT,
  spring: cinch,
  seconds: 0.3,
  air: false,
  wide: false,
  knock: undefined,
});
export const PIERCING_TRAP = trapSignature({
  laid: bodkin,
  bit: POINT_BIT,
  spring: bolt,
  seconds: 0.3,
  air: true,
  wide: false,
  knock: undefined,
});

// The multi-pulse and odd traps (#5583): each later pulse of a sprung trap is its own message
// under the same id, and replays the spring.

export const FLAME_TRAP = trapSignature({
  laid: pot,
  bit: EMBER_BIT,
  spring: flare,
  seconds: 0.45,
  air: true,
  wide: false,
  knock: undefined,
});
export const DUST_TRAP = trapSignature({
  laid: bag,
  bit: GRIT_BIT,
  spring: billow,
  seconds: 0.5,
  air: false,
  wide: true,
  knock: undefined,
});
export const SPIKE_TRAP = trapSignature({
  laid: board,
  bit: SPIKE_BIT,
  spring: spikes,
  seconds: 0.35,
  air: true,
  wide: false,
  knock: heave,
});
export const SMOKE_TRAP = trapSignature({
  laid: bomb,
  bit: BOMB_BIT,
  spring: smoke,
  seconds: 0.5,
  air: false,
  wide: true,
  knock: undefined,
});

/** The welling's `k` and fade at `clock` for each pulse still welling; one held frame under reduced motion. */
function wellings(frame: GroundPulseFrame): { k: number; alpha: number }[] {
  return frame.pulses.flatMap((pulse) => {
    const age = frame.clock - pulse;
    if (age < 0 || age >= WELLING_SECONDS) {
      return [];
    }
    return frame.reducedMotion
      ? [{ k: STILL_K, alpha: 1 }]
      : [
          {
            k: easeOut(age / WELLING_SECONDS),
            alpha: 1 - clamp01((age / WELLING_SECONDS - 0.6) / 0.4),
          },
        ];
  });
}

/** The well: a pulse area everyone sees, the welling at each scheduled pulse. */
const WELL: GroundPulseArt = {
  paintGround(painter, frame) {
    if (frame.clock < frame.endsAt) {
      well(painter, frame, 1);
    }
  },
  paintBurst(painter, frame) {
    for (const { k, alpha } of wellings(frame)) {
      welling(painter, frame, frame.radius, k, alpha);
    }
  },
  paintAir() {
    // The welling lies on the ground, under the bodies it heals.
  },
  paintAftermath(painter, frame, alpha) {
    well(painter, frame, alpha);
  },
  poolShare: () => POOL_SHARE,
  aftermathSeconds: LAID_FADE,
  shake: { ms: 0, intensity: 0 },
  ownFire: false,
  bounds: (x, y, radius) => ({
    left: x - radius - 2,
    top: y - radius - 2,
    right: x + radius + 2,
    bottom: y + radius + 2,
  }),
};

/** Healing Spring's pulse messages: the rise on each body healed, nothing of the well's own. */
const RISE_LAND: ImpactArt = {
  life: () => RISE_SECONDS,
  paintGround() {
    // The welling is the well's, on its schedule: a pulse that healed nobody sends no message.
  },
  paintAir(painter, frame) {
    for (const hit of frame.hits) {
      paintMarks(painter, frame, hit, undefined);
    }
  },
  bounds: markBounds,
};

export const HEALING_SPRING = capped({
  cast: gather(STONE_BIT),
  groundPulse: WELL,
  impact: RISE_LAND,
});

export const STEEL_TRAPS_SIGNATURES: SignatureTable = {
  // The single-spring traps: the coil, the nest, the wire, the noose and the bodkin (#5582).
  "ranger.barbed-trap": BARBED_TRAP,
  "ranger.vipers-nest": VIPERS_NEST,
  "ranger.tripwire": TRIPWIRE,
  "ranger.snare": SNARE,
  "ranger.piercing-trap": PIERCING_TRAP,
  // The multi-pulse and odd traps: the pot, the bag, the board, the bomb and the well (#5583).
  "ranger.flame-trap": FLAME_TRAP,
  "ranger.dust-trap": DUST_TRAP,
  "ranger.spike-trap": SPIKE_TRAP,
  "ranger.smoke-trap": SMOKE_TRAP,
  "ranger.healing-spring": HEALING_SPRING,
};
