/**
 * The Assassin's Deadly Arts board G, the hexes (epic #5273), as the
 * asset-designer's study draws them (docs/art/5273-steel-hexes-study.md,
 * #5965): the scar and its eleven tips (G1, #5991), the three that fire
 * (G2, #5992), and the touch and her own (G3, #5993). Board H's three
 * stepping hexes wear the scar too (H1, #6008), with tips of their own from
 * docs/art/5273-steel-steps-study.md; their step is steel-steps.ts. So do
 * Shadow Arts' four (I2, #6024), whose tips are shadow-arts.ts, and Mark of
 * Instability (K3, #6045), whose entry is steel-tethers.ts, with its fault.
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
 * For the same reason a fired hex plays as the scar's end, told from a plain
 * one by `spentBy`: Augury of Death's point drives in and Scorpion Wire's wire
 * snaps, each in its own slot. Assassin's Promise pays the Assassin, so that
 * one is an impact, at her.
 *
 * Shroud of Silence is a touch, so it has a hand too: drawn back, then laid
 * flat over nothing. Siphon Speed's haste is worn by the Assassin, where the
 * Promise pays.
 */

import type { Box } from "./graphics-cull.js";
import {
  burdenWeight,
  hungCaltrop,
  mirrorCut,
  paintCaltropsDrop,
  shroudRing,
} from "./shadow-arts.js";
import { boundsAround, capped, clamp01, none, STILL_FLASH, TURN } from "./signature-kit.js";
import type {
  ImpactArt,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { PALM_CAST } from "./steel-crits.js";
import { SHADOW } from "./steel-daggers.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { STEEL_STEP } from "./steel-steps.js";
import { MOTION } from "./steel-swords.js";
import { palmLand } from "./steel-thrown.js";
import {
  ELITE_GOLD,
  ENERGY,
  IRON_DARK,
  SPARK,
  STEEL,
  STEEL_EDGE,
  star,
  step,
  stroke,
  turn,
} from "./steel-vocab.js";
import { HONE_OUT } from "./steel-wards.js";
import { paintBroken } from "./steel-ways.js";

// --- The scar's place -------------------------------------------------------------------

/** Board G's eleven, in catalog order. */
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
/** Board H's three that step the Assassin to the foe, in catalog order. */
export const STEP_HEXES: readonly string[] = ["shadow-prison", "shadow-fang", "dark-prison"];
/** Shadow Arts' four (I2, #6024), in catalog order. */
export const SHADOW_HEXES: readonly string[] = [
  "mirrored-stance",
  "hidden-caltrops",
  "shadow-shroud",
  "shadowy-burden",
];
/** No attribute's one (K3, #6045). */
export const FAULT_HEX = "mark-of-instability";
/** All nineteen: a body's scars sit in this order. */
export const SCAR_ORDER: readonly string[] = [
  ...DEADLY_HEXES,
  ...STEP_HEXES,
  ...SHADOW_HEXES,
  FAULT_HEX,
];
/** The elites among them. */
export const ELITE_HEXES: ReadonlySet<string> = new Set([
  "shroud-of-silence",
  "assassins-promise",
  "mark-of-insecurity",
  "siphon-strength",
  "shadow-prison",
  "hidden-caltrops",
  "shadow-shroud",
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
/** How far past the body's rim a tip may reach, u: Shadow Prison's second link. */
export const SCAR_REACH = 17;
/** The landing, s; the share of its length the cut starts at; and when its tip starts to show, 0..1. */
export const SCAR_SECONDS = 0.3;
const SCAR_FROM = 0.1;
const TIP_FROM = 0.8;
/** A stepping hex's landing, s: it waits for the step to land her, then springs open. */
export const STEP_WAIT = 0.12;
export const STEP_SPRING = 0.1;

/** The hexes in `worn` a body shows, in slot order: each scar finds its own place the same way. */
export function scarsOf(worn: readonly string[]): string[] {
  return SCAR_ORDER.filter((id) => worn.includes(id)).slice(0, SCARS_MOST);
}

/** Where a scar lies: its middle, the way along it, toward the slot before, and the way out from the body. */
export interface ScarPlace {
  readonly middle: Point;
  readonly way: Point;
  readonly out: Point;
}

/** The place at `angle` on a body `radius` round, its feet at `at`. */
function placeAt(at: Point, radius: number, angle: number): ScarPlace {
  const out = turn({ x: 1, y: 0 }, angle);
  return { middle: step(at, out, radius + HONE_OUT), way: turn(out, -Math.PI / 2), out };
}

/** The place of `slot`, 1 to 4, on a body `radius` round, its feet at `at`. */
export function scarPlace(at: Point, radius: number, slot: number): ScarPlace {
  return placeAt(at, radius, SCAR_AT + (slot - 1) * SCAR_STEP);
}

/** What a hex brings the Assassin: at her left shoulder, up-screen of what her own foes write on her. */
const HASTE_AT = Math.PI + 0.6;

/** The place of what she takes, on her body `radius` round, her feet at `at`. */
export function hastePlace(at: Point, radius: number): ScarPlace {
  return placeAt(at, radius, HASTE_AT);
}

// --- The ink ----------------------------------------------------------------------------

/** A straight piece, round at both ends unless `flat`; one from a point to itself is a bead. */
interface Piece {
  readonly from: Point;
  readonly to: Point;
  readonly wide: number;
  readonly flat?: true;
}

/** A closed outline: a line `wide` along it, or solid when `filled`. */
interface Outline {
  readonly points: readonly Point[];
  readonly wide: number;
  readonly filled?: true;
}

type Shape = Piece | Outline;

/** A shape in a colour of its own, over all the charcoal. */
type Lit = Shape & {
  readonly colour: number;
  readonly alpha: number;
};

/** What a scar is drawn in: every rim, then every charcoal, then the lit parts, so no rim crosses a joint. */
export interface Ink {
  readonly charcoal: readonly Shape[];
  readonly lit: readonly Lit[];
  /** Painted at `alpha` before the cut, for a tip that is no `Shape`: a caltrop, the fault. */
  readonly under?: (painter: SignaturePainter, alpha: number) => void;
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
  piece: Shape,
  colour: number,
  alpha: number,
  wider = 0,
): void {
  const wide = piece.wide + wider;
  if ("points" in piece) {
    if (piece.filled) {
      painter.fillStyle(colour, alpha);
      painter.fillPoints([...piece.points], true);
    }
    if (wide > 0) {
      painter.lineStyle(wide, colour, alpha);
      painter.strokePoints([...piece.points], true);
    }
  } else if (piece.flat) {
    stroke(painter, [piece.from, piece.to], wide, colour, alpha);
  } else {
    painter.fillStyle(colour, alpha);
    painter.fillPoints(pill({ ...piece, wide }), true);
  }
}

// --- The tips ---------------------------------------------------------------------------

/** A scar as its tip sees it: its place, its two ends down the cut's middle, half its length, u, and all its body wears. */
export interface Scar extends ScarPlace {
  readonly lead: Point;
  readonly tail: Point;
  readonly half: number;
  readonly moving: boolean;
  readonly worn: readonly string[];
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

/** How long Scorpion Wire's line is, u. */
const WIRE_LONG = 5.2;

/** Scorpion Wire's line: off the cut's middle, outward and forward, the same way on every body. */
function wireLine({ middle, out }: ScarPlace): { root: Point; line: Point; end: Point } {
  const line = turn(out, -0.4);
  const root = step(middle, out, CUT_OUT);
  return { root, line, end: step(root, line, WIRE_LONG) };
}

/** Scorpion Wire's: a thin line to a barb. */
function wire(scar: Scar): Ink {
  const { root, line, end } = wireLine(scar);
  return {
    charcoal: [
      { from: root, to: end, wide: 0.6 },
      { from: end, to: step(end, turn(line, 2.3), 1.6), wide: 0.9 },
    ],
    lit: [{ from: end, to: end, wide: 0.9, colour: IRON_DARK, alpha: 1 }],
  };
}

/** Augury of Death's point, u: how far past the leading end it stands, and how long it is. */
const POINT_ON = 0.2;
const POINT_LONG = 2.8;

/** A Prison's link, u: half as wide and as long down its line, its iron, and how far out the first hangs and the next. */
const LINK_X = 1.9;
const LINK_Y = 2.6;
const LINK_WIDE = 1.3;
const LINK_OUT = 3.6;
const LINK_STEP = 4.6;
const LINK_POINTS = 16;

/** The Prisons' links, `count` of them hung off the cut's middle, each with its hole open. */
const links =
  (count: number) =>
  ({ middle, way, out }: Scar): Ink => ({
    charcoal: Array.from({ length: count }, (_, index): Outline => {
      const at = step(middle, out, LINK_OUT + LINK_STEP * index);
      const points = Array.from({ length: LINK_POINTS }, (_point, turned) => {
        const angle = (TURN * turned) / LINK_POINTS;
        return step(step(at, way, Math.cos(angle) * LINK_X), out, Math.sin(angle) * LINK_Y);
      });
      return { points, wide: LINK_WIDE };
    }),
    lit: [],
  });

/** Shadow Fang's tooth, u: its length, and how far out its root stands. */
const TOOTH_LONG = 7;
const TOOTH_OUT = 0.8;

/** Shadow Fang's tooth: a curved charcoal wedge `long` from `root` along `way`, its last third steel. */
function tooth(root: Point, way: Point, long: number): Ink {
  const side = turn(way, Math.PI / 2);
  const at = (on: number, across: number): Point => step(step(root, way, on * long), side, across);
  const tip = at(1, 1.6);
  const wedge = [at(0, 2), at(0.45, 2.3), tip, at(0.5, -0.6), at(0, -2)];
  const steel = [at(0.6, 2.1), tip, at(0.62, 0)];
  return {
    charcoal: [{ points: wedge, wide: 0, filled: true }],
    lit: [{ points: steel, wide: 0, filled: true, colour: STEEL_EDGE, alpha: 1 }],
  };
}

/** Mark of Instability's tip, u: how far out it hangs, its radius, how far its halves have slipped, and the steel on its seam. */
const TIP_FAULT_OUT = 5;
const TIP_FAULT = { radius: 3, shove: 1.1, edge: 0.9 } as const;

/** Mark of Instability: the fault in small under the cut, broken along it. */
const hungFault = ({ middle, way, out }: Scar): Ink => ({
  ...NO_INK,
  under(painter, alpha) {
    paintBroken(painter, step(middle, out, TIP_FAULT_OUT), { ...TIP_FAULT, way }, alpha);
  },
});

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
    const point = across(step(lead, way, POINT_ON), out, 0, POINT_LONG, 1.2);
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
  "shadow-prison": links(2),
  // The tooth, pointing away: a blade not yet turned.
  "shadow-fang": ({ middle, out }) => tooth(step(middle, out, TOOTH_OUT), out, TOOTH_LONG),
  "dark-prison": links(1),
  // Shadow Arts' four (I2, #6024).
  "mirrored-stance": mirrorCut,
  "hidden-caltrops": hungCaltrop,
  "shadow-shroud": shroudRing,
  "shadowy-burden": burdenWeight,
  // No attribute, Mark of Instability (K3, #6045).
  [FAULT_HEX]: hungFault,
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

/** How far drawn out `frame`'s scar or haste is, 0..1: whole on a renewal, and at once under reduced motion. */
function drawnOut(frame: OnBodyFrame): number {
  const { clock, startedAt, renewedAt, reducedMotion, statusId } = frame;
  if (startedAt === null || renewedAt !== null || reducedMotion) {
    return 1;
  }
  const age = clock - startedAt;
  return STEP_HEXES.includes(statusId)
    ? clamp01((age - STEP_WAIT) / STEP_SPRING)
    : clamp01(age / SCAR_SECONDS);
}

/** Where `frame`'s scar lies; `undefined` past the fourth. */
function placeOf({ at, radius, statusId, worn }: OnBodyFrame): ScarPlace | undefined {
  const index = scarsOf(worn).indexOf(statusId);
  return index < 0 ? undefined : scarPlace(at, radius, index + 1);
}

/** Charcoal shapes at one alpha. */
interface Layer {
  readonly charcoal: readonly Shape[];
  readonly alpha: number;
}

/** Every layer's rims, then every layer's charcoal. */
function paintCharcoal(painter: SignaturePainter, layers: readonly Layer[]): void {
  for (const { charcoal, alpha } of layers) {
    for (const piece of charcoal) {
      paintPiece(painter, piece, MOTION, RIM_ALPHA * alpha, 2 * SCAR_RIM);
    }
  }
  for (const { charcoal, alpha } of layers) {
    for (const piece of charcoal) {
      paintPiece(painter, piece, SHADOW, alpha);
    }
  }
}

/** `frame`'s scar at `alpha`, in its own slot; without its tip when `bare`. */
function paintScar(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  alpha: number,
  bare = false,
): void {
  const { statusId, moving, worn } = frame;
  const place = placeOf(frame);
  const drawn = drawnOut(frame);
  // A stepping hex waits for her to land.
  if (place === undefined || (drawn === 0 && STEP_HEXES.includes(statusId))) {
    return;
  }
  const { middle, way, out } = place;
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
    worn,
  };
  const tip = tipAlpha > 0 && !bare ? (TIPS[statusId]?.(scar) ?? NO_INK) : NO_INK;

  const layers = [
    { charcoal: cut, alpha },
    { charcoal: tip.charcoal, alpha: alpha * tipAlpha },
  ];
  tip.under?.(painter, alpha * tipAlpha);
  paintCharcoal(painter, layers);
  for (const { from, to } of cut) {
    stroke(painter, [from, to], IRON_WIDE, IRON_DARK, IRON_ALPHA * alpha);
  }
  for (const lit of tip.lit) {
    paintPiece(painter, lit, lit.colour, lit.alpha * alpha * tipAlpha);
  }
  // Last: Shadow Shroud's ring reaches in as far as its hairline.
  const hair = half - CUT_WIDE / 2;
  if (ELITE_HEXES.has(statusId) && hair > 0) {
    const outside = step(middle, out, HAIR_OUT);
    const ends = [step(outside, way, -hair), step(outside, way, hair)];
    stroke(painter, ends, HAIR_WIDE, ELITE_GOLD, alpha);
  }
}

// --- Deadly Arts, the three that fire (G2, #5992) ---------------------------------------

/** The share of its end, 0..1, a fired scar holds whole before it fades under its beat. */
const HOLD = 0.5;
/** Augury of Death's strike: how far in it drives, u; the end's share it takes; and when its spark shows. */
const STRIKE_LONG = 8;
const STRIKE_BY = 0.5;
const STRIKE_SPARK = 0.3;
/** Scorpion Wire's snap: the end's share it is taut, 100 ms; and half the gap it leaves, u. */
const TAUT = 1 / 3;
const SNAP_GAP = 0.9;
/** The Promise paid, u: half its cut, its hook and its width; and the share of its life it holds. */
const PAID_HALF = 2.4;
const PAID_HOOK = 2.6;
const PAID_WIDE = 1.4;
const PAID_HOLD = 0.4;

/** What is left at `t`, 0..1, of a beat held whole until `hold`. */
const heldThenGone = (t: number, hold: number): number => clamp01((1 - t) / (1 - hold));

function paintDot(painter: SignaturePainter, at: Point, radius: number, alpha: number): void {
  painter.fillStyle(SPARK, alpha);
  painter.fillCircle(at.x, at.y, radius);
}

/** A fired hex's beat at `place`, `t` of the way through its end; one still under reduced motion. */
type FiredBeat = (
  painter: SignaturePainter,
  frame: OnBodyFrame,
  place: ScarPlace,
  t: number,
) => void;

/** Augury of Death fired: its point driven in through the rim, a spark at the crossing. */
const auguryStrike: FiredBeat = (painter, frame, { middle, way, out }, t) => {
  const still = frame.reducedMotion;
  const gone = still ? 1 : heldThenGone(t, HOLD);
  paintScar(painter, frame, gone);
  const root = step(step(middle, out, CUT_OUT), way, SCAR_LONG / 2 + POINT_ON);
  const driven = still ? 1 : clamp01(t / STRIKE_BY);
  const tip = step(root, out, -(POINT_LONG + (STRIKE_LONG - POINT_LONG) * driven));
  // The steel outlasts its scar.
  const lit = Math.min(1, 2 * gone);
  stroke(painter, [root, tip], 1.4, STEEL, lit);
  stroke(painter, [root, tip], 0.55, STEEL_EDGE, lit);
  if (still || t >= STRIKE_SPARK) {
    paintDot(painter, step(root, out, -(HONE_OUT + CUT_OUT)), 1.4, lit);
  }
};

/** Scorpion Wire fired: its wire taut and lit, then snapped at its middle, two lit ends. */
const wireSnap: FiredBeat = (painter, frame, place, t) => {
  const still = frame.reducedMotion;
  const gone = still ? 1 : heldThenGone(t, HOLD);
  const { root, line, end } = wireLine(place);
  if (!still && t < TAUT) {
    paintScar(painter, frame, gone);
    stroke(painter, [root, end], 0.7, STEEL_EDGE, 1);
    return;
  }
  // Bare, or the dark wire would still bridge the gap.
  paintScar(painter, frame, gone, true);
  const snap = step(root, line, WIRE_LONG / 2);
  stroke(painter, [root, step(snap, line, -SNAP_GAP)], 0.7, STEEL_EDGE, gone);
  stroke(painter, [step(snap, line, SNAP_GAP), end], 0.7, STEEL_EDGE, gone);
  paintDot(painter, snap, 1.5, gone);
};

/** Shadow Fang's bite: the end's share its tooth takes to turn, and to be driven in by; when its spark shows. */
const TURNED_BY = 0.2;
const DRIVEN_BY = 0.4;
const BITE_SPARK = 0.28;
/** The turned tooth, u: how far out its root stands, how far in it ends, and how long it ends. */
const TURNED_OUT = TOOTH_OUT + TOOTH_LONG;
const DRIVEN_OUT = -2;
const DRIVEN_LONG = 10;

/** Shadow Fang's end: its tooth turned on the body and driven in through the rim, a spark at the crossing. */
const fangBite: FiredBeat = (painter, frame, { middle, out }, t) => {
  const still = frame.reducedMotion;
  const gone = still ? 1 : heldThenGone(t, HOLD);
  paintScar(painter, frame, gone, true);
  const turned = still ? 1 : clamp01(t / TURNED_BY);
  const driven = still ? 1 : clamp01((t - TURNED_BY) / (DRIVEN_BY - TURNED_BY));
  const long = TOOTH_LONG + (DRIVEN_LONG - TOOTH_LONG) * driven;
  // It turns about its own middle, so its root ends where its tip was.
  const way = turn(out, Math.PI * turned);
  const root =
    driven > 0
      ? step(middle, out, TURNED_OUT + (DRIVEN_OUT - TURNED_OUT) * driven)
      : step(step(middle, out, (TOOTH_OUT + TURNED_OUT) / 2), way, -TOOTH_LONG / 2);
  const { charcoal, lit } = tooth(root, way, long);
  paintCharcoal(painter, [{ charcoal, alpha: gone }]);
  for (const piece of lit) {
    paintPiece(painter, piece, piece.colour, piece.alpha * gone);
  }
  if (still || t >= BITE_SPARK) {
    star(painter, step(middle, out, -HONE_OUT), 3, SPARK, gone);
  }
};

/** Hidden Caltrops' end: its caltrop lets go of the cut, and three lie at the foe's feet. */
const caltropsDrop: FiredBeat = (painter, frame, place, t) => {
  const still = frame.reducedMotion;
  paintScar(painter, frame, still ? 1 : 1 - t, true);
  paintCaltropsDrop(painter, frame, place, t);
};

/** The beats of the hexes that fire on the foe, by the skill their `status-expired` came with. */
const FIRED: Readonly<Record<string, FiredBeat>> = {
  "assassin.augury-of-death": auguryStrike,
  "assassin.scorpion-wire": wireSnap,
  // The fault opening under the foe is the beat (K3, #6045): the scar is gone at once.
  "assassin.mark-of-instability": none,
};

/**
 * `frame`'s beat when its own hex fired; `undefined` for one run out, stripped
 * or ended by another skill. Shadow Fang bites at any end, and Hidden Caltrops
 * drops at any, as their skills do.
 */
function firedBeat({ statusId, spentBy }: OnBodyFrame): FiredBeat | undefined {
  if (statusId === "shadow-fang") {
    return fangBite;
  }
  if (statusId === "hidden-caltrops") {
    return caltropsDrop;
  }
  return spentBy === `assassin.${statusId}` ? FIRED[spentBy] : undefined;
}

/**
 * Assassin's Promise paid: its message on the bearer's death gives her the
 * Energy and hits nobody. The hook in energy blue at her left shoulder, its
 * leading end flaring to a spark. The cast's own message, which marks the
 * foe, is declined and keeps the generic marks.
 */
export const PROMISE_PAID: ImpactArt = {
  takes: ({ energy, hits }) => energy && hits.length === 0,
  energyOnly: true,
  life: () => FADE_SECONDS,
  paintGround: none,
  paintAir(painter, { at, radius, age, reducedMotion }) {
    if (reducedMotion && age >= STILL_FLASH) {
      return;
    }
    const t = reducedMotion ? 0 : clamp01(age / FADE_SECONDS);
    const alpha = heldThenGone(t, PAID_HOLD);
    const { middle, way, out } = hastePlace(at, radius);
    const line = step(middle, out, CUT_OUT);
    const lead = step(line, way, PAID_HALF);
    const hook = [step(line, way, -PAID_HALF), lead, step(lead, out, -PAID_HOOK)];
    stroke(painter, hook, PAID_WIDE, ENERGY, alpha);
    paintDot(painter, lead, 1.4 + 1.2 * t, 0.8 * alpha);
  },
  bounds: boundsAround,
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
  end: {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      const place = placeOf(frame);
      const beat = firedBeat(frame);
      if (place !== undefined && beat !== undefined) {
        beat(painter, frame, place, t);
      } else {
        paintScar(painter, frame, 1 - t);
      }
    },
  },
};

// --- Deadly Arts, the touch and her own (G3, #5993) -------------------------------------

/** Shroud of Silence's landing: the flat palm alone. The scar comes out from under it by itself. */
export const SHROUD_PALM: ImpactArt = palmLand("none");

/** Siphon Speed's haste, u: its length and width, the shadow down it and its steel head's radius. */
export const HASTE_LONG = 7;
const HASTE_WIDE = 1.2;
const HASTE_SHADE = 0.5;
const HASTE_HEAD = 0.9;
/** How far toward its head the shadow runs, of half its length; and the two alphas. */
const SHADE_TO = 0.4;
const HASTE_ALPHA = 0.9;
const SHADE_ALPHA = 0.6;

/** Her haste at `alpha`: a grey streak with a steel head, the speed she drew off the foe. */
function paintHaste(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const { middle, way, out } = hastePlace(frame.at, frame.radius);
  const half = (HASTE_LONG / 2) * Math.max(SCAR_FROM, drawnOut(frame));
  const line = step(middle, out, CUT_OUT);
  const tail = step(line, way, -half);
  const head = step(line, way, half);
  paintPiece(painter, { from: tail, to: head, wide: HASTE_WIDE }, MOTION, HASTE_ALPHA * alpha);
  const shade = { from: tail, to: step(line, way, half * SHADE_TO), wide: HASTE_SHADE };
  paintPiece(painter, shade, SHADOW, SHADE_ALPHA * alpha);
  painter.fillStyle(STEEL, alpha);
  painter.fillCircle(head.x, head.y, HASTE_HEAD);
}

/** Siphon Speed's haste on the Assassin, where the Promise pays: clear of the scars she may wear herself. */
export const HASTE: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    paintHaste(painter, frame, 1);
  },
  bounds: scarBounds,
  end: {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      paintHaste(painter, frame, 1 - t);
    },
  },
};

export const STEEL_HEXES_SIGNATURES: SignatureTable = {
  // Deadly Arts, the hexes (G1, #5991).
  // Its hand, drawn back and laid, is G3's (#5993).
  "assassin.shroud-of-silence": capped({ cast: PALM_CAST, impact: SHROUD_PALM, onBody: SCAR }),
  "assassin.expose-defenses": { onBody: SCAR },
  "assassin.enduring-toxin": { onBody: SCAR },
  "assassin.mark-of-death": { onBody: SCAR },
  // Her haste is G3's (#5993).
  "assassin.siphon-speed": { onBody: SCAR, onBodyCaster: HASTE },
  // Its `impact` is the pay (G2, #5992).
  "assassin.assassins-promise": { onBody: SCAR, impact: PROMISE_PAID },
  "assassin.shameful-fear": { onBody: SCAR },
  "assassin.mark-of-insecurity": { onBody: SCAR },
  // The step as it fires, here and for Scorpion Wire, is H1's (#6008).
  "assassin.augury-of-death": { onBody: SCAR, impact: STEEL_STEP },
  "assassin.siphon-strength": { onBody: SCAR },
  "assassin.scorpion-wire": { onBody: SCAR, impact: STEEL_STEP },
  // The three that step (H1, #6008).
  "assassin.shadow-prison": { impact: STEEL_STEP, onBody: SCAR },
  "assassin.shadow-fang": { impact: STEEL_STEP, onBody: SCAR },
  "assassin.dark-prison": { impact: STEEL_STEP, onBody: SCAR },
  // Shadow Arts, the hexes (I2, #6024).
  "assassin.mirrored-stance": { onBody: SCAR },
  "assassin.hidden-caltrops": { onBody: SCAR },
  "assassin.shadow-shroud": { onBody: SCAR },
  "assassin.shadowy-burden": { onBody: SCAR },
};
