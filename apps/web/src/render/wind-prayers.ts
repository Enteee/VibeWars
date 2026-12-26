/**
 * The Dervish's Wind Prayers (epic #5273), as the asset-designer's study draws
 * them (docs/art/5273-water-winds-study.md, #5988). They are the Water family,
 * but hers is a wind, not ice: mist with a white lit side and a teal shaded
 * one, always a soft tapering curve. It never breaks; it blows away. Whirling
 * Charge alone deals cold, and alone borrows the Elementalist's shard.
 *
 * One collar of mist per body, on the shoulders, however many are worn: the
 * first of the twelve enchantments draws it, and each adds only its sign, each
 * in a place of its own. The four that make her faster share one tail, off her
 * back and under her while she moves. At the end the collar unwinds and blows
 * off; under a release she spent it, and only the release's own ring shows.
 *
 * The collar, feathers, fold, drop and coin are the screen's and never turn;
 * the talons, fingers, gusts, lens and tail turn with her. Under reduced motion
 * the tail is short and still, the dashes stand, and the end is one held frame.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { noise } from "./meteor-shower.js";
import { bodyBounds, clamp01, elapsed, holds, TURN } from "./signature-kit.js";
import type {
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { spentByAttack } from "./steel-commands.js";
import { headAt, lerpPoint, step, stroke, turn } from "./steel-vocab.js";
import { CYAN, DEEP_TEAL, ICE, MIST, TEAL } from "./water-strikes.js";

// Wind Prayers, the wind worn (H1, #6004).

/** The lit side's white, and the pale edge that holds a dark finger on a dark robe. */
const RIME_WHITE = 0xffffff;
const PALE_EDGE = 0x9fd6d8;

/** The point `out` px from `at` at `angle`. */
const polar = (at: Point, out: number, angle: number): Point => ({
  x: at.x + Math.cos(angle) * out,
  y: at.y + Math.sin(angle) * out,
});
const angleOf = (v: Point): number => Math.atan2(v.y, v.x);

/** A look's size scale: 1 on a body of radius 14, the study's. */
const scaleOf = (frame: OnBodyFrame): number => frame.radius / ACTOR_RADIUS;

/** How far up the figure the collar's middle lies, of its height: its arch then lies on the shoulders. */
const MANTLE = 0.4;

/** The middle of the collar and of every sign but the lens and the blade: her chest. */
export const mantleAt = (frame: Pick<OnBodyFrame, "at" | "tall">): Point => ({
  x: frame.at.x,
  y: frame.at.y - MANTLE * frame.tall,
});

/** `count` points about `at` from angle `from` to `to`, `out` px off it by the share of the way. */
function arc(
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
function paintLick(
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

/** Whirling Charge's three shards, riding in the tail point first. */
function paintTailShards(painter: SignaturePainter, frame: OnBodyFrame, moving: Point): void {
  const scale = scaleOf(frame);
  const at = tailOf(frame, moving);
  const way = turn(moving, 0.2);
  const side = turn(way, Math.PI / 2);
  // Light comes from the north-west: the facet away from it is the shaded one.
  const lit = side.x + side.y > 0 ? -1 : 1;
  for (const [share, aside] of TAIL_SHARDS) {
    const back = step(at(share, aside), way, -0.5 * SHARD_LONG * scale);
    const tip = step(back, way, SHARD_LONG * scale);
    const waist = step(back, way, 0.38 * SHARD_LONG * scale);
    for (const [facet, colour] of [
      [-lit, TEAL],
      [lit, ICE],
    ] as const) {
      const out = step(waist, side, facet * SHARD_HALF * scale);
      painter.fillStyle(colour, 1);
      painter.fillTriangle(back.x, back.y, out.x, out.y, tip.x, tip.y);
      stroke(painter, [back, out, tip], 0.5 * scale, DEEP_TEAL, 1);
    }
  }
}

// --- The signs --------------------------------------------------------------------------

type SignPaint = (painter: SignaturePainter, frame: OnBodyFrame, alpha: number) => void;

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

/** Zealous Vow: a drop on the chest, hollow. H2 fills it. */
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

/** Attacker's Insight: a thin lens across the brow. H2 lights it. */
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
  painter.fillStyle(PALE_EDGE, 0.85 * alpha);
  painter.fillPoints(outline, true);
  painter.lineStyle(0.7 * scale, DEEP_TEAL, alpha);
  painter.strokePoints(outline, true);
  stroke(painter, edge(1), 0.8 * scale, RIME_WHITE, alpha);
};

/** Vow of Piety: a second fold of mist under the collar. H2 runs its light round it. */
const paintFold: SignPaint = (painter, frame, alpha) => {
  const { radius } = frame;
  const scale = scaleOf(frame);
  const at = mantleAt(frame);
  const from = 0.52 * TURN;
  const to = 0.98 * TURN;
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

// --- The thirteen -----------------------------------------------------------------------

/** One prayer's own part: its sign, and whether it is thrown by her attack, so gone at once with it. */
interface Wind {
  readonly sign?: SignPaint;
  readonly endsWithAttack?: true;
  readonly wantsTip?: true;
}

const WHIRLING = "whirling-charge";
/** The twelve enchantments: each wears the collar. */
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

const isCollared = (id: string): boolean => Object.hasOwn(COLLARED, id);

/**
 * Which of `worn` draws the collar: the first of the twelve in `worn`'s own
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
function wornArt(wind: Wind): OnBodyArt {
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

const windOf = (id: keyof typeof COLLARED): SkillSignature => ({ onBody: wornArt(COLLARED[id]) });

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
