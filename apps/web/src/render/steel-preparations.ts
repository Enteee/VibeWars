import { capped, clamp01 } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import type {
  CastArt,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import { FLETCH } from "./steel-arrows.js";
import { spentOf } from "./steel-stances.js";
import {
  ELITE_GOLD,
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

/** One fletch: a prepared arrow `long` px centred on `at` along `way`, `head` on it, banded gold for an elite. */
function paintFletch(
  painter: SignaturePainter,
  at: Point,
  head: Head,
  options: { elite: boolean; way: Point; long: number; k: number; alpha: number },
): void {
  const { way, k, alpha } = options;
  const across = turn(way, Math.PI / 2);
  const nock = step(at, way, (-options.long / 2) * k);
  const tip = step(at, way, (options.long / 2) * k);
  shaft(painter, nock, step(tip, way, -HEAD_TAKES * k), k, alpha);
  vanes(painter, nock, way, across, k, alpha);
  if (options.elite) {
    band(painter, step(at, way, -0.5 * k), way, across, { along: 0.8 * k, across: 1.8 * k }, alpha);
  }
  head(painter, tip, way, across, k, alpha);
}

/** The fletch token: one 9 px prepared arrow with `head`, screen-fixed head-up. */
export function fletchToken(head: Head, elite = false): Token {
  return (painter, at, k, alpha) => {
    paintFletch(painter, at, head, { elite, way: TOKEN_WAY, long: FLETCH_LONG, k, alpha });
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
interface Preparation {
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
