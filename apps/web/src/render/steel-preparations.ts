import type { Box } from "./graphics-cull.js";
import { capped, clamp01, easeOut } from "./signature-kit.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import {
  CHEST_AT,
  FLETCH,
  HANDOVER_SECONDS,
  PLAIN,
  STRIKE_SECONDS,
  landing,
  strikeBounds,
  under,
  type Landing,
} from "./steel-arrows.js";
import { returnBounds, returned } from "./steel-payoffs.js";
import { spentOf } from "./steel-stances.js";
import {
  ELITE_GOLD,
  ENERGY,
  IRON,
  IRON_DARK,
  STEEL,
  STEEL_EDGE,
  chestAt,
  star,
  step,
  stroke,
  turn,
} from "./steel-vocab.js";

/**
 * The steel preparations (#5516, Ranger slice 1E1 of #5273): Marksmanship,
 * Expertise and Wilderness Survival board E, from
 * `docs/art/5273-steel-preparations-study.md`. The Ranger is prepared, not
 * the arrow: a preparation is a self cast that puts a `preparation` status
 * on the Ranger, so its look has two places. The take, board B's readied
 * spark at the bow hand with the preparation's own head lit in its heart
 * over the last third; and the fletch, a short prepared arrow worn at the
 * quiver slot for the status's life. Seeking Arrows adds the snap, the
 * fletch broken in two when an arrow fails.
 *
 * The spark, the slot, the token and its gold band are shared: the rider
 * preparations (1E2) add only their heads and lands. Nothing keys on an
 * amount and nothing loops: the snap's 300 ms is the longest beat.
 */

/** The arrow sprite's lit top and the vanes' dark edge (`steel-arrow-vocab.mjs`'s `shaftLit`, `fletchDark`). */
export const SHAFT_LIT = 0xe8d8b0;
export const FLETCH_DARK = 0x4f8a3a;

/** The readied spark: from and to, px, over the cast, and how fast it goes once let go, s. */
const READY_FROM = 3;
const READY_TO = 7;
const READY_GONE = 0.15;
/** Where in the cast the head lights in the spark's heart, and the token's size there. */
const HEAD_LIGHTS = 2 / 3;
const HEART_SCALE = 0.6;

/** The quiver slot: how far behind the chest, body radii, and how far up, px. */
const SLOT_BACK = 0.55;
const SLOT_UP = 6;
/** The token's screen-fixed way, head up and a little right, whatever the facing. */
const TOKEN_ANGLE = -1.13;
export const TOKEN_WAY: Point = { x: Math.cos(TOKEN_ANGLE), y: Math.sin(TOKEN_ANGLE) };
const TOKEN_ACROSS: Point = turn(TOKEN_WAY, Math.PI / 2);
/** The fletch's length, px, and how much of its tip the head takes. */
const FLETCH_LONG = 9;
const HEAD_TAKES = 2.6;
/** Rapid Fire's two fletches: how far apart either side of the slot, and the second's lead, px. */
const PAIR_APART = 1.9;
const PAIR_LEAD = 1.2;
/** How far round the slot a token reaches, px: the wind's farthest line, with its stroke. */
const TOKEN_REACH = 12;

/** The snap: how long the halves fall, s, each half's length and offset from the slot, and the drop, px. */
const SNAP_SECONDS = 0.3;
const HALF_LONG = 4.6;
const HALF_OFF = 2.4;
const SNAP_DROP = 4;
/** The snap under reduced motion: the halves held part-way apart. */
const SNAP_HELD = 0.5;
/** Glass's pane: the edge white at this alpha over its blue hairline. */
const GLASS_ALPHA = 0.55;
/** Melandru's vanes: two leaves this long, px, splayed this far off the line back, rad. */
const LEAF_VANE = 4.2;
const LEAF_SPLAY = 0.75;

/** A head on a fletch's tip, pointing along `way`, `k` its scale. */
export type Head = (
  painter: SignaturePainter,
  tip: Point,
  way: Point,
  across: Point,
  k: number,
  alpha: number,
) => void;

/** A worn token drawn round `at`, `k` its scale: the fletch at the slot, or small in the spark's heart. */
export type Token = (painter: SignaturePainter, at: Point, k: number, alpha: number) => void;

function fill(
  painter: SignaturePainter,
  points: readonly Point[],
  colour: number,
  alpha: number,
): void {
  painter.fillStyle(colour, alpha);
  painter.fillPoints(points, true);
}

/** The plain steel head: a 3.2 px triangle, iron under steel, with a lit spine. */
export const plainHead: Head = (painter, tip, way, across, k, alpha) => {
  const base = step(tip, way, -3.2 * k);
  fill(painter, [tip, step(base, across, -1.5 * k), step(base, across, 1.5 * k)], IRON, alpha);
  const inner = step(base, way, 0.4 * k);
  fill(
    painter,
    [step(tip, way, -0.4 * k), step(inner, across, -k), step(inner, across, k)],
    STEEL,
    alpha,
  );
  stroke(
    painter,
    [step(tip, way, -0.6 * k), step(base, way, 0.6 * k)],
    0.5 * k,
    STEEL_EDGE,
    0.9 * alpha,
  );
};

/** Seeking Arrows' eye: a hollow steel ring for a head. */
export const eyeHead: Head = (painter, tip, way, _across, k, alpha) => {
  const centre = step(tip, way, -2 * k);
  painter.lineStyle(2 * k, IRON, alpha);
  painter.strokeCircle(centre.x, centre.y, 2.2 * k);
  painter.lineStyle(0.9 * k, STEEL_EDGE, alpha);
  painter.strokeCircle(centre.x, centre.y, 2.2 * k);
};

/** Read the Wind's: the plain head, and two steel lines trailing off the shaft, a still. */
export const windHead: Head = (painter, tip, way, across, k, alpha) => {
  plainHead(painter, tip, way, across, k, alpha);
  for (const [back, sign] of [
    [5, -1],
    [7.5, 1],
  ] as const) {
    const from = step(step(tip, way, -back * k), across, sign * 2.6 * k);
    stroke(painter, [from, step(from, way, -5 * k)], 0.9 * k, STEEL, 0.75 * alpha);
  }
};

/** A leaf: a fletch-green blade `long` px from `at` along `way`, with a dark midrib. */
function leaf(painter: SignaturePainter, at: Point, way: Point, long: number, alpha: number): void {
  const across = turn(way, Math.PI / 2);
  const tip = step(at, way, long);
  const waist = step(at, way, long * 0.45);
  const blade = [at, step(waist, across, -long * 0.38), tip, step(waist, across, long * 0.38)];
  fill(painter, blade, FLETCH, alpha);
  painter.lineStyle(0.45, FLETCH_DARK, alpha);
  painter.strokePoints(blade, true);
  stroke(painter, [at, tip], 0.4, FLETCH_DARK, 0.9 * alpha);
}

/** Glass Arrows': a pane for a head, the edge white at half alpha on an Energy-blue hairline, with a glint. */
export const glassHead: Head = (painter, tip, way, across, k, alpha) => {
  const base = step(tip, way, -3.6 * k);
  const pane = [tip, step(base, across, -1.8 * k), step(base, across, 1.8 * k)];
  fill(painter, pane, STEEL_EDGE, GLASS_ALPHA * alpha);
  painter.lineStyle(0.7 * k, ENERGY, alpha);
  painter.strokePoints(pane, true);
  const glint = step(tip, way, -1.6 * k);
  painter.fillStyle(STEEL_EDGE, alpha);
  painter.fillCircle(glint.x, glint.y, 0.6 * k);
};

/** A steel bracket either side of a line through `at` along `way`, `apart` off it: Expert Focus's sight. */
function brackets(
  painter: SignaturePainter,
  at: Point,
  way: Point,
  size: { ahead: number; behind: number; apart: number; lip: number; width: number },
  alpha: number,
): void {
  const across = turn(way, Math.PI / 2);
  for (const sign of [-1, 1]) {
    const front = step(step(at, way, size.ahead), across, sign * size.apart);
    const back = step(step(at, way, -size.behind), across, sign * size.apart);
    stroke(painter, [front, back], size.width * 2.2, IRON, alpha);
    stroke(painter, [front, back], size.width, STEEL, alpha);
    stroke(painter, [front, step(front, across, -sign * size.lip)], size.width, STEEL, alpha);
    stroke(painter, [back, step(back, across, -sign * size.lip)], size.width, STEEL, alpha);
  }
}

/** Expert Focus's: the plain head inside two steel brackets, a sight with nothing in it. */
export const bracketHead: Head = (painter, tip, way, across, k, alpha) => {
  plainHead(painter, tip, way, across, k, alpha);
  brackets(
    painter,
    tip,
    way,
    { ahead: 0.8 * k, behind: 4 * k, apart: 3 * k, lip: 1.4 * k, width: 0.8 * k },
    alpha,
  );
};

/** Barbed Arrows': the plain head with two back-swept barbs at its base. Melandru's wears it too. */
export const barbHead: Head = (painter, tip, way, across, k, alpha) => {
  plainHead(painter, tip, way, across, k, alpha);
  const base = step(tip, way, -3 * k);
  for (const sign of [-1, 1]) {
    const root = step(base, across, sign * 0.8 * k);
    const out = step(step(base, way, -2.6 * k), across, sign * 2.6 * k);
    fill(painter, [root, out, step(base, way, -1.2 * k)], IRON, alpha);
    stroke(painter, [step(root, way, -0.3 * k), step(out, way, 0.4 * k)], 0.8 * k, STEEL, alpha);
  }
};

/** A gold band across a shaft at `at`: board A's elite rim moved to the token. */
function band(
  painter: SignaturePainter,
  at: Point,
  way: Point,
  across: Point,
  half: { along: number; across: number },
  alpha: number,
): void {
  const near = step(at, way, -half.along);
  const far = step(at, way, half.along);
  fill(
    painter,
    [
      step(near, across, -half.across),
      step(near, across, half.across),
      step(far, across, half.across),
      step(far, across, -half.across),
    ],
    ELITE_GOLD,
    alpha,
  );
}

/** The two green vanes at a nock, outlined in the fletch's dark. */
function vanes(
  painter: SignaturePainter,
  nock: Point,
  way: Point,
  across: Point,
  k: number,
  alpha: number,
): void {
  const near = step(nock, way, 0.6 * k);
  const far = step(nock, way, 3.4 * k);
  for (const sign of [-1, 1]) {
    const blade = [
      near,
      step(near, across, sign * 1.8 * k),
      step(far, across, sign * 0.8 * k),
      far,
    ];
    fill(painter, blade, FLETCH, 0.95 * alpha);
    painter.lineStyle(0.4 * k, FLETCH_DARK, alpha);
    painter.strokePoints(blade, true);
  }
}

/** A shaft from `nock` to `end`: iron, lit along its top. */
function shaft(painter: SignaturePainter, nock: Point, end: Point, k: number, alpha: number): void {
  stroke(painter, [nock, end], 2.4 * k, IRON, alpha);
  stroke(painter, [nock, end], k, SHAFT_LIT, alpha);
}

/** What a fletch wears beyond its head: the gold band, Melandru's leaves for vanes, the wager's mote at the nock. */
export interface FletchLook {
  readonly elite?: boolean;
  readonly leaves?: boolean;
  readonly mote?: boolean;
}

/** One fletch: a prepared arrow `long` px centred on `at` along `way`, `head` on it, worn as `look` says. */
function paintFletch(
  painter: SignaturePainter,
  at: Point,
  head: Head,
  options: FletchLook & { way: Point; long: number; k: number; alpha: number },
): void {
  const { way, k, alpha } = options;
  const across = turn(way, Math.PI / 2);
  const nock = step(at, way, (-options.long / 2) * k);
  const tip = step(at, way, (options.long / 2) * k);
  shaft(painter, nock, step(tip, way, -HEAD_TAKES * k), k, alpha);
  if (options.leaves === true) {
    const back = turn(way, Math.PI);
    for (const sign of [-1, 1]) {
      leaf(painter, step(nock, way, 0.5 * k), turn(back, sign * LEAF_SPLAY), LEAF_VANE * k, alpha);
    }
  } else {
    vanes(painter, nock, way, across, k, alpha);
  }
  if (options.mote === true) {
    const mote = step(nock, way, -1.2 * k);
    painter.fillStyle(ENERGY, 0.95 * alpha);
    painter.fillCircle(mote.x, mote.y, 1.7 * k);
  }
  if (options.elite === true) {
    band(painter, step(at, way, -0.5 * k), way, across, { along: 0.8 * k, across: 1.8 * k }, alpha);
  }
  head(painter, tip, way, across, k, alpha);
}

/** The fletch token: one 9 px prepared arrow with `head`, screen-fixed head-up, worn as `look` says. */
export function fletchToken(head: Head, look: FletchLook = {}): Token {
  return (painter, at, k, alpha) => {
    paintFletch(painter, at, head, { ...look, way: TOKEN_WAY, long: FLETCH_LONG, k, alpha });
  };
}

/** Rapid Fire's pair: two plain fletches side by side, the second a little ahead. */
export const PAIR_TOKEN: Token = (painter, at, k, alpha) => {
  const plain = fletchToken(plainHead);
  plain(painter, step(at, TOKEN_ACROSS, -PAIR_APART * k), k, alpha);
  plain(painter, step(step(at, TOKEN_ACROSS, PAIR_APART * k), TOKEN_WAY, PAIR_LEAD * k), k, alpha);
};

/** Trapper's Focus' stake: no arrow, an iron peg, a green knot on top, two trap teeth at its foot, banded gold. */
export const STAKE_TOKEN: Token = (painter, at, k, alpha) => {
  const down: Point = { x: 0, y: 1 };
  const right: Point = { x: 1, y: 0 };
  const foot = step(at, down, 4 * k);
  const top = step(at, down, -4.5 * k);
  stroke(painter, [foot, top], 2.6 * k, IRON_DARK, alpha);
  stroke(painter, [foot, top], 1.4 * k, IRON, alpha);
  stroke(painter, [step(foot, down, -k), step(top, down, k)], 0.5 * k, STEEL, 0.8 * alpha);
  for (const sign of [-1, 1]) {
    fill(
      painter,
      [
        step(foot, right, sign * 0.8 * k),
        step(step(foot, right, sign * 3.2 * k), down, -2.2 * k),
        step(foot, right, sign * 2.4 * k),
      ],
      STEEL,
      alpha,
    );
  }
  painter.fillStyle(FLETCH_DARK, alpha);
  painter.fillCircle(top.x, top.y, 1.9 * k);
  painter.fillStyle(FLETCH, alpha);
  painter.fillCircle(top.x, top.y, 1.2 * k);
  band(painter, at, down, right, { along: 0.7 * k, across: 1.8 * k }, alpha);
};

/**
 * The take: board B's readied spark at the bow hand, growing from 3 to 7 px
 * with the cast, gone as the cast lets go or stops. Over the last third the
 * preparation's `token` lights in its heart at 0.6 size, in place of the
 * fletch's green; an `elite` spark carries board A's gold rim. With neither,
 * Disrupting Accuracy's take. Under reduced motion, held at full size with
 * the head lit.
 */
export function readiedSpark(options: { token?: Token; elite?: boolean } = {}): CastArt {
  return {
    paintGround() {
      // The spark is all at the hand; the elite sigil is at the feet.
    },
    paintAir(painter, frame) {
      const { beat } = frame;
      if (beat.phase === "stopped") {
        return;
      }
      const alpha =
        beat.phase === "casting"
          ? 1
          : frame.reducedMotion
            ? 0
            : 1 - clamp01(beat.since / READY_GONE);
      if (alpha <= 0) {
        return;
      }
      const grown = frame.reducedMotion || beat.phase === "released" ? 1 : clamp01(beat.progress);
      const radius = READY_FROM + (READY_TO - READY_FROM) * grown;
      star(painter, frame.hand, radius + 1.1, IRON, alpha, 6);
      if (options.elite === true) {
        star(painter, frame.hand, radius + 0.4, ELITE_GOLD, alpha, 6);
      }
      star(painter, frame.hand, radius, STEEL, alpha, 6);
      const lit = clamp01((grown - HEAD_LIGHTS) / (1 - HEAD_LIGHTS));
      if (options.token === undefined || lit <= 0) {
        star(painter, frame.hand, radius * 0.42, FLETCH, alpha, 4);
        return;
      }
      options.token(painter, frame.hand, HEART_SCALE, lit * alpha);
    },
  };
}

/** The quiver slot of a body: its back shoulder, opposite its facing, raised. */
export function slotOf(frame: OnBodyFrame): Point {
  const chest = chestAt(frame.at, frame.tall);
  return step(step(chest, frame.facing, -SLOT_BACK * frame.radius), { x: 0, y: -1 }, SLOT_UP);
}

/** Everything a token at the slot paints round a body at `x`, `y`, `tall` high, of `radius`, the snap's drop with it. */
function slotBounds(x: number, y: number, tall: number, radius: number): Box {
  const chestY = chestAt({ x, y }, tall).y;
  const out = SLOT_BACK * radius + TOKEN_REACH;
  return {
    left: x - out,
    top: chestY - SLOT_UP - out,
    right: x + out,
    bottom: chestY - SLOT_UP + out + SNAP_DROP * 1.3,
  };
}

/**
 * Seeking Arrows' snap: the fletch broken in two at the slot, the halves
 * tilting apart and falling over 300 ms, fading. Only when an arrow failed
 * and ended it (`spentOf`); a run-out, a swap or a strip paints nothing.
 */
function snap(head: Head): OnBodyEnd {
  return {
    seconds: SNAP_SECONDS,
    paint(painter, frame, t) {
      if (!spentOf(frame)) {
        return;
      }
      const k = frame.reducedMotion ? SNAP_HELD : clamp01(t);
      const alpha = frame.reducedMotion ? 1 : 1 - 0.7 * k;
      const at = slotOf(frame);
      const down: Point = { x: 0, y: 1 };
      const drop = SNAP_DROP * k;
      const upper = step(step(at, TOKEN_WAY, HALF_OFF), down, drop);
      const lower = step(step(at, TOKEN_WAY, -HALF_OFF), down, drop * 1.3);
      const upperWay = turn(TOKEN_WAY, -0.5 * k - 0.15);
      const lowerWay = turn(TOKEN_WAY, 0.7 * k + 0.2);
      paintFletch(painter, upper, head, {
        elite: false,
        way: upperWay,
        long: HALF_LONG,
        k: 1,
        alpha,
      });
      // The lower half: the shaft and vanes alone, no head.
      const nock = step(lower, lowerWay, -HALF_LONG / 2);
      shaft(painter, nock, step(lower, lowerWay, HALF_LONG / 2), 1, alpha);
      vanes(painter, nock, lowerWay, turn(lowerWay, Math.PI / 2), 1, alpha);
    },
  };
}

/** A preparation: the token it wears, whether it is elite, and the head its snap breaks (Seeking Arrows only). */
export interface Preparation {
  readonly token: Token;
  readonly elite: boolean;
  readonly snaps?: Head;
}

/** The token worn at the quiver slot, a still over the body; nothing under it. */
function worn(preparation: Preparation): OnBodyArt {
  return {
    paintUnder() {
      // No preparation ring: the renderer draws none, and the token is the one tell.
    },
    paintOver(painter, frame) {
      preparation.token(painter, slotOf(frame), 1, 1);
    },
    bounds: slotBounds,
    ...(preparation.snaps === undefined ? {} : { end: snap(preparation.snaps) }),
  };
}

/** A preparation's look: the take at the hand and the token at the slot. */
export function preparationSignature(preparation: Preparation): SkillSignature {
  return capped({
    cast: readiedSpark({ token: preparation.token, elite: preparation.elite }),
    onBody: worn(preparation),
  });
}

// --- The four ---------------------------------------------------------------------

/** Seeking Arrows: the eye, and the snap when an arrow fails. */
export const SEEKING_ARROWS = preparationSignature({
  token: fletchToken(eyeHead),
  elite: false,
  snaps: eyeHead,
});
/** Read the Wind: the wind, a still. */
export const READ_THE_WIND = preparationSignature({ token: fletchToken(windHead), elite: false });
/** Rapid Fire: the pair. */
export const RAPID_FIRE = preparationSignature({ token: PAIR_TOKEN, elite: false });
/** Trapper's Focus: gold; the stake, banded. */
export const TRAPPERS_FOCUS = preparationSignature({ token: STAKE_TOKEN, elite: true });

// --- The riders' lands (#5517) ----------------------------------------------------

/** How long the hooks stand, s, the last quarter fading; the leaf-fall's and the shatter's scatter; the focus closing. */
const HOOKS_SECONDS = STRIKE_SECONDS;
const SCATTER_SECONDS = 0.4;
const FOCUS_CLOSES = 0.3;
/** The leaf-fall's three leaves and the shatter's five shards: each off the line back by \`turn\` rad, \`far\` px out, \`long\` px. */
const FALLING_LEAVES = [
  { turn: -2.3, far: 5, long: 4 },
  { turn: -1.6, far: 8, long: 3.4 },
  { turn: -2.9, far: 7.5, long: 3 },
] as const;
const SHARDS = [
  { turn: -2.2, far: 4, long: 4.5 },
  { turn: -1.4, far: 6, long: 3.4 },
  { turn: -2.9, far: 6.5, long: 3.8 },
  { turn: 2.4, far: 5, long: 3.2 },
  { turn: 3.4, far: 7, long: 2.8 },
] as const;
/** The shatter's core: a pane disc this far back out of the entry and this wide, px. */
const SHATTER_BACK = 3;
const SHATTER_CORE = 2.6;
/** The focus: the worn brackets at twice the token's, open this far off the line and closing by this much, px. */
const FOCUS_OPEN = 6.5;
const FOCUS_CLOSE = 2.5;
/** The wager lost: two motes leaving up off the bow hand, from \`near\` to \`far\` px, as the study has them. */
const LOST_MOTES = [
  { way: { x: 0.3, y: -1 }, near: 5, far: 10, radius: 1.7, alpha: 0.9, fades: 0.4 },
  { way: { x: -0.4, y: -1 }, near: 10, far: 17, radius: 1.3, alpha: 0.55, fades: 0.3 },
] as const;
const LOST_STAR = 3.6;

/** What a rider message lands: each mark keyed on its hit's own counts, never an amount. */
interface Rider {
  readonly id: string;
  /** Barbed's and Melandru's: the hooks on a bleed applied. */
  readonly hooks: boolean;
  /** Melandru's: the leaf-fall on a damage. */
  readonly leafFall: boolean;
  /** Glass's: the shatter on a bleed applied (a block's only rider). */
  readonly shatter: boolean;
  /** Expert Focus's: the brackets closing on a damage. */
  readonly focus: boolean;
}

const bled = (hit: ImpactHit): boolean => hit.applied.includes("bleeding");
const harmed = (hit: ImpactHit): boolean => hit.damage >= 1;

/** A land's time: 0 to 1 over \`seconds\`, eased, and whole under reduced motion. */
export function progressOf(frame: ImpactFrame, seconds: number): number {
  return frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / seconds));
}

/** A land's fade: whole, then gone over the last quarter of \`seconds\`; held whole under reduced motion. */
export function fadeOver(frame: ImpactFrame, seconds: number): number {
  return frame.reducedMotion ? 1 : 1 - clamp01((frame.age - seconds * 0.75) / (seconds * 0.25));
}

/** A direction \`angle\` rad off the line back, turned so that a negative angle always climbs the screen. */
function offBack(way: Point, angle: number): Point {
  return turn(way, way.x >= 0 ? angle : -angle);
}

/** The hooks: two back-swept iron hooks standing out of the entry either side of the line, lit tips. */
function hooks(painter: SignaturePainter, place: Landing, alpha: number): void {
  const across = turn(place.way, Math.PI / 2);
  for (const sign of [-1, 1]) {
    const root = under(step(step(place.entry, place.way, -1), across, sign * 1.2), place.top);
    const out = under(step(step(place.entry, place.way, -6), across, sign * 5), place.top);
    const inner = under(step(step(place.entry, place.way, -3), across, sign * 1.4), place.top);
    fill(painter, [root, out, inner], IRON, alpha);
    stroke(
      painter,
      [step(root, place.way, -0.4), step(out, place.way, 0.5)],
      1.1,
      STEEL_EDGE,
      0.95 * alpha,
    );
    painter.fillStyle(STEEL_EDGE, alpha);
    painter.fillCircle(out.x, out.y, 1);
  }
}

/** The leaf-fall: three leaves scattering off the entry, up and away from the flight. */
function leafFall(painter: SignaturePainter, place: Landing, k: number, alpha: number): void {
  for (const falling of FALLING_LEAVES) {
    const way = offBack(place.way, falling.turn);
    const at = under(step(place.entry, way, falling.far * k), place.top);
    leaf(painter, at, turn(way, 0.9), falling.long, (1 - 0.3 * k) * alpha);
  }
}

/** The shatter: five glass shards bursting off the guard point, a pane at their core. */
function shatter(painter: SignaturePainter, place: Landing, k: number, alpha: number): void {
  const guard = step(place.entry, place.way, -SHATTER_BACK);
  painter.fillStyle(STEEL_EDGE, GLASS_ALPHA * alpha);
  painter.fillCircle(guard.x, guard.y, SHATTER_CORE);
  for (const shard of SHARDS) {
    const way = offBack(place.way, shard.turn);
    const across = turn(way, Math.PI / 2);
    const at = under(step(guard, way, shard.far * k), place.top);
    const tip = under(step(at, way, shard.long), place.top);
    const waist = step(at, way, shard.long * 0.35);
    const blade = [at, step(waist, across, -0.9), tip, step(waist, across, 0.9)];
    fill(painter, blade, STEEL_EDGE, (GLASS_ALPHA + 0.2) * alpha);
    painter.lineStyle(0.5, ENERGY, alpha);
    painter.strokePoints(blade, true);
  }
}

/** The focus: the worn bracket pair at the entry, twice the token's, closing (\`k\` 0 open, 1 closed). */
function focus(painter: SignaturePainter, place: Landing, k: number, alpha: number): void {
  brackets(
    painter,
    place.entry,
    place.way,
    { ahead: 3, behind: 5, apart: FOCUS_OPEN - FOCUS_CLOSE * k, lip: 2.4, width: 1 },
    alpha,
  );
}

/** A rider's lands on its one hit, each from the hit's own key: nothing of the arrow, the renderer's. */
function riderLand(rider: Rider): ImpactArt {
  const arrow = { ...PLAIN, id: rider.id };
  const placed = (frame: ImpactFrame, keyed: (hit: ImpactHit) => boolean): Landing | undefined => {
    const hit = frame.hits.find(keyed);
    return hit === undefined ? undefined : landing(frame, hit, arrow, CHEST_AT);
  };
  return {
    // Under reduced motion one frame, held as long as `capped` holds a still (ADR-0070).
    life: () => HOOKS_SECONDS,
    paintGround() {
      // Every land stands out of the body, over it.
    },
    paintAir(painter, frame) {
      if (rider.hooks) {
        const place = placed(frame, bled);
        if (place !== undefined) {
          hooks(painter, place, fadeOver(frame, HOOKS_SECONDS));
        }
      }
      if (rider.leafFall) {
        const place = placed(frame, harmed);
        if (place !== undefined) {
          const k = progressOf(frame, SCATTER_SECONDS);
          leafFall(painter, place, k, fadeOver(frame, SCATTER_SECONDS));
        }
      }
      if (rider.shatter) {
        const place = placed(frame, bled);
        if (place !== undefined) {
          const k = progressOf(frame, SCATTER_SECONDS);
          shatter(painter, place, k, fadeOver(frame, SCATTER_SECONDS));
        }
      }
      if (rider.focus) {
        const place = placed(frame, harmed);
        if (place !== undefined) {
          // Closed over 300 ms, then gone over 100 more.
          const k = progressOf(frame, FOCUS_CLOSES);
          focus(painter, place, k, fadeOver(frame, FOCUS_CLOSES + 0.1));
        }
      }
    },
    bounds: strikeBounds,
  };
}

/** The wager lost: board D's return reversed, the star fading at the grip and two motes leaving up off it. */
function wagerLost(painter: SignaturePainter, frame: ImpactFrame, hand: Point): void {
  const k = progressOf(frame, HANDOVER_SECONDS);
  const alpha = fadeOver(frame, HANDOVER_SECONDS);
  const starAlpha = frame.reducedMotion ? 0.95 : 0.95 * (1 - k);
  star(painter, hand, LOST_STAR, ENERGY, starAlpha * alpha);
  for (const mote of LOST_MOTES) {
    const at = step(hand, mote.way, mote.near + (mote.far - mote.near) * k);
    painter.fillStyle(ENERGY, (mote.alpha - mote.fades * k) * alpha);
    painter.fillCircle(at.x, at.y, mote.radius);
  }
}

/**
 * Marksman's Wager's land, at the Ranger only: its own message hits nobody.
 * Won (\`energy\`): board D's return at the grip, its motes drawn in along
 * the line out of the bow hand, feet to hand. Lost (\`casterLost\`): the
 * return reversed. Skipped, not moved, once the Ranger has gone.
 */
const WAGER_LAND: ImpactArt = {
  life: () => HANDOVER_SECONDS,
  paintGround() {
    // All at the bow hand.
  },
  paintAir(painter, frame) {
    const hand = frame.caster;
    const feet = frame.casterFeet;
    if (frame.hits.length > 0 || hand === undefined || feet === undefined) {
      return;
    }
    if (frame.energy) {
      const out = Math.hypot(hand.x - feet.x, hand.y - feet.y);
      const way =
        out > 0 ? { x: (hand.x - feet.x) / out, y: (hand.y - feet.y) / out } : { x: 0, y: -1 };
      returned(painter, frame, hand, way);
    } else if (frame.casterLost) {
      wagerLost(painter, frame, hand);
    }
  },
  bounds: strikeBounds,
  casterBounds: returnBounds,
  energyOnly: true,
  casterLostOnly: true,
};

/** A rider preparation: the take and the token, and its land. */
export function riderSignature(preparation: Preparation, impact: ImpactArt): SkillSignature {
  return capped({
    cast: readiedSpark({ token: preparation.token, elite: preparation.elite }),
    onBody: worn(preparation),
    impact,
  });
}

const NO_LANDS = { hooks: false, leafFall: false, shatter: false, focus: false } as const;

// --- The five ---------------------------------------------------------------------

/** Glass Arrows: gold; the glass, banded; the shatter on a blocker. */
export const GLASS_ARROWS = riderSignature(
  { token: fletchToken(glassHead, { elite: true }), elite: true },
  riderLand({ ...NO_LANDS, id: "ranger.glass-arrows", shatter: true }),
);
/** Marksman's Wager: gold; the plain fletch with a blue mote at the nock, banded; won or lost at the grip. */
export const MARKSMANS_WAGER = riderSignature(
  { token: fletchToken(plainHead, { elite: true, mote: true }), elite: true },
  WAGER_LAND,
);
/** Expert Focus: the bracket; the focus beside an attack skill's strike. */
export const EXPERT_FOCUS = riderSignature(
  { token: fletchToken(bracketHead), elite: false },
  riderLand({ ...NO_LANDS, id: "ranger.expert-focus", focus: true }),
);
/** Barbed Arrows: the barb; the hooks on every bow hit that bleeds. */
export const BARBED_ARROWS = riderSignature(
  { token: fletchToken(barbHead), elite: false },
  riderLand({ ...NO_LANDS, id: "ranger.barbed-arrows", hooks: true }),
);
/** Melandru's Arrows: gold; the barbed head on leaves, banded; the hooks, and the leaf-fall on an enchanted foe. */
export const MELANDRUS_ARROWS = riderSignature(
  { token: fletchToken(barbHead, { elite: true, leaves: true }), elite: true },
  riderLand({ ...NO_LANDS, id: "ranger.melandrus-arrows", hooks: true, leafFall: true }),
);

export const STEEL_PREPARATIONS_SIGNATURES: SignatureTable = {
  // The preparations, the take and the worn (#5516).
  "ranger.seeking-arrows": SEEKING_ARROWS,
  "ranger.read-the-wind": READ_THE_WIND,
  "ranger.rapid-fire": RAPID_FIRE,
  "ranger.trappers-focus": TRAPPERS_FOCUS,
  // The preparations, the riders (#5517).
  "ranger.glass-arrows": GLASS_ARROWS,
  "ranger.marksmans-wager": MARKSMANS_WAGER,
  "ranger.expert-focus": EXPERT_FOCUS,
  "ranger.barbed-arrows": BARBED_ARROWS,
  "ranger.melandrus-arrows": MELANDRUS_ARROWS,
};
