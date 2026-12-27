/**
 * The Dervish's Wind Prayers (epic #5273), as the asset-designer's study draws
 * them (docs/art/5273-water-winds-study.md, #5988). They are the Water family,
 * but hers is a wind, not ice: mist with a white lit side and a teal shaded
 * one, always a soft tapering curve. It never breaks; it blows away. Whirling
 * Charge alone deals cold, and alone borrows the Elementalist's shard.
 *
 * One collar of mist per body, on the shoulders, however many are worn: the
 * first of the fifteen enchantments draws it, the three colds of
 * `wind-cold.ts` among them, and each adds only its sign, each in a place of
 * its own. The four that make her faster share one tail, off her
 * back and under her while she moves. At the end the collar unwinds and blows
 * off; under a release she spent it, and only the release's own ring shows.
 *
 * What a prayer does to a foe lies on that foe, over the scythe's own bite, and
 * the conditions it takes off her go as dark motes. What it does for her lights
 * its sign: the drop fills, the lens shines, a light runs round the fold.
 *
 * An end that strikes sends a straight ribbon to each foe it struck, and leaves
 * limp wisps or frost there. Only Lyssa's cast is a closed ring.
 *
 * The collar, feathers, fold, drop and coin are the screen's and never turn;
 * the talons, fingers, gusts, lens and tail turn with her. Under reduced motion
 * the tail is short and still, the dashes stand, and the end is one held frame.
 */

import { AREA_ADJACENT } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { SignatureStrike } from "./combat-feedback.js";
import type { Box } from "./graphics-cull.js";
import { GUARD_BEAT_SECONDS } from "./guard-beats.js";
import { noise } from "./meteor-shower.js";
import {
  areaBox,
  bodyBounds,
  capped,
  CASTER_HAND,
  clamp01,
  easeOut,
  elapsed,
  holds,
  none,
  STILL_FLASH,
  TURN,
} from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { spentByAttack } from "./steel-commands.js";
import { along, headAt, lerpPoint, star, step, stroke, turn } from "./steel-vocab.js";
import { CYAN, DEEP_TEAL, ICE, MIST, paintMist, TEAL } from "./water-strikes.js";

// Wind Prayers, the wind worn (H1, #6004).

/** The lit side's white, and the pale edge that holds a dark finger on a dark robe. */
export const RIME_WHITE = 0xffffff;
export const PALE_EDGE = 0x9fd6d8;

/** The point `out` px from `at` at `angle`. */
export const polar = (at: Point, out: number, angle: number): Point => ({
  x: at.x + Math.cos(angle) * out,
  y: at.y + Math.sin(angle) * out,
});
export const angleOf = (v: Point): number => Math.atan2(v.y, v.x);

/** A look's size scale: 1 on a body of radius 14, the study's. */
export const scaleOf = (frame: OnBodyFrame): number => frame.radius / ACTOR_RADIUS;

/** How far up the figure the collar's middle lies, of its height: its arch then lies on the shoulders. */
const MANTLE = 0.4;

/** The middle of the collar and of every sign but the lens and the blade: her chest. */
export const mantleAt = (frame: Pick<OnBodyFrame, "at" | "tall">): Point => ({
  x: frame.at.x,
  y: frame.at.y - MANTLE * frame.tall,
});

/** `count` points about `at` from angle `from` to `to`, `out` px off it by the share of the way. */
export function arc(
  at: Point,
  out: (share: number) => number,
  from: number,
  to: number,
  count: number,
): Point[] {
  return Array.from({ length: count }, (_, k) => {
    const share = k / (count - 1);
    return polar(at, out(share), from + (to - from) * share);
  });
}

/**
 * A tapering lick of mist along `path`, `wide` px at its widest: a teal line on
 * its shaded side, a white one on the lit. `root` is how full it starts, 0 a
 * point and 1 the whole width.
 */
export function paintLick(
  painter: SignaturePainter,
  path: readonly Point[],
  wide: number,
  scale: number,
  alpha: number,
  root = 0,
): void {
  const last = path.length - 1;
  const lit: Point[] = [];
  const shaded: Point[] = [];
  path.forEach((point, k) => {
    const before = path[Math.max(0, k - 1)] ?? point;
    const after = path[Math.min(last, k + 1)] ?? point;
    const way = Math.atan2(after.y - before.y, after.x - before.x);
    const share = k / last;
    const half = (wide / 2) * Math.max(root * (1 - share), Math.sin(Math.PI * share ** 0.7));
    lit.push(polar(point, half, way - Math.PI / 2));
    shaded.push(polar(point, half, way + Math.PI / 2));
  });
  painter.fillStyle(MIST, 0.72 * alpha);
  painter.fillPoints([...lit, ...[...shaded].reverse()], true);
  stroke(painter, shaded, 0.8 * scale, TEAL, 0.9 * alpha);
  stroke(painter, lit, 0.6 * scale, RIME_WHITE, 0.9 * alpha);
}

// --- The collar -------------------------------------------------------------------------

/** The collar's arc round the chest, rad, and its two edges, shares of the radius. */
export const COLLAR_FROM = 0.56 * TURN;
export const COLLAR_TO = 0.94 * TURN;
export const COLLAR_IN = 0.7;
export const COLLAR_OUT = 0.94;
const COLLAR_MIDDLE = (COLLAR_FROM + COLLAR_TO) / 2;
/** How thin its ends are, and how deep its outer edge waves: shares of the radius. */
const COLLAR_THIN = 0.06;
const COLLAR_WAVE = 0.025;
/** The rime teeth on it, their feet and half width, and how far every other one stands, shares of the radius. */
const TEETH = 7;
const TOOTH_FOOT = 0.9;
const TOOTH_HALF = 0.07;
const TOOTH_LONG = 1.06;
const TOOTH_SHORT = 1.01;
/** How long it takes to wind on from the middle out, s. */
export const FORM_SECONDS = 0.3;

/** The collar on a body, `wound` 0..1 of it, from the middle out. */
function paintCollar(painter: SignaturePainter, frame: OnBodyFrame, wound: number): void {
  if (wound <= 0) {
    return;
  }
  const { radius } = frame;
  const scale = scaleOf(frame);
  const at = mantleAt(frame);
  const half = ((COLLAR_TO - COLLAR_FROM) / 2) * wound;
  const from = COLLAR_MIDDLE - half;
  const to = COLLAR_MIDDLE + half;
  const swell = (share: number): number => Math.max(0, Math.sin(Math.PI * share)) ** 0.45;
  const deep = COLLAR_OUT - COLLAR_WAVE - COLLAR_IN - COLLAR_THIN;
  const outer = arc(
    at,
    (k) =>
      radius *
      (COLLAR_IN + COLLAR_THIN + deep * swell(k) + COLLAR_WAVE * Math.sin(k * 19) * swell(k)),
    from,
    to,
    33,
  );
  const inner = arc(at, (k) => radius * (COLLAR_IN + COLLAR_THIN * (1 - swell(k))), from, to, 17);
  painter.fillStyle(MIST, 0.88);
  painter.fillPoints([...outer, ...[...inner].reverse()], true);
  stroke(painter, inner, scale, TEAL, 1);
  stroke(painter, outer, 0.8 * scale, RIME_WHITE, 1);
  painter.fillStyle(RIME_WHITE, 1);
  for (let tooth = 0; tooth < TEETH; tooth += 1) {
    const angle = from + ((tooth + 0.5) / TEETH) * (to - from);
    const [a, tip, b] = [
      polar(at, radius * TOOTH_FOOT, angle - TOOTH_HALF),
      polar(at, radius * (tooth % 2 === 0 ? TOOTH_LONG : TOOTH_SHORT), angle + 0.05),
      polar(at, radius * TOOTH_FOOT, angle + TOOTH_HALF),
    ] as const;
    painter.fillTriangle(a.x, a.y, tip.x, tip.y, b.x, b.y);
  }
}

/** How long the end takes, s: the collar's unwinding, the signs' and the coin's fade. */
export const END_SECONDS = 0.3;
/** The one moment of it held under reduced motion. */
const END_STILL = 0.45;
/** How far the loose end blows out to the east, and how much it lifts, radii. */
const LOOSE_OUT = 1.9;
const LOOSE_LIFT = 0.35;
const LOOSE_WIDE = 4.6;

/** The collar unwinding, `t` of the way: it comes off at the west and blows out to the east, thinning. */
function paintUnwinding(painter: SignaturePainter, frame: OnBodyFrame, t: number): void {
  const { radius } = frame;
  const scale = scaleOf(frame);
  const from = COLLAR_FROM + (COLLAR_TO - COLLAR_FROM) * 0.8 * t;
  const at = mantleAt(frame);
  const on = arc(at, () => 0.82 * radius, from, COLLAR_TO, 13);
  const last = polar(at, 0.82 * radius, COLLAR_TO);
  const loose = Array.from({ length: 10 }, (_, k) => {
    const share = (k + 1) / 10;
    return {
      x: last.x + LOOSE_OUT * radius * t * share,
      y: last.y - LOOSE_LIFT * radius * t * Math.sin(share * Math.PI * 1.4),
    };
  });
  const path = t > 0 ? [...on, ...loose] : on;
  paintLick(painter, path, LOOSE_WIDE * scale * (1 - 0.5 * t), scale, 1 - 0.55 * t, 0.2);
}

// --- The tail ---------------------------------------------------------------------------

/** How long the tail is past the body, radii: moving, and still under reduced motion. */
export const TAIL_LONG = 2;
export const TAIL_STILL = 0.7;
/** Where it leaves the body, radii behind the chest, and how far it bends aside. */
const TAIL_FROM = 0.6;
const TAIL_BEND = 0.3;
/** Its widest, radii, and how full it starts. */
const TAIL_WIDE = 1.15;
const TAIL_ROOT = 0.8;
const TAIL_POINTS = 17;
/** How fast it sways, rad/s, and the flecks that stream off its end: how many, and how often each, 1/s. */
const TAIL_SWAY = 7;
const FLECKS = 7;
const FLECK_PACE = 1.6;

/** The tail of a body moving along `moving`: the point `share` of the way down it, `aside` radii off its line. */
function tailOf(frame: OnBodyFrame, moving: Point): (share: number, aside?: number) => Point {
  const { radius, reducedMotion } = frame;
  const long = reducedMotion ? TAIL_STILL : TAIL_LONG;
  const back = { x: -moving.x, y: -moving.y };
  const side = turn(back, Math.PI / 2);
  const sway = reducedMotion ? 1 : 0.65 + 0.35 * Math.sin(frame.clock * TAIL_SWAY);
  const bend = TAIL_BEND * sway * Math.min(1, long);
  const root = step(mantleAt(frame), back, TAIL_FROM * radius);
  return (share, aside = 0) =>
    step(
      step(root, back, radius * share * (long + 1 - TAIL_FROM)),
      side,
      radius * (bend * Math.sin(share * Math.PI * 1.5) + aside),
    );
}

/** The tail: one broad lick off her back, a pale line down it, flecks of rime off its end. */
function paintTail(painter: SignaturePainter, frame: OnBodyFrame, moving: Point): void {
  const scale = scaleOf(frame);
  const at = tailOf(frame, moving);
  const path = Array.from({ length: TAIL_POINTS }, (_, k) => at(k / (TAIL_POINTS - 1)));
  paintLick(painter, path, TAIL_WIDE * frame.radius, scale, 1, TAIL_ROOT);
  stroke(painter, path.slice(4, 14), 1.4 * scale, CYAN, 0.9);
  for (let fleck = 0; fleck < FLECKS; fleck += 1) {
    const flown = frame.reducedMotion ? 0 : frame.clock * FLECK_PACE;
    const gone = (noise(fleck, 1) + flown) % 1;
    const fleckAt = at(0.7 + 0.3 * gone, 0.45 * (noise(fleck, 2) - 0.5));
    painter.fillStyle(RIME_WHITE, 0.95 * (1 - 0.7 * gone));
    painter.fillCircle(fleckAt.x, fleckAt.y, (0.5 + 0.5 * noise(fleck, 3)) * scale);
  }
}

/** Whirling Charge's ice in the tail: how far down it, and how far aside, radii. */
const TAIL_SHARDS = [
  [0.4, 0.2],
  [0.58, -0.2],
  [0.76, 0.1],
] as const;
const SHARD_LONG = 8;
const SHARD_HALF = 2;

/** One shard of ice, from `back` along `way`, `long` px and `half` px to each side. */
interface Shard {
  readonly back: Point;
  readonly way: Point;
  readonly long: number;
  readonly half: number;
}

/** A shard: a lit facet and a shaded one, both with a deep edge. */
export function paintShard(
  painter: SignaturePainter,
  shard: Shard,
  scale: number,
  alpha: number,
): void {
  const { back, way } = shard;
  const side = turn(way, Math.PI / 2);
  // Light comes from the north-west: the facet away from it is the shaded one.
  const lit = side.x + side.y > 0 ? -1 : 1;
  const tip = step(back, way, shard.long * scale);
  const waist = step(back, way, 0.38 * shard.long * scale);
  for (const [facet, colour] of [
    [-lit, TEAL],
    [lit, ICE],
  ] as const) {
    const out = step(waist, side, facet * shard.half * scale);
    painter.fillStyle(colour, alpha);
    painter.fillTriangle(back.x, back.y, out.x, out.y, tip.x, tip.y);
    stroke(painter, [back, out, tip], 0.5 * scale, DEEP_TEAL, alpha);
  }
}

/** Whirling Charge's three shards, riding in the tail point first. */
function paintTailShards(painter: SignaturePainter, frame: OnBodyFrame, moving: Point): void {
  const scale = scaleOf(frame);
  const at = tailOf(frame, moving);
  const way = turn(moving, 0.2);
  for (const [share, aside] of TAIL_SHARDS) {
    const back = step(at(share, aside), way, -0.5 * SHARD_LONG * scale);
    paintShard(painter, { back, way, long: SHARD_LONG, half: SHARD_HALF }, scale, 1);
  }
}

const WHIRLING = "whirling-charge";

// --- The signs --------------------------------------------------------------------------

export type SignPaint = (painter: SignaturePainter, frame: OnBodyFrame, alpha: number) => void;

/** One claw: from `from` along `angle`, `long` px, hooking `hook` rad on its way to a point. */
interface Claw {
  readonly from: Point;
  readonly angle: number;
  readonly long: number;
  readonly hook: number;
  readonly half: number;
}
const CLAW_STEPS = 8;

/** A claw: white over a teal shaded side with a deep edge, or `dark` with a pale one. */
function paintClaw(
  painter: SignaturePainter,
  claw: Claw,
  scale: number,
  alpha: number,
  dark = false,
): void {
  const left: Point[] = [];
  const right: Point[] = [];
  let at = claw.from;
  for (let k = 0; k <= CLAW_STEPS; k += 1) {
    const share = k / CLAW_STEPS;
    const way = claw.angle + claw.hook * 1.6 * share * share;
    const half = claw.half * scale * (1 - share);
    left.push(polar(at, half, way - Math.PI / 2));
    right.push(polar(at, half, way + Math.PI / 2));
    at = polar(at, (claw.long * scale) / CLAW_STEPS, way);
  }
  const outline = [...left, ...right.slice(0, -1).reverse()];
  painter.fillStyle(dark ? DEEP_TEAL : RIME_WHITE, alpha);
  painter.fillPoints(outline, true);
  painter.lineStyle(0.7 * scale, dark ? PALE_EDGE : DEEP_TEAL, alpha);
  painter.strokePoints(outline, true);
  if (!dark) {
    stroke(painter, (claw.hook > 0 ? left : right).slice(1, -1), 0.7 * scale, TEAL, alpha);
  }
}

/** Harrier's Haste: one talon at the front. */
const paintTalon: SignPaint = (painter, frame, alpha) => {
  const front = angleOf(frame.facing);
  const from = polar(mantleAt(frame), 0.34 * frame.radius, front);
  const claw = { from, angle: front - 0.35, long: 9.5, hook: 0.9, half: 2.2 };
  paintClaw(painter, claw, scaleOf(frame), alpha);
};

/** Harrier's Grasp: two talons either side of the front, closing. */
const paintTalons: SignPaint = (painter, frame, alpha) => {
  for (const side of [-1, 1]) {
    const angle = angleOf(frame.facing) + side * 0.75;
    const from = polar(mantleAt(frame), 0.42 * frame.radius, angle);
    const claw = { from, angle, long: 8.5, hook: side * -0.9, half: 1.9 };
    paintClaw(painter, claw, scaleOf(frame), alpha);
  }
};

/** Grenth's Grasp: two dark fingers a side, wide of the front. */
const paintFingers: SignPaint = (painter, frame, alpha) => {
  for (const off of [-1.35, -1, 1, 1.35]) {
    const angle = angleOf(frame.facing) + off;
    const from = polar(mantleAt(frame), 0.48 * frame.radius, angle);
    const long = Math.abs(off) > 1.2 ? 6.5 : 8;
    const claw = { from, angle, long, hook: off > 0 ? -0.6 : 0.6, half: 1.4 };
    paintClaw(painter, claw, scaleOf(frame), alpha, true);
  }
};

/** Featherfoot Grace's three feathers a flank: how much each lifts, rad, and its step, px. */
const FEATHERS = [
  [0.5, 1.25],
  [0.15, 1.1],
  [-0.2, 0.95],
] as const;

/** Featherfoot Grace: three feathers low on each flank, out to r + 6. */
const paintFeathers: SignPaint = (painter, frame, alpha) => {
  const scale = scaleOf(frame);
  const at = mantleAt(frame);
  for (const side of [1, -1]) {
    const root = { x: at.x + side * 0.89 * frame.radius, y: at.y + 0.11 * frame.radius };
    for (const [lift, pace] of FEATHERS) {
      const path = Array.from({ length: 7 }, (_, k) => {
        const angle = -lift - k * 0.05;
        const out = pace * k * scale;
        return { x: root.x + side * Math.cos(angle) * out, y: root.y + Math.sin(angle) * out };
      });
      paintLick(painter, path, 3.4 * scale, scale, alpha, 0.7);
    }
  }
};

/** Onslaught's two gusts a flank: how far out, and how long, radii. */
const GUSTS = [
  [0.62, 0.95],
  [0.36, 0.7],
] as const;

/** Onslaught: two gusts on each flank, swept the way she faces. */
const paintGusts: SignPaint = (painter, frame, alpha) => {
  const { radius, facing } = frame;
  const scale = scaleOf(frame);
  const across = turn(facing, Math.PI / 2);
  for (const side of [-1, 1]) {
    for (const [out, long] of GUSTS) {
      const path = Array.from({ length: 9 }, (_, k) => {
        const share = k / 8;
        const aside = side * radius * (out - 0.12 * share * share);
        return step(step(mantleAt(frame), facing, radius * long * (share - 0.55)), across, aside);
      });
      paintLick(painter, path, 3.2 * scale, scale, alpha);
    }
  }
};

/** Past this much of her facing across the screen the figure is drawn from the side (`headingBucket`). */
const SIDE_VIEW = Math.cos(1.5 * (TURN / 16));

/**
 * Guiding Hands: rime along the scythe's blade, three icicles and a glint.
 * The blade leaves the top of the shaft, `tip`: forward of her from the
 * side, over the hood otherwise, where the rime stops short of her badge.
 */
const paintRime: SignPaint = (painter, frame, alpha) => {
  const { tip, radius, facing } = frame;
  if (tip === undefined) {
    return;
  }
  const scale = scaleOf(frame);
  const side = Math.abs(facing.x) > SIDE_VIEW;
  const way = side ? Math.sign(facing.x) : Math.sign(frame.at.x - tip.x);
  const off = (across: number, down: number): Point => ({
    x: tip.x + way * across * radius,
    y: tip.y + down * radius,
  });
  const bend = side ? off(0.6, -0.1) : off(0.35, -0.08);
  const end = side ? off(0.69, 0.34) : off(0.64, 0.02);
  const path = Array.from({ length: 7 }, (_, k) => {
    const share = k / 6;
    return lerpPoint(lerpPoint(tip, bend, share), lerpPoint(bend, end, share), share);
  });
  stroke(painter, path, 3 * scale, TEAL, alpha);
  stroke(painter, path, 1.7 * scale, RIME_WHITE, alpha);
  for (const k of [1, 3, 5]) {
    const root = path[k] ?? tip;
    stroke(painter, [root, { x: root.x, y: root.y + 2.6 * scale }], 0.9 * scale, RIME_WHITE, alpha);
  }
  const arm = 3 * scale;
  const glint = side ? end : tip;
  painter.lineStyle(0.8 * scale, RIME_WHITE, alpha);
  painter.lineBetween(glint.x - arm, glint.y, glint.x + arm, glint.y);
  painter.lineBetween(glint.x, glint.y - arm, glint.x, glint.y + arm);
};

/** How long a paid hit takes to fill Zealous Vow's drop, and the drop to drain, s. */
export const FILL_SECONDS = 0.08;
export const DRAIN_SECONDS = 0.3;

/** How full the drop is, 0..1: held full for its time under reduced motion. */
function fullOf({ firedAt, clock, reducedMotion }: OnBodyFrame): number {
  const since = firedAt === null ? -1 : clock - firedAt;
  if (since < 0 || since >= FILL_SECONDS + DRAIN_SECONDS) {
    return 0;
  }
  return reducedMotion
    ? 1
    : Math.min(since / FILL_SECONDS, 1 - (since - FILL_SECONDS) / DRAIN_SECONDS);
}

/** Zealous Vow: a drop on the chest, hollow; each hit it pays for fills it. */
const paintDrop: SignPaint = (painter, frame, alpha) => {
  const scale = scaleOf(frame);
  const at = mantleAt(frame);
  const tall = 4.6 * scale;
  const outline = Array.from({ length: 20 }, (_, k) => {
    const angle = (k / 20) * TURN;
    return {
      x: at.x + 0.72 * tall * Math.sin(angle) * Math.sin(angle / 2) ** 1.1,
      y: at.y + scale - tall * Math.cos(angle),
    };
  });
  painter.fillStyle(DEEP_TEAL, 0.75 * alpha);
  painter.fillPoints(outline, true);
  const full = fullOf(frame);
  if (full > 0) {
    const level = at.y + scale + tall * (1 - 2 * full);
    const filled = outline.map(({ x, y }) => ({ x, y: Math.max(y, level) }));
    painter.fillStyle(RIME_WHITE, alpha);
    painter.fillPoints(filled, true);
  }
  painter.lineStyle(1.1 * scale, CYAN, alpha);
  painter.strokePoints(outline, true);
};

/** Signet of Mystic Speed: a rime coin on the left flank, two strokes of wind on it. */
const paintCoin: SignPaint = (painter, frame, alpha) => {
  const scale = scaleOf(frame);
  const chest = mantleAt(frame);
  const at = { x: chest.x - 0.62 * frame.radius, y: chest.y + 0.05 * frame.radius };
  painter.fillStyle(DEEP_TEAL, alpha);
  painter.fillCircle(at.x, at.y, 4.2 * scale);
  painter.fillStyle(ICE, alpha);
  painter.fillCircle(at.x, at.y, 3.5 * scale);
  for (const row of [-1.1, 1.1]) {
    const from = { x: at.x - 1.8 * scale, y: at.y + row * scale };
    const to = { x: at.x + 1.9 * scale, y: at.y + (row - 0.6) * scale };
    stroke(painter, [from, to], 0.9 * scale, TEAL, alpha);
  }
};

/** How far under the crown the brow is, px, how far the lens stands off it, radii, and its half length, px. */
const BROW_DOWN = 4;
const LENS_OFF = 0.2;
const LENS_HALF = 6.5;

/** How brightly a block lights the lens, 0..1: whole for its time under reduced motion. */
function litOf({ guardBeat, clock, reducedMotion }: OnBodyFrame): number {
  if (guardBeat?.kind !== "blocked") {
    return 0;
  }
  const t = (clock - guardBeat.at) / GUARD_BEAT_SECONDS;
  if (t < 0 || t >= 1) {
    return 0;
  }
  return reducedMotion ? 1 : 1 - t * t;
}

/** Attacker's Insight: a thin lens across the brow; a block lights it. */
const paintLens: SignPaint = (painter, frame, alpha) => {
  const { facing, radius } = frame;
  const scale = scaleOf(frame);
  const head = headAt(frame.at, frame.tall);
  const brow = step({ x: head.x, y: head.y + BROW_DOWN * scale }, facing, LENS_OFF * radius);
  const across = turn(facing, Math.PI / 2);
  const edge = (deep: number): Point[] =>
    Array.from({ length: 9 }, (_, k) => {
      const share = k / 8;
      const along = step(brow, across, LENS_HALF * scale * (2 * share - 1));
      return step(along, facing, deep * scale * Math.sin(Math.PI * share));
    });
  const outline = [...edge(2.6), ...edge(-1.6).slice(1, -1).reverse()];
  const lit = litOf(frame) * alpha;
  if (lit > 0) {
    painter.fillStyle(RIME_WHITE, 0.35 * lit);
    painter.fillCircle(brow.x, brow.y, 8 * scale);
  }
  painter.fillStyle(PALE_EDGE, 0.85 * alpha);
  painter.fillPoints(outline, true);
  if (lit > 0) {
    painter.fillStyle(RIME_WHITE, lit);
    painter.fillPoints(outline, true);
  }
  painter.lineStyle(0.7 * scale, DEEP_TEAL, alpha);
  painter.strokePoints(outline, true);
  stroke(painter, edge(1), 0.8 * scale, RIME_WHITE, alpha);
  if (lit > 0) {
    star(painter, brow, 6 * scale, RIME_WHITE, lit);
  }
};

/** Vow of Piety's fold round the chest, rad, and the light of its renewal: how long it runs, s, and how long it is, rad. */
const FOLD_FROM = 0.52 * TURN;
const FOLD_TO = 0.98 * TURN;
export const LIGHT_SECONDS = 0.4;
const LIGHT_LONG = 0.8;

/** The light of a renewal: round the fold from west to east and off its end; still on its middle under reduced motion. */
const paintFoldLight: SignPaint = (painter, frame, alpha) => {
  const { clock, radius, reducedMotion, renewedAt } = frame;
  const t = renewedAt === null ? -1 : (clock - renewedAt) / LIGHT_SECONDS;
  if (t < 0 || t >= 1) {
    return;
  }
  const scale = scaleOf(frame);
  const at = mantleAt(frame);
  const run = reducedMotion ? 0.5 : t;
  const head = FOLD_FROM + (FOLD_TO + LIGHT_LONG - FOLD_FROM) * run;
  const from = Math.max(FOLD_FROM, head - LIGHT_LONG);
  const path = arc(at, () => 0.59 * radius, from, Math.min(FOLD_TO, head), 9);
  stroke(painter, path, 3 * scale, RIME_WHITE, alpha);
  if (head < FOLD_TO) {
    star(painter, polar(at, 0.59 * radius, head), 4 * scale, RIME_WHITE, alpha);
  }
};

/** Vow of Piety: a second fold of mist under the collar, and the light round it as it renews. */
const paintFold: SignPaint = (painter, frame, alpha) => {
  const { radius } = frame;
  const scale = scaleOf(frame);
  const at = mantleAt(frame);
  const from = FOLD_FROM;
  const to = FOLD_TO;
  paintLick(
    painter,
    arc(at, () => 0.58 * radius, from, to, 17),
    5.6 * scale,
    scale,
    alpha,
  );
  stroke(
    painter,
    arc(at, () => 0.47 * radius, from + 0.2, to - 0.2, 13),
    0.8 * scale,
    TEAL,
    alpha,
  );
  paintFoldLight(painter, frame, alpha);
};

/** How long Lyssa's Haste's dashes take to turn once, s, and how long each is, rad. */
export const DASH_TURN_SECONDS = 3;
const DASH_LONG = 1.35;

/** Lyssa's Haste: three dashes turning round the chest. */
const paintDashes: SignPaint = (painter, frame, alpha) => {
  const scale = scaleOf(frame);
  const phase = frame.reducedMotion ? 0 : (frame.clock / DASH_TURN_SECONDS) % 1;
  for (let dash = 0; dash < 3; dash += 1) {
    const from = (dash / 3 + phase) * TURN;
    const path = arc(mantleAt(frame), () => 0.5 * frame.radius, from, from + DASH_LONG, 9);
    paintLick(painter, path, 3.2 * scale, scale, alpha);
  }
};

// --- What they do (H2, #6005) ------------------------------------------------------------

/** How long an answer stands on a foe, s, and the rake, which is one quick pull; the share of it that fades. */
export const ANSWER_SECONDS = 0.3;
export const RAKE_SECONDS = 0.2;
export const ANSWER_FADE = 0.35;
/** How long the talons, the fingers and the shards take to close, rise and strike, s. */
export const ANSWER_IN = 0.07;
/** How long a mote flies, s, and how long after the one before it leaves. */
export const MOTE_SECONDS = 0.4;
export const MOTE_GAP = 0.06;
/** How far past a body an answer or a mote is drawn, px. */
const DEED_REACH = 4 * ACTOR_RADIUS;

/** An answer as it stands: how far it has come, 0..1, and its alpha. */
export interface Answer {
  readonly come: number;
  readonly alpha: number;
  readonly seed: number;
}
/** Paints one answer on `hit`; `near` is the angle toward her, its near side. */
type AnswerPaint = (
  painter: SignaturePainter,
  hit: ImpactHit,
  near: number,
  answer: Answer,
) => void;

/** Harrier's Haste: one talon's rake down the near side, and mist torn off past it. */
const paintRake: AnswerPaint = (painter, hit, near, { come, alpha, seed }) => {
  const at = mantleAt(hit);
  const path = Array.from({ length: 13 }, (_, k) => {
    const share = (k / 12) * come;
    const out = ACTOR_RADIUS * (0.9 - 0.45 * Math.sin(Math.PI * share));
    return polar(at, out, near + 2 * (share - 0.5));
  });
  stroke(painter, path, 4.6, DEEP_TEAL, alpha);
  paintLick(painter, path, 4.2, 1, alpha);
  stroke(painter, path, 1.4, RIME_WHITE, alpha);
  const end = path[12] ?? at;
  painter.fillStyle(RIME_WHITE, alpha);
  for (let fleck = 0; fleck < 6; fleck += 1) {
    const way = near + 1 + 1.4 * (noise(seed, fleck) - 0.5);
    const place = polar(end, come * (2 + 6 * noise(seed, 10 + fleck)), way);
    painter.fillCircle(place.x, place.y, 0.9);
  }
};

/** Harrier's Grasp: two talons closing on the heels, one from each side. */
const paintHeels: AnswerPaint = (painter, hit, _near, { come, alpha }) => {
  for (const side of [-1, 1]) {
    const from = {
      x: hit.at.x + side * ACTOR_RADIUS * (1.5 - 0.4 * come),
      y: hit.at.y - 0.6 * ACTOR_RADIUS,
    };
    const claw = { from, angle: Math.PI / 2 - side * 0.1, long: 18, hook: side, half: 2.3 };
    paintClaw(painter, claw, 1, alpha);
  }
};

/** Where Grenth's three fingers stand round the feet, turns, and how flat a ring on the ground lies. */
const GRAVE = [0.12, 0.25, 0.38] as const;
const GROUND_FLAT = 0.5;

/** The point `out` px round `feet` at `angle`, on the ground. */
const roundFeet = (feet: Point, out: number, angle: number): Point => ({
  x: feet.x + Math.cos(angle) * out,
  y: feet.y + GROUND_FLAT * Math.sin(angle) * out,
});

/** Grenth's Grasp: three dark fingers up out of the ground at the feet. */
const paintGrave: AnswerPaint = (painter, hit, _near, { come, alpha }) => {
  for (const [index, turns] of GRAVE.entries()) {
    const from = roundFeet(hit.at, 1.18 * ACTOR_RADIUS, turns * TURN);
    painter.fillStyle(DEEP_TEAL, 0.6 * alpha);
    painter.fillCircle(from.x, from.y, 3);
    const lean = index - 1;
    const hook = lean === 0 ? 0.3 : -0.7 * lean;
    const claw = { from, angle: -Math.PI / 2 + 0.15 * lean, long: 11 * come, hook, half: 2 };
    paintClaw(painter, claw, 1, alpha, true);
  }
};

/** Whirling Charge: three shards into the near side, over a puff of mist. */
export const paintSplashed: AnswerPaint = (painter, hit, near, { come, alpha, seed }) => {
  const at = mantleAt(hit);
  paintMist(painter, polar(at, 0.85 * ACTOR_RADIUS, near), 7, 0.8 * alpha, seed);
  for (const off of [-0.5, 0, 0.5]) {
    const from = near + off;
    const back = polar(at, ACTOR_RADIUS * (2.1 - 0.75 * come), from);
    const inward = { x: -Math.cos(from), y: -Math.sin(from) };
    paintShard(painter, { back, way: inward, long: off === 0 ? 11 : 9, half: 2.5 }, 1, alpha);
  }
};

/** A condition gone off her: a dark mote in a pale rim. */
export function paintMote(painter: SignaturePainter, at: Point, alpha: number): void {
  painter.fillStyle(CYAN, alpha);
  painter.fillCircle(at.x, at.y, 2.6);
  painter.fillStyle(DEEP_TEAL, alpha);
  painter.fillCircle(at.x, at.y, 1.8);
}

/** Downwind: where a mote blows with nothing else to send it. */
const EAST: Point = { x: 1, y: 0 };

/** A mote `t` of its way off the shoulder of a body with its chest at `chest`, blown `way` on a lick of mist, `lane` px down. */
function paintBlown(
  painter: SignaturePainter,
  chest: Point,
  way: Point,
  t: number,
  lane: number,
): void {
  const out = step(chest, way, ACTOR_RADIUS * (0.7 + 1.1 * t));
  const at = { x: out.x, y: out.y - ACTOR_RADIUS * (0.55 + 0.45 * t) + lane };
  const tail = step(at, way, -9);
  const root = { x: tail.x, y: tail.y + 3 };
  const fade = 1 - 0.6 * t;
  const path = [0, 0.35, 0.7, 1].map((share) => lerpPoint(root, at, share));
  paintLick(painter, path, 3.4, 1, fade);
  paintMote(painter, at, fade);
}

/** A mote `t` of its way from her chest over to the foe's, bowed `lane` px aside, on a thread of mist. */
function paintCrossing(
  painter: SignaturePainter,
  chest: Point,
  foe: Point,
  t: number,
  lane: number,
): void {
  const way = along(chest, foe);
  const from = step(chest, way, ACTOR_RADIUS);
  const to = step(foe, way, -ACTOR_RADIUS);
  const at = (share: number): Point =>
    step(lerpPoint(from, to, share), turn(way, Math.PI / 2), lane * Math.sin(Math.PI * share));
  const thread = [0.3, 0.15, 0].map((behind) => at(Math.max(0, t - behind)));
  stroke(painter, thread, 1.2, CYAN, 0.8);
  paintMote(painter, at(t), 1);
}

/** How far apart two motes fly, px, and how far off the feet they rest under reduced motion, radii. */
const LANE = 8;
const REST_OUT = 1.3;

/** `count` motes off her: over to `foe`, or blown `way` with none; at rest round her feet under reduced motion. */
function paintMotes(
  painter: SignaturePainter,
  frame: ImpactFrame,
  count: number,
  foe: ImpactHit | undefined,
  way: Point,
): void {
  const { age, caster, casterFeet: feet, reducedMotion } = frame;
  if (caster === undefined || feet === undefined) {
    return;
  }
  const chest = mantleAt({ at: feet, tall: (feet.y - caster.y) / CASTER_HAND });
  for (let mote = 0; mote < count; mote += 1) {
    if (reducedMotion) {
      const angle = (mote / count + 0.25) * TURN;
      paintMote(painter, roundFeet(feet, REST_OUT * ACTOR_RADIUS, angle), 1);
      continue;
    }
    const t = (age - mote * MOTE_GAP) / MOTE_SECONDS;
    if (t < 0 || t >= 1) {
      continue;
    }
    const lane = LANE * (mote - (count - 1) / 2);
    if (foe === undefined) {
      paintBlown(painter, chest, way, easeOut(t), lane);
    } else {
      paintCrossing(painter, chest, mantleAt(foe), t, lane);
    }
  }
}

/** What one prayer's messages draw: its answer on each foe that `lands` holds for, and the motes off her. */
interface Deed {
  readonly answer?: {
    readonly paint: AnswerPaint;
    readonly seconds: number;
    readonly lands: (hit: ImpactHit) => boolean;
  };
  /** How many motes go off her for the statuses she lost. */
  readonly motes?: (removed: readonly string[]) => number;
  /** Whether the motes go over to the foe. */
  readonly crossing?: true;
  /** Whether they blow straight back from her, along her tail, and not downwind. */
  readonly back?: true;
  /** Whether its own cast draws nothing here, and is left to the generic marks. */
  readonly plainCast?: true;
}

/** A foe the message hurt, never her: her own cast marks her. */
export const hurt = (hit: Pick<ImpactHit, "damage" | "marked">): boolean =>
  hit.damage > 0 && !hit.marked;
const crippled = (hit: ImpactHit): boolean => hit.applied.includes("crippled");
const each = (removed: readonly string[]): number => removed.length;

const DEEDS: Readonly<Record<string, Deed>> = {
  // Cut short it takes one condition off her: the mote goes the way her tail does (H3).
  "enchanted-haste": {
    motes: (removed) => Math.min(1, removed.length),
    back: true,
    plainCast: true,
  },
  "grenths-grasp": {
    answer: { paint: paintGrave, seconds: ANSWER_SECONDS, lands: crippled },
    motes: each,
    crossing: true,
    plainCast: true,
  },
  "guiding-hands": { motes: (removed) => (removed.includes("blind") ? 1 : 0) },
  "harriers-grasp": {
    answer: { paint: paintHeels, seconds: ANSWER_SECONDS, lands: crippled },
    motes: each,
  },
  "harriers-haste": {
    answer: { paint: paintRake, seconds: RAKE_SECONDS, lands: hurt },
    plainCast: true,
  },
  [WHIRLING]: {
    answer: { paint: paintSplashed, seconds: ANSWER_SECONDS, lands: hurt },
    plainCast: true,
  },
};

/** The box round a body with its feet at `at`: an answer's, or a mote's. */
export const deedBox = (at: Point): Box => ({
  left: at.x - DEED_REACH,
  top: at.y - DEED_REACH,
  right: at.x + DEED_REACH,
  bottom: at.y + DEED_REACH,
});

/** `id`'s messages: the answer on each foe, and the motes off her. */
function deedArt(id: string, deed: Deed): ImpactArt {
  const { answer, motes } = deed;
  const motesOf = (frame: ImpactFrame): number => motes?.(frame.casterRemoved) ?? 0;
  const life = (frame: ImpactFrame): number => {
    const count = motesOf(frame);
    const flown = count === 0 ? 0 : MOTE_SECONDS + (count - 1) * MOTE_GAP;
    return frame.reducedMotion ? STILL_FLASH : Math.max(answer?.seconds ?? 0, flown);
  };
  return {
    ...(deed.plainCast === true
      ? { takes: (strike: SignatureStrike) => !strike.casterApplied.includes(id) }
      : {}),
    life,
    paintGround: none,
    paintAir(painter, frame) {
      const { age, casterFeet, hits, reducedMotion, seed } = frame;
      if (age >= life(frame)) {
        return;
      }
      const struck = answer === undefined ? [] : hits.filter(answer.lands);
      if (answer !== undefined && (reducedMotion || age < answer.seconds)) {
        const come = reducedMotion ? 1 : easeOut(clamp01(age / ANSWER_IN));
        const alpha = reducedMotion ? 1 : clamp01((1 - age / answer.seconds) / ANSWER_FADE);
        for (const [index, hit] of struck.entries()) {
          const near = casterFeet === undefined ? hit.facing : along(hit.at, casterFeet);
          answer.paint(painter, hit, angleOf(near), { come, alpha, seed: seed + index });
        }
      }
      const facing = deed.back === true ? frame.shoutedFrom?.facing : undefined;
      const way = facing === undefined ? EAST : { x: -facing.x, y: -facing.y };
      const foe = deed.crossing === true ? struck[0] : undefined;
      paintMotes(painter, frame, motesOf(frame), foe, way);
    },
    bounds: (x, y) => deedBox({ x, y }),
    // Whirling Charge's foes stand anywhere near the one she struck.
    hitBounds: deedBox,
    ...(motes === undefined ? {} : { casterBounds: deedBox }),
    ...(answer === undefined ? { casterRemovedOnly: true } : {}),
  };
}

// The ends that strike, and Lyssa's cast (H3, #6006).

/** How long a ribbon takes to its foe, s, how wide it is, px, and the share of its way it spans. */
export const RIBBON_SECONDS = 0.15;
const RIBBON_WIDE = 5;
const RIBBON_LONG = 0.75;
/** Where it leaves her and where it lands, radii off each chest: inside the bodies, as foes in reach all but touch. */
const RIBBON_FROM = 0.4;
const RIBBON_TO = 0.5;
/** How long Lyssa's ring takes out to the adjacent reach, s, and its curls: how many, their length, rad, and width, px. */
export const RING_SECONDS = 0.15;
const CURLS = 6;
const CURL_LONG = 1;
const CURL_WIDE = 3.4;
/** How far from a struck foe's feet the ring may be drawn, px: across her and out the far side. */
const RING_REACH = 2 * (AREA_ADJACENT + ACTOR_RADIUS);

/** A straight ribbon from her chest to the foe's, its head `t` of the way. */
export function paintRibbon(painter: SignaturePainter, chest: Point, foe: Point, t: number): void {
  const way = along(chest, foe);
  const from = step(chest, way, RIBBON_FROM * ACTOR_RADIUS);
  const to = step(foe, way, -RIBBON_TO * ACTOR_RADIUS);
  const back = Math.max(0, t - RIBBON_LONG);
  const path = Array.from({ length: 9 }, (_, k) =>
    lerpPoint(from, to, back + (t - back) * (k / 8)),
  );
  paintLick(painter, path, RIBBON_WIDE, 1, 1);
}

/** What a ribbon or the ring leaves on `hit`, `come` of it there. */
type TracePaint = (painter: SignaturePainter, hit: ImpactHit, answer: Answer) => void;

/** Weakness: two limp wisps hanging off the shoulders. */
const paintWisps: TracePaint = (painter, hit, { come, alpha }) => {
  const at = mantleAt(hit);
  for (const side of [-1, 1]) {
    const path = Array.from({ length: 11 }, (_, k) => {
      const share = (k / 10) * come;
      return {
        x: at.x + side * ACTOR_RADIUS * (0.35 + 0.62 * Math.sin((share * Math.PI) / 2)),
        y: at.y + ACTOR_RADIUS * (1.35 * share * share - 0.62),
      };
    });
    paintLick(painter, path, 5, 1, alpha, 0.5);
  }
};

/** An interrupt: rime shut over both hands, the way the foe faces. */
const paintFrost: TracePaint = (painter, hit, { come, alpha, seed }) => {
  for (const side of [-0.75, 0.75]) {
    const hand = polar(mantleAt(hit), 0.95 * ACTOR_RADIUS, angleOf(hit.facing) + side);
    painter.fillStyle(TEAL, alpha);
    painter.fillCircle(hand.x, hand.y, 4.4 * come);
    painter.fillStyle(ICE, alpha);
    painter.fillCircle(hand.x, hand.y, 3.7 * come);
    for (let spine = 0; spine < 6; spine += 1) {
      const angle = (spine / 6) * TURN;
      const long = 5.2 + noise(seed + side, spine);
      const ends = [polar(hand, 2.5 * come, angle), polar(hand, long * come, angle)];
      stroke(painter, ends, 1, RIME_WHITE, alpha);
    }
  }
};

/** Lyssa's ring round `at`, `t` of its way out to the adjacent reach: teal under mist, six curls running round it. */
function paintGale(painter: SignaturePainter, at: Point, t: number, seed: number): void {
  const out = ACTOR_RADIUS + (AREA_ADJACENT - ACTOR_RADIUS) * t;
  painter.lineStyle(2.2, TEAL, 0.8);
  painter.strokeCircle(at.x, at.y, out);
  painter.lineStyle(1.3, MIST, 1);
  painter.strokeCircle(at.x, at.y, out);
  for (let curl = 0; curl < CURLS; curl += 1) {
    const from = (curl / CURLS) * TURN + 0.1 * noise(seed, curl) + 0.5 * t;
    paintLick(
      painter,
      arc(at, () => out, from, from + CURL_LONG, 17),
      CURL_WIDE,
      1,
      1,
    );
  }
}

/** One end that strikes: the trace it leaves, and on whom; `ringed` is whether its own cast is the ring. */
interface StrikingEnd {
  readonly trace: TracePaint;
  readonly lands: (hit: Pick<ImpactHit, "applied" | "interrupted" | "marked">) => boolean;
  readonly ringed?: true;
}

const STRIKING_ENDS: Readonly<Record<string, StrikingEnd>> = {
  "attackers-insight": {
    trace: paintWisps,
    lands: (hit) => hit.applied.includes("weakness") && !hit.marked,
  },
  "lyssas-haste": {
    trace: paintFrost,
    lands: (hit) => hit.interrupted && !hit.marked,
    ringed: true,
  },
};

/** `id`'s end: a ribbon to each foe struck and its trace there; for the `ringed`, its cast's ring too. */
function strikingArt(id: string, { trace, lands, ringed }: StrikingEnd): ImpactArt {
  const isCast = ({ casterApplied }: Pick<ImpactFrame, "casterApplied">): boolean =>
    ringed === true && casterApplied.includes(id);
  /** When `hit` is reached, s: as the ring passes it, or as the ribbon lands. */
  const reachedAt = (frame: ImpactFrame, hit: ImpactHit): number => {
    const { casterFeet: feet, reducedMotion } = frame;
    if (reducedMotion) {
      return 0;
    }
    if (!isCast(frame) || feet === undefined) {
      return RIBBON_SECONDS;
    }
    const off = Math.hypot(hit.at.x - feet.x, hit.at.y - feet.y);
    return RING_SECONDS * clamp01((off - ACTOR_RADIUS) / (AREA_ADJACENT - ACTOR_RADIUS));
  };
  return {
    takes: (strike) => isCast(strike) || strike.hits.some(lands),
    life: ({ reducedMotion }) => (reducedMotion ? STILL_FLASH : RIBBON_SECONDS + ANSWER_SECONDS),
    paintGround(painter, frame) {
      const { age, casterFeet, reducedMotion, seed } = frame;
      if (casterFeet !== undefined && isCast(frame) && age < RING_SECONDS) {
        paintGale(painter, casterFeet, reducedMotion ? 1 : age / RING_SECONDS, seed);
      }
    },
    paintAir(painter, frame) {
      const { age, caster, casterFeet: feet, hits, reducedMotion, seed } = frame;
      const struck = hits.filter(lands);
      const flies = !reducedMotion && !isCast(frame) && age < RIBBON_SECONDS;
      if (flies && caster !== undefined && feet !== undefined) {
        const chest = mantleAt({ at: feet, tall: (feet.y - caster.y) / CASTER_HAND });
        for (const hit of struck) {
          paintRibbon(painter, chest, mantleAt(hit), age / RIBBON_SECONDS);
        }
      }
      for (const [index, hit] of struck.entries()) {
        const since = age - reachedAt(frame, hit);
        if (since < 0 || since >= (reducedMotion ? STILL_FLASH : ANSWER_SECONDS)) {
          continue;
        }
        const come = reducedMotion ? 1 : easeOut(clamp01(since / ANSWER_IN));
        const alpha = reducedMotion ? 1 : clamp01((1 - since / ANSWER_SECONDS) / ANSWER_FADE);
        trace(painter, hit, { come, alpha, seed: seed + index });
      }
    },
    bounds: (x, y) => areaBox(x, y, RING_REACH, 0),
    hitBounds: deedBox,
  };
}

// --- The thirteen -----------------------------------------------------------------------

/** One prayer's own part: its sign, and whether it is thrown by her attack, so gone at once with it. */
interface Wind {
  readonly sign?: SignPaint;
  readonly endsWithAttack?: true;
  readonly wantsTip?: true;
}

/** The twelve enchantments of the wind: each wears the collar. */
const COLLARED = {
  "attackers-insight": { sign: paintLens },
  "enchanted-haste": {},
  "featherfoot-grace": { sign: paintFeathers },
  "grenths-grasp": { sign: paintFingers },
  "guiding-hands": { sign: paintRime, endsWithAttack: true, wantsTip: true },
  "harriers-grasp": { sign: paintTalons },
  "harriers-haste": { sign: paintTalon },
  "lyssas-haste": { sign: paintDashes },
  onslaught: { sign: paintGusts },
  "vow-of-piety": { sign: paintFold },
  [WHIRLING]: { endsWithAttack: true },
  "zealous-vow": { sign: paintDrop },
} as const satisfies Record<string, Wind>;
/** The four that make her faster: each wears the tail. */
const FAST = ["enchanted-haste", "featherfoot-grace", "harriers-haste", WHIRLING];

/** The three colds (I1): each wears the collar too, its sign in `wind-cold.ts`. */
const COLDS = ["grenths-aura", "grenths-fingers", "rending-aura"];

const isCollared = (id: string): boolean => Object.hasOwn(COLLARED, id) || COLDS.includes(id);

/**
 * Which of `worn` draws the collar: the first of the fifteen in `worn`'s own
 * order, the one its looks are painted in, so the collar lies under every sign.
 */
export function collarOwner(worn: readonly string[]): string | undefined {
  return worn.find(isCollared);
}

/** Which of `worn` draws the tail: the first of the four that make her faster. */
export function tailOwner(worn: readonly string[]): string | undefined {
  return worn.find((id) => FAST.includes(id));
}

/** How far a prayer has formed, 0..1: whole once renewed, and under reduced motion. */
function formedOf(frame: OnBodyFrame): number {
  return frame.reducedMotion || frame.renewedAt !== null
    ? 1
    : clamp01(elapsed(frame) / FORM_SECONDS);
}

/** Everything a wind may paint round a body: the tail's end is the farthest. */
const windBounds = bodyBounds(1 + TAIL_LONG + TAIL_BEND, 4);

/** A sign blown off with the end: downwind and fading, held under reduced motion. */
function paintSignGone(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  sign: SignPaint,
  t: number,
): void {
  const by = (p: Point): Point => ({ x: p.x + 0.5 * frame.radius * t, y: p.y });
  const tip = frame.tip === undefined ? undefined : by(frame.tip);
  sign(painter, { ...frame, at: by(frame.at), tip }, 1 - t);
}

/** The collar, the tail and `wind`'s sign on the body, and the collar unwinding as it ends. */
export function wornArt(wind: Wind): OnBodyArt {
  const { sign } = wind;
  return {
    paintUnder(painter, frame) {
      const { moving, statusId, worn } = frame;
      if (!holds(frame) || moving === undefined) {
        return;
      }
      if (tailOwner(worn) === statusId) {
        paintTail(painter, frame, moving);
      }
      // Its id sorts last of the four, so its ice lies on whichever's tail.
      if (statusId === WHIRLING) {
        paintTailShards(painter, frame, moving);
      }
    },
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const formed = formedOf(frame);
      if (collarOwner(frame.worn) === frame.statusId) {
        // Over another prayer's the collar is there already: it never winds on twice.
        const shared = frame.worn.filter(isCollared).length > 1;
        paintCollar(painter, frame, shared ? 1 : formed);
      }
      sign?.(painter, frame, formed);
    },
    bounds: windBounds,
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        // A release spent it: the release's own ring stands alone.
        if (frame.releasedBy !== null || (wind.endsWithAttack === true && spentByAttack(frame))) {
          return;
        }
        const gone = frame.reducedMotion ? END_STILL : t;
        // Only the one that drew the collar takes it off: under another's end it stays on.
        if (collarOwner(frame.worn) === frame.statusId) {
          paintUnwinding(painter, frame, gone);
        }
        if (sign !== undefined) {
          paintSignGone(painter, frame, sign, gone);
        }
      },
    },
    ...(wind.wantsTip === true ? { wantsTip: true } : {}),
  };
}

/** Signet of Mystic Speed: no enchantment, so its coin alone, which fades. */
const COIN_WORN: OnBodyArt = {
  paintUnder() {
    // The coin is all on the flank.
  },
  paintOver(painter, frame) {
    if (holds(frame)) {
      paintCoin(painter, frame, formedOf(frame));
    }
  },
  bounds: windBounds,
  end: {
    seconds: END_SECONDS,
    paint(painter, frame, t) {
      paintCoin(painter, frame, 1 - (frame.reducedMotion ? END_STILL : t));
    },
  },
};

function windOf(id: keyof typeof COLLARED): SkillSignature {
  const deed = DEEDS[id];
  const end = STRIKING_ENDS[id];
  const onBody = wornArt(COLLARED[id]);
  if (end !== undefined) {
    return capped({ impact: strikingArt(id, end), onBody });
  }
  return deed === undefined ? { onBody } : capped({ impact: deedArt(id, deed), onBody });
}

export const WIND_PRAYERS_SIGNATURES: SignatureTable = {
  "dervish.harriers-haste": windOf("harriers-haste"),
  "dervish.whirling-charge": windOf("whirling-charge"),
  "dervish.featherfoot-grace": windOf("featherfoot-grace"),
  "dervish.enchanted-haste": windOf("enchanted-haste"),
  "dervish.harriers-grasp": windOf("harriers-grasp"),
  "dervish.grenths-grasp": windOf("grenths-grasp"),
  "dervish.guiding-hands": windOf("guiding-hands"),
  "dervish.onslaught": windOf("onslaught"),
  "dervish.zealous-vow": windOf("zealous-vow"),
  "dervish.attackers-insight": windOf("attackers-insight"),
  "dervish.vow-of-piety": windOf("vow-of-piety"),
  "dervish.lyssas-haste": windOf("lyssas-haste"),
  "dervish.signet-of-mystic-speed": { onBody: COIN_WORN },
};
