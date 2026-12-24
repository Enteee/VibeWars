/**
 * Board O (#5668, #5669), the Ranger's Beast Mastery shouts and stances, after the asset-designer's
 * study (`docs/art/5273-steel-bonds-study.md`): the Ranger calls and the beast
 * answers.
 *
 * - **The call** (impact, on the ground with the ring): board C2's bark in
 *   board M's tawny, riding the renderer's shout ring toward the hit the
 *   shout named (`targeted`); Strike as One's carries the gold hairline.
 * - **The collar** (onBody, on the pet): a tawny band at the drawn beast's
 *   neck, drawn once per body by the first call id in `worn`, hanging one
 *   pendant per call worn, each at its call's own slot from the throat aft:
 *   the spur, the plate, the fang, the drop, the link.
 * - **The feed** (Predatory Bond's heal, impact): the drop rising at the
 *   Ranger, keyed on `healed`, never its amount.
 * - **The fang** (onBody, on the Ranger): Strike as One waiting, a hooked
 *   tooth on the rim's front with a gold leading edge; its payoff is board
 *   N's hobble. The pet's half, `strike-as-one-pet`, draws nothing.
 * - **The prints** (onBody, on the Ranger and the pet): Run as One's paw
 *   prints at the back of the renderer's stance band, two and lit while the
 *   body moves, one flat while it stands, each body from its own `moving`.
 * - **The rakes** (onBody, on the Ranger): the fury stances' claw rakes on
 *   the band's front, three parallel for Heket's Rampage, two crossed for
 *   Tiger's Fury and Bestial Fury. While `strike-as-one` is worn the three
 *   open round the fang and the X slides beside it.
 *
 * The fang, the prints and the rakes keep off the figure and the bar lines:
 * where their place on the band would lie over either, they slide round the
 * band toward the bottom until they clear (`wornPlace`).
 *
 * Nothing is drawn between the two bodies, and no amount is ever read.
 */
import { VIEW_SQUASH } from "./camera.js";
import type { Box } from "./graphics-cull.js";
import { capped, clamp01 } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { SHOUT_RING_SECONDS } from "./shout-marks.js";
import { quadrupedNeck } from "./stack-beasts.js";
import {
  STILL_SECONDS,
  TAWNY,
  TAWNY_DARK,
  TAWNY_LIT,
  pounceBounds,
  progressOf,
} from "./steel-pounces.js";
import {
  BARK_REACH,
  STILL_BARK_SECONDS,
  paintBark,
  ringAge,
  ringOf,
  type BarkColours,
} from "./steel-signets.js";
import {
  FADE_SECONDS,
  around,
  clearOf,
  kept,
  meleeBodies,
  snapped,
  towardBottom,
} from "./steel-stances.js";
import { HOBBLE_SECONDS, hobble } from "./steel-strikes.js";
import { ELITE_GOLD, along, lerpPoint, step, stroke, turn } from "./steel-vocab.js";

/** The call's colours: the bark in tawny, and Strike as One's with the gold hairline inside. */
const CALL: BarkColours = { fill: TAWNY, outline: TAWNY_DARK, lit: TAWNY_LIT };
const ELITE_CALL: BarkColours = { ...CALL, inner: ELITE_GOLD };
/** Where the call holds on the still ring under reduced motion: a third of the ring's age. */
const CALL_STILL = 1 / 3;

/** The feed: how long it rises, s, from and to how far over the feet, u, its size, and its held rise. */
export const FEED_SECONDS = 0.4;
const FEED_FROM = 4;
const FEED_TO = 11;
const FEED_SIZE = 6;
const FEED_STILL = 0.5;

/** How long the collar and the fang fade in from `startedAt`, s. */
export const SETTLE_SECONDS = 0.3;

/**
 * How far the collar leans forward at the throat, radii. It sits on the drawn
 * beast's neck (`quadrupedNeck`): a creature's frame `tall` is its disc's,
 * not its figure's (`bodyTall`), so it is not read.
 */
const NECK_LEAN = 0.08;
const COLLAR_WIDE = 2.2;
/** The dark outline round every tawny stroke, u past its width. */
const OUTLINE = 1.2;
/**
 * The pendants, the first slot at the collar's throat:
 * how far aft each next slot hangs and how high, radii, and their own
 * height, u.
 */
const PENDANT_APART = 0.2;
const PENDANT_UP = 0.42;
const PENDANT_TALL = 3.2;

/** The fang on the Ranger's rim, u past it: its base and tip, its half-base, its hook. */
const FANG_FROM = 1.5;
const FANG_TO = 6.5;
const FANG_HALF = 2;
const FANG_HOOK = 1.2;
const FANG_EDGE = 0.8;

/** A print, u: how far past the rim it lies, its length toe to heel; a moving pair's half-gap. */
const PRINT_STAND = { out: 4.2, size: 4 };
const PRINT_MOVE = { out: 4.6, size: 4.6 };
const PRINT_APART = 3.2;
/** A print's three toes, where each stands across the pad, in print lengths. */
const TOES = [-0.3, 0, 0.3];
/** The pad's oval, its corners as unit steps: enough at under 2 px. */
const PAD: readonly Point[] = Array.from({ length: 10 }, (_, i) => ({
  x: Math.cos((i / 10) * 2 * Math.PI),
  y: Math.sin((i / 10) * 2 * Math.PI),
}));

/** The rakes on the band's front, u past the rim, and how wide each is. */
const RAKE_FROM = 2.2;
const RAKE_TO = 6.8;
const RAKE_WIDE = 1.6;

/** One rake: where it starts and ends round the body from the facing, rad, and how far along it is lit from. */
interface Rake {
  readonly from: number;
  readonly to: number;
  readonly lit: number;
}

/** Heket's Rampage: three side by side. */
const PARALLEL: readonly Rake[] = [-0.34, 0, 0.34].map((a) => ({ from: a, to: a * 1.1, lit: 0.5 }));
/** Heket's round the fang: two on its straight side, one on the side its tip hooks to. */
const PARALLEL_OPEN: readonly Rake[] = [-0.62, -0.28, 0.3].map((a) => ({
  from: a,
  to: a * 1.1,
  lit: 0.5,
}));
/** Tiger's Fury and Bestial Fury: two crossing at the middle. */
const CROSSED: readonly Rake[] = [-0.26, 0.26].map((a) => ({ from: a, to: -a, lit: 0.55 }));
/** The crossed pair beside the fang: the same X, slid to the fang's straight side. */
const CROSSED_ASIDE: readonly Rake[] = CROSSED.map((rake) => ({
  ...rake,
  from: rake.from - 0.55,
  to: rake.to - 0.55,
}));

/** Each fury's rakes, the stances' and the pet's (#5683): alone on the front, and with the fang there. */
const RAKES_OF = {
  "hekets-rampage": [PARALLEL, PARALLEL_OPEN],
  "tigers-fury": [CROSSED, CROSSED_ASIDE],
  "bestial-fury": [CROSSED, CROSSED_ASIDE],
  "feral-aggression": [CROSSED, CROSSED_ASIDE],
} as const;

function isFury(id: string): id is keyof typeof RAKES_OF {
  return Object.hasOwn(RAKES_OF, id);
}

/** The figure's half-width over its feet, in radii: its shoulders, or a pet's flanks and tail. */
const FIGURE_HALF = 0.6;

/** How far round a body anything of board O's reaches, u: the collar on the pet's r+8 with its outline. */
const BODY_REACH = 10;
/** The pet's radius (`CREATURE_DRAWN_RADIUS.beast`), the smallest body the collar's box is sized for. */
const PET_R = 10;

/** The five pet calls' statuses, sorted as `worn` is, each with its pendant. */
export const CALL_OF = {
  "call-of-haste": "spur",
  "call-of-protection": "plate",
  "otyughs-cry": "fang",
  "predatory-bond": "drop",
  "symbiotic-bond": "link",
} as const;

type CallId = keyof typeof CALL_OF;
type Pendant = (typeof CALL_OF)[CallId];

function isCall(id: string): id is CallId {
  return Object.hasOwn(CALL_OF, id);
}

/** The calls a body wears, in `worn`'s order. */
export function callsIn(worn: readonly string[]): CallId[] {
  return worn.filter(isCall);
}

/** The status whose look paints the collar: the first call in `worn` (board L's plate rule). */
export function collarPainter(worn: readonly string[]): string | undefined {
  return callsIn(worn)[0];
}

// --- The call ----------------------------------------------------------------------

/**
 * The call on the renderer's ring toward the hit the shout named, from where
 * it was shouted. No named hit, or no `shoutedFrom`: no call.
 */
function paintCall(painter: SignaturePainter, frame: ImpactFrame, colours: BarkColours): void {
  const from = frame.shoutedFrom;
  const named = frame.hits.find((hit) => hit.targeted);
  const ring = from === undefined ? undefined : ringOf(frame, from.radius);
  if (from === undefined || named === undefined || ring === undefined) {
    return;
  }
  const way = along(from.at, named.at);
  const age = ringAge(frame, CALL_STILL);
  paintBark(painter, from.at, ring.radius, Math.atan2(way.y, way.x), age, ring.alpha, colours);
}

/** The call's life: the ring's, or the still bark's under reduced motion. */
function callLife(frame: ImpactFrame): number {
  return frame.reducedMotion ? STILL_BARK_SECONDS : SHOUT_RING_SECONDS;
}

/** The call's box round the hand: the ring at earshot, so a pet off screen still gets it. */
function callBounds(hand: Point): Box {
  return {
    left: hand.x - BARK_REACH,
    top: hand.y - BARK_REACH,
    right: hand.x + BARK_REACH,
    bottom: hand.y + BARK_REACH,
  };
}

// --- The glyphs --------------------------------------------------------------------

/** A tawny stroke over its dark outline. */
function tawnyLine(
  painter: SignaturePainter,
  points: readonly Point[],
  width: number,
  alpha: number,
): void {
  stroke(painter, points, width + OUTLINE, TAWNY_DARK, alpha);
  stroke(painter, points, width, TAWNY, alpha);
}

/** A tawny filled outline with its dark edge, `edge` wide. */
function tawnyShape(
  painter: SignaturePainter,
  points: readonly Point[],
  edge: number,
  alpha: number,
): void {
  painter.fillStyle(TAWNY, alpha);
  painter.fillPoints(points, true);
  painter.lineStyle(edge, TAWNY_DARK, alpha);
  painter.strokePoints(points, true);
}

/** `p` moved by `x`, `y` times `k`. */
function off(p: Point, x: number, y: number, k: number): Point {
  return { x: p.x + x * k, y: p.y + y * k };
}

/** The drop at `p`, `h` tall: the pendant and the feed. */
function paintDrop(painter: SignaturePainter, p: Point, h: number, alpha: number): void {
  const b = off(p, 0, 1, h * 0.1);
  tawnyShape(
    painter,
    [
      off(p, 0, -1, h * 0.55),
      off(b, 1, -1, h * 0.3),
      off(b, 1, 0.6, h * 0.3),
      off(b, 0, 1, h * 0.36),
      off(b, -1, 0.6, h * 0.3),
      off(b, -1, -1, h * 0.3),
    ],
    0.6,
    alpha,
  );
  stroke(painter, [off(b, -0.5, -0.2, h * 0.2), off(b, -0.3, 0.5, h * 0.2)], 0.5, TAWNY_LIT, alpha);
}

/** One call's pendant at `p`, hanging screen-down and leaning with the head, `fx` +1 facing east. */
function paintPendant(
  painter: SignaturePainter,
  pendant: Pendant,
  p: Point,
  fx: number,
  alpha: number,
): void {
  const h = PENDANT_TALL;
  switch (pendant) {
    case "spur":
      tawnyLine(
        painter,
        [off(p, -fx * 0.4, -1, h * 0.3), off(p, fx * 0.5, 1, h * 0.5)],
        1.1,
        alpha,
      );
      return;
    case "plate":
      tawnyShape(
        painter,
        [
          off(p, -1, -1, h * 0.45),
          off(p, 1, -1, h * 0.45),
          off(p, 1, 0, h * 0.45),
          off(p, 0, 1, h * 0.55),
          off(p, -1, 0, h * 0.45),
        ],
        0.6,
        alpha,
      );
      return;
    case "link":
      for (const c of [off(p, 0, -1, h * 0.22), off(p, 0, 1, h * 0.3)]) {
        painter.lineStyle(1.3, TAWNY_DARK, alpha);
        painter.strokeCircle(c.x, c.y, h * 0.3);
        painter.lineStyle(0.7, TAWNY, alpha);
        painter.strokeCircle(c.x, c.y, h * 0.3);
      }
      return;
    case "fang": {
      const left = off(p, -1, -1, h * 0.4);
      const tip = off(p, fx * 0.35, 1, h * 0.6);
      tawnyShape(painter, [left, off(p, 1, -1, h * 0.4), tip], 0.6, alpha);
      stroke(painter, [left, tip], 0.5, TAWNY_LIT, alpha);
      return;
    }
    case "drop":
      paintDrop(painter, p, h, alpha);
      return;
  }
}

// --- The collar --------------------------------------------------------------------

/** A point on the drawn pet, `forward` radii along its facing (squashed as the ground is) and `up` radii over its feet. */
export function petPoint(frame: OnBodyFrame, forward: number, up: number): Point {
  const d = forward * frame.radius;
  return {
    x: frame.at.x + frame.facing.x * d,
    y: frame.at.y + frame.facing.y * d * VIEW_SQUASH - up * frame.radius,
  };
}

/** Which way the pet's head leans its pendants: +1 east, -1 west, straight north or south counting as east. */
function headSide(frame: OnBodyFrame): number {
  return frame.facing.x < 0 ? -1 : 1;
}

/**
 * Where a call's pendant hangs: at its own slot in `CALL_OF`'s order, the
 * first under the throat and each next one aft, so a pendant never moves
 * when another call comes or goes.
 */
export function pendantAt(frame: OnBodyFrame, id: CallId): Point {
  const slot = Object.keys(CALL_OF).indexOf(id);
  return petPoint(frame, quadrupedNeck().forward + NECK_LEAN - slot * PENDANT_APART, PENDANT_UP);
}

/** The collar's band, from its top at the neck to its bottom at the throat. */
export function bandOf(frame: OnBodyFrame): [Point, Point] {
  const { forward, top, bottom } = quadrupedNeck();
  return [petPoint(frame, forward, top), petPoint(frame, forward + NECK_LEAN, bottom)];
}

/** The collar's band across the neck, lit on its top end. */
function paintBand(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const [top, bottom] = bandOf(frame);
  tawnyLine(painter, [top, bottom], COLLAR_WIDE, alpha);
  const lit = (k: number): Point => ({
    x: top.x + (bottom.x - top.x) * k - frame.facing.x * 0.6,
    y: top.y + (bottom.y - top.y) * k,
  });
  stroke(painter, [lit(0.1), lit(0.45)], 0.7, TAWNY_LIT, alpha);
}

/**
 * How far the collar has faded in: from `startedAt` only for the first call
 * on the body and never renewed, so a recast or a second call never re-fades
 * it; whole under reduced motion.
 */
function collarIn(frame: OnBodyFrame): number {
  const alone = callsIn(frame.worn).every((id) => id === frame.statusId);
  if (frame.reducedMotion || !alone || frame.renewedAt !== null || frame.startedAt === null) {
    return 1;
  }
  return clamp01((frame.clock - frame.startedAt) / SETTLE_SECONDS);
}

/** The collar and every call's pendant, painted by the first call in `worn` alone. */
function collarOver(painter: SignaturePainter, frame: OnBodyFrame): void {
  if (collarPainter(frame.worn) !== frame.statusId) {
    return;
  }
  const alpha = collarIn(frame);
  if (alpha <= 0) {
    return;
  }
  paintBand(painter, frame, alpha);
  const fx = headSide(frame);
  for (const id of callsIn(frame.worn)) {
    paintPendant(painter, CALL_OF[id], pendantAt(frame, id), fx, alpha);
  }
}

/**
 * A call's end: its own pendant fading at its slot, and the band fading with
 * it when it painted the band. While another call stays, that call's band
 * lies whole under the fading one; when every call ends on one tick, the
 * first one's fade is the band's.
 */
const COLLAR_END: OnBodyEnd = {
  seconds: FADE_SECONDS,
  paint(painter, frame, t) {
    const own = frame.statusId;
    if (frame.reducedMotion || !isCall(own) || !frame.worn.includes(own)) {
      return;
    }
    const alpha = 1 - clamp01(t);
    if (collarPainter(frame.worn) === own) {
      paintBand(painter, frame, alpha);
    }
    paintPendant(painter, CALL_OF[own], pendantAt(frame, own), headSide(frame), alpha);
  },
};

/** Everything board O paints round a body at `x`, `y`: the collar and its pendants, the fang. */
export function bondBounds(x: number, y: number, _tall: number, radius: number): Box {
  const reach = Math.max(radius, PET_R) + BODY_REACH;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/** The collar's look, one for the five calls. */
const COLLAR: OnBodyArt = {
  paintUnder() {
    // Over the body, at the neck.
  },
  paintOver: collarOver,
  bounds: bondBounds,
  end: COLLAR_END,
};

// --- The fang ----------------------------------------------------------------------

/** Strike as One's own status on the Ranger; the pet's half draws nothing. */
const STRIKE_AS_ONE_STATUS = "strike-as-one";

/** Where a front mark sits: the `way` it is laid off, and its `hand`, -1 mirrored, its sides swapped. */
interface Place {
  readonly way: Point;
  readonly hand: 1 | -1;
}

/** Whether no point of `points` lies on the figure, over its feet within its width. */
function clearOfFigure({ at, radius }: OnBodyFrame, points: readonly Point[]): boolean {
  return points.every((p) => p.y >= at.y || Math.abs(p.x - at.x) >= radius * FIGURE_HALF);
}

const places = new Map<string, { readonly place: Place | undefined }>();

/**
 * Where round the band a worn mark sits: at `way`, snapped, where all
 * `pointsAt` gives stay off the figure and under every bar line; else slid
 * round the band toward the bottom until they do, as B's stride (#5714).
 * Mirrored at a step only where that clears and the mark as it is does not.
 * `mark` names the shape, one place kept for each. `undefined` when no place
 * clears.
 */
function wornPlace(
  frame: OnBodyFrame,
  mark: string,
  way: Point,
  pointsAt: (place: Place) => readonly Point[],
): Place | undefined {
  return kept(places, frame, frame.at, `${mark} ${String(way.x)} ${String(way.y)}`, () => {
    const bodies = meleeBodies(frame);
    return towardBottom(way)
      .flatMap((way): Place[] => [
        { way, hand: 1 },
        { way, hand: -1 },
      ])
      .find((place) => {
        const points = pointsAt(place);
        return clearOfFigure(frame, points) && clearOf(points, bodies);
      });
  });
}

/** One rake's two ends round the body, laid off `place`. */
function rakeEnds(
  { at, radius }: OnBodyFrame,
  { from, to }: Rake,
  { way, hand }: Place,
): [Point, Point] {
  return [
    step(at, turn(way, from * hand), radius + RAKE_FROM),
    step(at, turn(way, to * hand), radius + RAKE_TO),
  ];
}

/** The fang's back and front base corners and its hooked tip, laid off `place`. */
function fangPoints({ at, radius }: OnBodyFrame, { way, hand }: Place): [Point, Point, Point] {
  const side = { x: -way.y * hand, y: way.x * hand };
  const base = step(at, way, radius + FANG_FROM);
  const tip = step(step(at, way, radius + FANG_TO), side, FANG_HOOK);
  return [step(base, side, -FANG_HALF), step(base, side, FANG_HALF), tip];
}

/** The rakes on the band's front, opened round the fang or slid beside it while it stands there. */
function rakesIn(worn: readonly string[]): readonly Rake[] {
  const fury = worn.find(isFury);
  return fury === undefined ? [] : RAKES_OF[fury][worn.includes(STRIKE_AS_ONE_STATUS) ? 1 : 0];
}

/** The one place the fang and the rakes worn with it share, so they slide as one and stay apart. */
function frontPlace(frame: OnBodyFrame): Place | undefined {
  const rakes = rakesIn(frame.worn);
  const fanged = frame.worn.includes(STRIKE_AS_ONE_STATUS);
  const mark = `front ${String(fanged)} ${frame.worn.find(isFury) ?? ""}`;
  return wornPlace(frame, mark, snapped(frame.facing), (place) => [
    ...rakes.flatMap((rake) =>
      rakeEnds(frame, rake, place).flatMap((end) => around(end, (RAKE_WIDE + OUTLINE) / 2)),
    ),
    ...(fanged ? fangPoints(frame, place).flatMap((p) => around(p, FANG_EDGE / 2)) : []),
  ]);
}

/** The fang's three points on the rim's front, or beside the figure: the back and front base corners, and the hooked tip. */
export function fangOf(frame: OnBodyFrame): [Point, Point, Point] | undefined {
  const place = frontPlace(frame);
  return place === undefined ? undefined : fangPoints(frame, place);
}

function paintFang(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const fang = fangOf(frame);
  if (fang === undefined) {
    return;
  }
  const [back, front, tip] = fang;
  tawnyShape(painter, [back, front, tip], FANG_EDGE, alpha);
  stroke(painter, [front, tip], 0.6, ELITE_GOLD, alpha);
  stroke(painter, [back, tip], 0.5, TAWNY_LIT, alpha);
}

/** How far a worn mark has settled since `startedAt`, 0..1: whole with none, or under reduced motion. */
export function settled(frame: OnBodyFrame): number {
  return frame.reducedMotion || frame.startedAt === null
    ? 1
    : clamp01((frame.clock - frame.startedAt) / SETTLE_SECONDS);
}

/**
 * A mark worn over the body for `statusId` alone: fading in from
 * `startedAt`, or as `fadeIn` says, a plain fade whatever ended it, whole
 * and cut under reduced motion.
 */
export function wornMark(
  statusId: string,
  paint: (painter: SignaturePainter, frame: OnBodyFrame, alpha: number) => void,
  fadeIn: (frame: OnBodyFrame) => number = settled,
): OnBodyArt {
  return {
    paintUnder() {
      // Over the body, on the rim.
    },
    paintOver(painter, frame) {
      if (frame.statusId !== statusId) {
        return;
      }
      const k = fadeIn(frame);
      if (k > 0) {
        paint(painter, frame, k);
      }
    },
    bounds: bondBounds,
    end: {
      seconds: FADE_SECONDS,
      paint(painter, frame, t) {
        if (!frame.reducedMotion && frame.statusId === statusId) {
          paint(painter, frame, 1 - clamp01(t));
        }
      },
    },
  };
}

/** Strike as One's look: the fang on its own status. */
const FANG = wornMark(STRIKE_AS_ONE_STATUS, paintFang);

// --- The prints --------------------------------------------------------------------

/** One paw print's pad and its toes' middles. */
interface Print {
  readonly pad: readonly Point[];
  readonly toes: readonly Point[];
}

/** A paw print at `p`, `size` u long, toes toward `v`. */
function printAt(p: Point, v: Point, size: number): Print {
  const side = { x: -v.y, y: v.x };
  const heel = step(p, v, -size * 0.15);
  return {
    pad: PAD.map(({ x, y }) => step(step(heel, v, x * size * 0.34), side, y * size * 0.3)),
    toes: TOES.map((across) =>
      step(step(p, v, size * (0.42 - Math.abs(across) * 0.3)), side, across * size),
    ),
  };
}

/** A toe's radius on a print `size` u long, its dark edge aside. */
const toeOf = (size: number): number => size * 0.16;
/** How wide the toes' and the pad's dark edges stand out, u. */
const TOE_EDGE = 0.2;
const PAD_EDGE = 0.5;

/** One paw print: a pad and three toes, outlined dark. */
function paintPrint(
  painter: SignaturePainter,
  print: Print,
  size: number,
  toes: number,
  alpha: number,
): void {
  tawnyShape(painter, print.pad, PAD_EDGE, alpha);
  for (const toe of print.toes) {
    painter.fillStyle(TAWNY_DARK, alpha);
    painter.fillCircle(toe.x, toe.y, toeOf(size) + TOE_EDGE);
    painter.fillStyle(toes, alpha);
    painter.fillCircle(toe.x, toe.y, toeOf(size) - TOE_EDGE);
  }
}

/**
 * Run as One's prints on the band: behind the way it moves, two and lit, or
 * behind the facing, one; beside the figure where they would lie on it. Only
 * their place slides: the toes point the way the body goes, wherever they sit.
 */
function paintPrints(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const running = frame.moving !== undefined;
  const { out, size } = running ? PRINT_MOVE : PRINT_STAND;
  const toward = snapped(frame.moving ?? frame.facing);
  const side = { x: -toward.y, y: toward.x };
  const printsAt = ({ way }: Place): Print[] => {
    // Beside the figure the pair lies along the way out: its outer print keeps the distance.
    const outer = running ? PRINT_APART * Math.abs(side.x * way.x + side.y * way.y) : 0;
    const seat = step(frame.at, way, frame.radius + out - outer);
    return (running ? [-PRINT_APART, PRINT_APART] : [0]).map((across) =>
      printAt(step(seat, side, across), toward, size),
    );
  };
  const back = { x: -toward.x, y: -toward.y };
  const place = wornPlace(frame, `prints ${String(running)}`, back, (at) =>
    printsAt(at).flatMap(({ pad, toes }) => [
      ...pad.flatMap((p) => around(p, PAD_EDGE / 2)),
      ...toes.flatMap((p) => around(p, toeOf(size) + TOE_EDGE)),
    ]),
  );
  if (place === undefined) {
    return;
  }
  for (const print of printsAt(place)) {
    paintPrint(painter, print, size, running ? TAWNY_LIT : TAWNY, alpha);
  }
}

// --- The rakes ---------------------------------------------------------------------

/** The worn fury's rakes, on the band's front or beside the figure. */
export function paintRakes(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const place = frontPlace(frame);
  if (place === undefined) {
    return;
  }
  for (const rake of rakesIn(frame.worn)) {
    const [root, tip] = rakeEnds(frame, rake, place);
    tawnyLine(painter, [root, tip], RAKE_WIDE, alpha);
    stroke(painter, [lerpPoint(root, tip, rake.lit), tip], 0.6, TAWNY_LIT, alpha);
  }
}

// --- The skills --------------------------------------------------------------------

/** A pet call's cast: the call toward the pet. */
const CALLED: ImpactArt = {
  life: callLife,
  paintGround(painter, frame) {
    paintCall(painter, frame, CALL);
  },
  paintAir() {
    // The call lies on the ground with the ring it rides.
  },
  bounds: pounceBounds,
  casterBounds: callBounds,
};

/** Predatory Bond: the call on its cast, the feed on each heal the pet's hits send. */
const FED: ImpactArt = {
  life: (frame) =>
    frame.reducedMotion
      ? Math.max(STILL_BARK_SECONDS, STILL_SECONDS)
      : Math.max(SHOUT_RING_SECONDS, FEED_SECONDS),
  paintGround(painter, frame) {
    paintCall(painter, frame, CALL);
  },
  paintAir(painter, frame) {
    const ranger = frame.hits[0];
    if (
      ranger === undefined ||
      ranger.healed < 1 ||
      (!frame.reducedMotion && frame.age >= FEED_SECONDS)
    ) {
      return;
    }
    const k = progressOf(frame, FEED_SECONDS, FEED_STILL);
    const at = { x: ranger.at.x, y: ranger.at.y - (FEED_FROM + (FEED_TO - FEED_FROM) * k) };
    paintDrop(painter, at, FEED_SIZE, 1 - k * 0.7);
  },
  bounds: pounceBounds,
  casterBounds: callBounds,
};

/**
 * Strike as One: the gold-lined call toward the foe on its cast, board N's hobble on the Ranger's crippling hit.
 * It declines the pet's bleed, whose foe keeps the generic burst (#5935).
 */
const AS_ONE: ImpactArt = {
  takes: (strike) => strike.hits.some((hit) => hit.targeted || hit.applied.includes("crippled")),
  life: (frame) =>
    frame.reducedMotion
      ? Math.max(STILL_BARK_SECONDS, STILL_SECONDS)
      : Math.max(SHOUT_RING_SECONDS, HOBBLE_SECONDS),
  paintGround(painter, frame) {
    paintCall(painter, frame, ELITE_CALL);
    const foe = frame.hits[0];
    if (
      foe !== undefined &&
      foe.applied.includes("crippled") &&
      (frame.reducedMotion || frame.age < HOBBLE_SECONDS)
    ) {
      hobble(painter, frame, foe);
    }
  },
  paintAir() {
    // The call and the hobble lie on the ground; the pet's bleed is the renderer's.
  },
  bounds: pounceBounds,
  casterBounds: callBounds,
  emptyTarget: true,
};

function callSignature(impact: ImpactArt): SkillSignature {
  return capped({ impact, onBody: COLLAR });
}

export const CALL_OF_HASTE = callSignature(CALLED);
export const CALL_OF_PROTECTION = callSignature(CALLED);
export const SYMBIOTIC_BOND = callSignature(CALLED);
export const OTYUGHS_CRY = callSignature(CALLED);
export const PREDATORY_BOND = callSignature(FED);
export const STRIKE_AS_ONE = capped({ impact: AS_ONE, onBody: FANG });
export const RUN_AS_ONE = capped({ onBody: wornMark("run-as-one", paintPrints) });
export const HEKETS_RAMPAGE = capped({
  onBody: wornMark("hekets-rampage", paintRakes),
});
export const TIGERS_FURY = capped({ onBody: wornMark("tigers-fury", paintRakes) });
export const BESTIAL_FURY = capped({ onBody: wornMark("bestial-fury", paintRakes) });

export const STEEL_BONDS_SIGNATURES: SignatureTable = {
  // Beast Mastery, the shouts: the call, the collar and its pendants, the feed and the gold fang (#5668).
  "ranger.call-of-haste": CALL_OF_HASTE,
  "ranger.call-of-protection": CALL_OF_PROTECTION,
  "ranger.symbiotic-bond": SYMBIOTIC_BOND,
  "ranger.otyughs-cry": OTYUGHS_CRY,
  "ranger.predatory-bond": PREDATORY_BOND,
  "ranger.strike-as-one": STRIKE_AS_ONE,
  // Beast Mastery, the stances: the paw prints and the claw rakes (#5669).
  "ranger.run-as-one": RUN_AS_ONE,
  "ranger.hekets-rampage": HEKETS_RAMPAGE,
  "ranger.tigers-fury": TIGERS_FURY,
  "ranger.bestial-fury": BESTIAL_FURY,
};
