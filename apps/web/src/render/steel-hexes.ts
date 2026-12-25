/**
 * The Assassin's Deadly Arts board G, the hexes (epic #5273), as the
 * asset-designer's study draws them (docs/art/5273-steel-hexes-study.md,
 * #5965): the scar and its eleven tips (G1, #5991), and the three that fire
 * (G2, #5992).
 *
 * One shape across the board, the scar: Seeping Wound's charcoal cut along
 * the foe's rim, a thin iron line on it and a rim of the motion grey round
 * it, so a dark floor cannot hide it. Which hex it is, its tip says, in
 * shape and not in tone; the elites wear the gold hairline.
 *
 * Seeping Wound keeps its place at the lower right. The scars run left from
 * it along the bottom, four at most, and a fifth hex is worn and not drawn.
 * They are screen-fixed: they never turn with the body.
 *
 * All of it is on the `onBody`, the landing too: a strike's frame does not
 * say what else its body wears, so an impact could not tell the scar's place.
 * The cast's message, and Shameful Fear's pulse, keep the renderer's own marks.
 *
 * Augury of Death and Scorpion Wire fired are their scars' own end beats, so
 * they lie in the scar's slot; Assassin's Promise paid is hers, at her left
 * shoulder: its bearer is dead and plays no end.
 */

import type { Box } from "./graphics-cull.js";
import { boundsAround, clamp01, none } from "./signature-kit.js";
import type {
  ImpactArt,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { SHADOW } from "./steel-daggers.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { MOTION } from "./steel-swords.js";
import {
  ELITE_GOLD,
  ENERGY,
  IRON_DARK,
  SPARK,
  STEEL,
  STEEL_EDGE,
  step,
  stroke,
  turn,
} from "./steel-vocab.js";
import { HONE_OUT } from "./steel-wards.js";

// --- The scar's place -------------------------------------------------------------------

/** The eleven, in catalog order: a body's scars sit in this order. */
export const DEADLY_HEXES: readonly string[] = [
  "shroud-of-silence",
  "expose-defenses",
  "enduring-toxin",
  "mark-of-death",
  "siphon-speed",
  "assassins-promise",
  "shameful-fear",
  "mark-of-insecurity",
  "augury-of-death",
  "siphon-strength",
  "scorpion-wire",
];
/** The elites among them. */
export const ELITE_HEXES: ReadonlySet<string> = new Set([
  "shroud-of-silence",
  "assassins-promise",
  "mark-of-insecurity",
  "siphon-strength",
]);

/** How many scars one body shows. */
export const SCARS_MOST = 4;
/** The first scar's angle, rad: straight under the body; and each further one's step round to the left. */
const SCAR_AT = Math.PI / 2;
const SCAR_STEP = 0.45;
/** The cut, u: its length, round ends and all, its width, Siphon Speed's thin one, and how far out it lies. */
export const SCAR_LONG = 6;
const CUT_WIDE = 2.9;
const THIN_WIDE = CUT_WIDE * 0.6;
const CUT_OUT = 0.3;
/** The motion grey round every charcoal piece, u, and its alpha. */
export const SCAR_RIM = 0.5;
const RIM_ALPHA = 0.9;
/** The iron line down the cut, u, and its alpha. */
const IRON_WIDE = 0.6;
const IRON_ALPHA = 0.9;
/** The elite's hairline, u: how far out it lies, past the rim, and its width. */
const HAIR_OUT = 2.2;
const HAIR_WIDE = 0.35;
/** How far past the body's rim a tip may reach, u: Enduring Toxin's last bead, stretched. */
export const SCAR_REACH = 16;
/** The landing, s; the share of its length the cut starts at; and when its tip starts to show, 0..1. */
export const SCAR_SECONDS = 0.3;
const SCAR_FROM = 0.1;
const TIP_FROM = 0.8;

/** The hexes in `worn` a body shows, in slot order: each scar finds its own place the same way. */
export function scarsOf(worn: readonly string[]): string[] {
  return DEADLY_HEXES.filter((id) => worn.includes(id)).slice(0, SCARS_MOST);
}

/** Where a mark lies: its middle, the way along it, for a scar toward the slot before, and the way out from the body. */
interface ScarPlace {
  readonly middle: Point;
  readonly way: Point;
  readonly out: Point;
}

/** The place at `angle` round a body `radius` round, its feet at `at`. */
function placeAt(at: Point, radius: number, angle: number): ScarPlace {
  const out = turn({ x: 1, y: 0 }, angle);
  return { middle: step(at, out, radius + HONE_OUT), way: turn(out, -Math.PI / 2), out };
}

/** The place of `slot`, 1 to 4, on a body `radius` round, its feet at `at`. */
export function scarPlace(at: Point, radius: number, slot: number): ScarPlace {
  return placeAt(at, radius, SCAR_AT + (slot - 1) * SCAR_STEP);
}

// --- The ink ----------------------------------------------------------------------------

/** A straight piece, round at both ends unless `flat`; one from a point to itself is a bead. */
interface Piece {
  readonly from: Point;
  readonly to: Point;
  readonly wide: number;
  readonly flat?: true;
}

/** A piece in a colour of its own, over all the charcoal. */
interface Lit extends Piece {
  readonly colour: number;
  readonly alpha: number;
}

/** What a scar is drawn in: every rim, then every charcoal, then the lit parts, so no rim crosses a joint. */
interface Ink {
  readonly charcoal: readonly Piece[];
  readonly lit: readonly Lit[];
}

/** How many points each round end has. */
const CAP_POINTS = 7;

/** The outline of `from`-`to`, `wide` across, a half circle past each end. */
function pill({ from, to, wide }: Piece): Point[] {
  const heading = Math.atan2(to.y - from.y, to.x - from.x);
  const cap = (at: Point, middle: number): Point[] =>
    Array.from({ length: CAP_POINTS }, (_, index) =>
      step(at, turn({ x: 1, y: 0 }, middle + (index / (CAP_POINTS - 1) - 0.5) * Math.PI), wide / 2),
    );
  return [...cap(to, heading), ...cap(from, heading + Math.PI)];
}

function paintPiece(
  painter: SignaturePainter,
  piece: Piece,
  colour: number,
  alpha: number,
  wider = 0,
): void {
  const wide = piece.wide + wider;
  if (piece.flat) {
    stroke(painter, [piece.from, piece.to], wide, colour, alpha);
  } else {
    painter.fillStyle(colour, alpha);
    painter.fillPoints(pill({ ...piece, wide }), true);
  }
}

// --- The tips ---------------------------------------------------------------------------

/** A scar as its tip sees it: its place, its two ends down the cut's middle, and half its length, u. */
interface Scar extends ScarPlace {
  readonly lead: Point;
  readonly tail: Point;
  readonly half: number;
  readonly moving: boolean;
}

const NO_INK: Ink = { charcoal: [], lit: [] };

/** A bar straight across the cut at `at`, from `outer` u outside it to `inner` u inside. */
const across = (at: Point, out: Point, outer: number, inner: number, wide: number): Piece => ({
  from: step(at, out, outer),
  to: step(at, out, -inner),
  wide,
});

/** Enduring Toxin's beads, dripping outward off the tail end: one more, and farther apart, on a walking foe. */
function dripTail({ tail, way, out, moving }: Scar): Ink {
  const apart = moving ? 2.6 : 1.5;
  const back = moving ? 0.45 : 0.3;
  const charcoal = Array.from({ length: moving ? 4 : 3 }, (_, index): Piece => {
    const at = step(step(tail, out, 1.2 + apart * index), way, -back * index);
    return { from: at, to: at, wide: 2 * (1.05 - 0.2 * index) };
  });
  return { charcoal, lit: [] };
}

/** Shameful Fear's two ticks, leaving the tail end outward: lit on a walking foe. */
function fearTicks({ tail, way, out, moving }: Scar): Ink {
  const ticks = [
    { back: 0.3, splay: 0.15 },
    { back: 1, splay: 0.55 },
  ].map(({ back, splay }): Piece => {
    const from = step(step(tail, way, -back), out, 0.7);
    return { from, to: step(from, turn(out, splay), 1.7), wide: moving ? 1 : 1.2 };
  });
  return moving
    ? { charcoal: [], lit: ticks.map((tick) => ({ ...tick, colour: STEEL_EDGE, alpha: 1 })) }
    : { charcoal: ticks, lit: [] };
}

/** Scorpion Wire's line, u: off the cut's middle, outward and forward, the same way on every body. */
const WIRE_LONG = 5.2;
function wireLine({ middle, out }: ScarPlace): { root: Point; end: Point; line: Point } {
  const line = turn(out, -0.4);
  const root = step(middle, out, CUT_OUT);
  return { root, end: step(root, line, WIRE_LONG), line };
}

/** Scorpion Wire's: a thin line to a barb. */
function wire(scar: Scar): Ink {
  const { root, end, line } = wireLine(scar);
  return {
    charcoal: [
      { from: root, to: end, wide: 0.6 },
      { from: end, to: step(end, turn(line, 2.3), 1.6), wide: 0.9 },
    ],
    lit: [{ from: end, to: end, wide: 0.9, colour: IRON_DARK, alpha: 1 }],
  };
}

/** What each hex's scar carries; Expose Defenses and Mark of Insecurity tell themselves by their cut alone. */
const TIPS: Readonly<Record<string, (scar: Scar) => Ink>> = {
  // The seal: a bar across the leading end.
  "shroud-of-silence": ({ lead, way, out }) => ({
    charcoal: [across(step(lead, way, 0.4), out, 1.9, 1.5, 1.4)],
    lit: [],
  }),
  "enduring-toxin": dripTail,
  // The cross-cut through the middle.
  "mark-of-death": ({ middle, out }) => ({
    charcoal: [across(step(middle, out, CUT_OUT), out, 2.1, 1.6, 1.3)],
    lit: [],
  }),
  // The streak pulled off the tail, outward and back.
  "siphon-speed": ({ tail, way, out }) => {
    const from = step(tail, way, -0.2);
    const to = step(from, turn(out, 0.6), 4.2);
    return { charcoal: [], lit: [{ from, to, wide: 1.1, colour: MOTION, alpha: 0.85 }] };
  },
  // The hook: the leading end turned in on the body, the iron line with it.
  "assassins-promise": ({ lead, way, out }) => {
    const hook = across(step(lead, way, 0.2), out, 0, 2.6, CUT_WIDE * 0.8);
    return {
      charcoal: [hook],
      lit: [{ ...hook, wide: IRON_WIDE, colour: IRON_DARK, alpha: IRON_ALPHA }],
    };
  },
  "shameful-fear": fearTicks,
  // The point: steel at the leading end, aimed at the body.
  "augury-of-death": ({ lead, way, out }) => {
    const point = across(step(lead, way, 0.2), out, 0, 2.8, 1.2);
    return {
      charcoal: [],
      lit: [
        { ...point, colour: STEEL, alpha: 1 },
        { ...point, wide: 0.5, colour: STEEL_EDGE, alpha: 1 },
        { from: point.to, to: point.to, wide: 1, colour: STEEL_EDGE, alpha: 1 },
      ],
    };
  },
  // The edge turned: lit steel along the inner side.
  "siphon-strength": ({ middle, way, out, half }) => {
    const at = step(middle, out, -1);
    const reach = half - 0.4;
    const [from, to] = [step(at, way, -reach), step(at, way, reach)];
    return { charcoal: [], lit: [{ from, to, wide: 0.8, colour: STEEL_EDGE, alpha: 1 }] };
  },
  "scorpion-wire": wire,
};

// --- The cut ----------------------------------------------------------------------------

/** The cut's runs along the rim, u from its middle, `half` its length: one, or the pieces it is parted in. */
function runsOf(statusId: string, half: number): readonly (readonly [number, number])[] {
  switch (statusId) {
    case "expose-defenses":
      return [
        [-half, -0.9],
        [0.9, half],
      ];
    case "mark-of-insecurity":
      return [
        [-half, -0.6 * half],
        [-0.2 * half, 0.2 * half],
        [0.6 * half, half],
      ];
    default:
      return [[-half, half]];
  }
}

/** The cut in charcoal: round ends inside its length when whole, flat ones in pieces, or the gaps would close. */
function cutOf(statusId: string, { middle, way, out }: ScarPlace, half: number): Piece[] {
  const wide = statusId === "siphon-speed" ? THIN_WIDE : CUT_WIDE;
  const at = step(middle, out, CUT_OUT);
  const runs = runsOf(statusId, half);
  if (runs.length === 1) {
    const reach = Math.max(0, half - wide / 2);
    return [{ from: step(at, way, -reach), to: step(at, way, reach), wide }];
  }
  // A gap as wide as the cut is long so far leaves no piece to draw.
  return runs
    .filter(([from, to]) => to > from)
    .map(([from, to]) => ({ from: step(at, way, from), to: step(at, way, to), wide, flat: true }));
}

/** How far drawn out `frame`'s scar is, 0..1: whole on a renewal, and at once under reduced motion. */
function drawnOut({ clock, startedAt, renewedAt, reducedMotion }: OnBodyFrame): number {
  return startedAt === null || renewedAt !== null || reducedMotion
    ? 1
    : clamp01((clock - startedAt) / SCAR_SECONDS);
}

/** Where `frame`'s scar lies; `undefined` past the fourth, and for Siphon Speed's haste on her, which is G3's (#5993). */
function placeOf({ at, radius, statusId, worn }: OnBodyFrame): ScarPlace | undefined {
  const index = scarsOf(worn).indexOf(statusId);
  return index < 0 ? undefined : scarPlace(at, radius, index + 1);
}

/** `frame`'s scar at `alpha`, in its own slot. */
function paintScar(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const { statusId, moving } = frame;
  const place = placeOf(frame);
  if (place === undefined) {
    return;
  }
  const { middle, way, out } = place;
  const drawn = drawnOut(frame);
  const half = (SCAR_LONG / 2) * Math.max(SCAR_FROM, drawn);
  const cut = cutOf(statusId, place, half);

  const tipAlpha = clamp01((drawn - TIP_FROM) / (1 - TIP_FROM));
  const line = step(middle, out, CUT_OUT);
  const scar: Scar = {
    ...place,
    lead: step(line, way, half),
    tail: step(line, way, -half),
    half,
    moving: moving !== undefined,
  };
  const tip = tipAlpha > 0 ? (TIPS[statusId]?.(scar) ?? NO_INK) : NO_INK;

  const layers = [
    { charcoal: cut, alpha },
    { charcoal: tip.charcoal, alpha: alpha * tipAlpha },
  ];
  for (const layer of layers) {
    for (const piece of layer.charcoal) {
      paintPiece(painter, piece, MOTION, RIM_ALPHA * layer.alpha, 2 * SCAR_RIM);
    }
  }
  for (const layer of layers) {
    for (const piece of layer.charcoal) {
      paintPiece(painter, piece, SHADOW, layer.alpha);
    }
  }
  for (const { from, to } of cut) {
    stroke(painter, [from, to], IRON_WIDE, IRON_DARK, IRON_ALPHA * alpha);
  }
  const hair = half - CUT_WIDE / 2;
  if (ELITE_HEXES.has(statusId) && hair > 0) {
    const outside = step(middle, out, HAIR_OUT);
    const ends = [step(outside, way, -hair), step(outside, way, hair)];
    stroke(painter, ends, HAIR_WIDE, ELITE_GOLD, alpha);
  }
  for (const lit of tip.lit) {
    paintPiece(painter, lit, lit.colour, lit.alpha * alpha * tipAlpha);
  }
}

// --- What fires -------------------------------------------------------------------------
// Deadly Arts, the three that fire (G2, #5992).

/** How far in from the cut Augury of Death's steel drives, u, out of the point's own length. */
const STRIKE_LONG = 8;
const POINT_LONG = 2.8;
/** When the driven point crosses the rim, and when the taut wire snaps, 0..1 of the end. */
const CROSSES = 0.3;
const SNAPS = 1 / 3;
/** Half the gap the wire snaps open, u. */
const SNAP_GAP = 0.9;
/** The moment of the end that reduced motion holds: the point home, the wire snapped, the scar whole. */
const STILL_AT = 0.5;

/** A round spark, `radius` u. */
const spark = (at: Point, radius: number, alpha: number): Lit => ({
  from: at,
  to: at,
  wide: 2 * radius,
  colour: SPARK,
  alpha,
});

/** What a fired end draws over its scar `t` of the way through, the scar at `alpha`. */
type Fired = (place: ScarPlace, t: number, alpha: number) => readonly Lit[];

/** Augury of Death fired: the steel point driven in from the cut's leading end, a spark where it crosses the rim. */
// step: steel's step is H1's; adopt when it ships
const auguryStrike: Fired = ({ middle, way, out }, t, alpha) => {
  const lead = step(step(middle, way, SCAR_LONG / 2), out, CUT_OUT);
  const long = POINT_LONG + (STRIKE_LONG - POINT_LONG) * Math.min(1, 2 * t);
  const run = { from: lead, to: step(lead, out, -long) };
  const rim = step(lead, out, -(HONE_OUT + CUT_OUT));
  return [
    { ...run, wide: 1.4, colour: STEEL, alpha: 1 },
    { ...run, wide: 0.55, colour: STEEL_EDGE, alpha: 1 },
    ...(t >= CROSSES ? [spark(rim, 1.4, Math.min(1, alpha + 0.3))] : []),
  ];
};

/** Scorpion Wire fired: the wire taut and lit, then snapped at its middle, two lit ends and a spark. */
// step: steel's step is H1's; adopt when it ships
const wireSnap: Fired = (place, t, alpha) => {
  const { root, end, line } = wireLine(place);
  const lit = { wide: 0.7, colour: STEEL_EDGE };
  if (t < SNAPS) {
    return [{ ...lit, from: root, to: end, alpha: 1 }];
  }
  const middle = step(root, line, WIRE_LONG / 2);
  return [
    { ...lit, from: root, to: step(middle, line, -SNAP_GAP), alpha },
    { ...lit, from: step(middle, line, SNAP_GAP), to: end, alpha },
    spark(middle, 1.5, alpha),
  ];
};

/** The hexes whose end, spent by their own skill, is their payoff. */
const FIRED: Readonly<Record<string, Fired>> = {
  "assassin.augury-of-death": auguryStrike,
  "assassin.scorpion-wire": wireSnap,
};

/** A scar's end: the plain fade, or under it what its own skill fired. */
const SCAR_END: OnBodyEnd = {
  seconds: FADE_SECONDS,
  paint(painter, frame, t) {
    const { spentBy, statusId, reducedMotion } = frame;
    const fired = spentBy === `assassin.${statusId}` ? FIRED[spentBy] : undefined;
    const place = placeOf(frame);
    if (fired === undefined || place === undefined) {
      paintScar(painter, frame, 1 - t);
      return;
    }
    const at = reducedMotion ? STILL_AT : t;
    const alpha = clamp01(2 - 2 * at);
    paintScar(painter, frame, alpha);
    for (const lit of fired(place, at, alpha)) {
      paintPiece(painter, lit, lit.colour, lit.alpha);
    }
  },
};

/** Where what she takes lands, rad: her left shoulder, up and away from any scar she wears. */
const HASTE_AT = Math.PI + 0.6;

/** The place of what she takes, on her body `radius` round, her feet at `at`. */
export function hastePlace(at: Point, radius: number): ScarPlace {
  return placeAt(at, radius, HASTE_AT);
}

/** The paid hook, u: half its length, how far it turns in, and its width. */
const HOOK_HALF = 2.4;
const HOOK_IN = 2.6;
const HOOK_WIDE = 1.4;
/** How long it plays, s; when it starts to fade, 0..1; and how grown its flare is held under reduced motion. */
const PAID_SECONDS = 0.3;
const PAID_FADES = 0.4;
const PAID_STILL = 0.2;

/** Assassin's Promise paid (`energyOnly`): its hook comes to her in energy blue, flaring to a spark. */
export const PROMISE_PAID: ImpactArt = {
  // The cast's own message hits the foe: that landing is the scar's.
  takes: (strike) => strike.hits.length === 0 && strike.energy,
  life: () => PAID_SECONDS,
  paintGround: none,
  paintAir(painter, { at, radius, age, reducedMotion }) {
    const t = reducedMotion ? PAID_STILL : clamp01(age / PAID_SECONDS);
    const alpha = clamp01((1 - t) / (1 - PAID_FADES));
    const { middle, way, out } = hastePlace(at, radius);
    const line = step(middle, out, CUT_OUT);
    const lead = step(line, way, HOOK_HALF);
    for (const [from, to] of [
      [step(line, way, -HOOK_HALF), lead],
      [lead, step(lead, out, -HOOK_IN)],
    ] as const) {
      paintPiece(painter, { from, to, wide: HOOK_WIDE }, ENERGY, alpha);
    }
    const flare = spark(lead, 1.4 + 1.2 * t, 0.8 * alpha);
    paintPiece(painter, flare, flare.colour, flare.alpha);
  },
  bounds: boundsAround,
  energyOnly: true,
};

// --- The worn art -----------------------------------------------------------------------

/** Everything a scar may paint round a body. */
function scarBounds(x: number, y: number, _tall: number, radius: number): Box {
  const out = radius + SCAR_REACH;
  return { left: x - out, top: y - out, right: x + out, bottom: y + out };
}

/** Every hex's worn look: its own scar at its own place. */
export const SCAR: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    paintScar(painter, frame, 1);
  },
  bounds: scarBounds,
  end: SCAR_END,
};

export const STEEL_HEXES_SIGNATURES: SignatureTable = {
  // Deadly Arts, the hexes (G1, #5991).
  "assassin.shroud-of-silence": { onBody: SCAR },
  "assassin.expose-defenses": { onBody: SCAR },
  "assassin.enduring-toxin": { onBody: SCAR },
  "assassin.mark-of-death": { onBody: SCAR },
  "assassin.siphon-speed": { onBody: SCAR },
  "assassin.assassins-promise": { impact: PROMISE_PAID, onBody: SCAR },
  "assassin.shameful-fear": { onBody: SCAR },
  "assassin.mark-of-insecurity": { onBody: SCAR },
  "assassin.augury-of-death": { onBody: SCAR },
  "assassin.siphon-strength": { onBody: SCAR },
  "assassin.scorpion-wire": { onBody: SCAR },
};
