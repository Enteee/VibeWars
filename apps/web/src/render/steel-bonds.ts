/**
 * Board O (#5668), the Ranger's Beast Mastery shouts, after the asset-designer's
 * study (`docs/art/5273-steel-bonds-study.md`): the Ranger calls and the beast
 * answers.
 *
 * - **The call** (impact, on the ground with the ring): board C2's bark in
 *   board M's tawny, riding the renderer's shout ring toward the hit the
 *   shout named (`targeted`); Strike as One's carries the gold hairline.
 * - **The collar** (onBody, on the pet): a tawny band at the neck, drawn once
 *   per body by the first call id in `worn`, hanging one pendant per call
 *   worn, in sorted order: the spur, the plate, the fang, the drop, the link.
 * - **The feed** (Predatory Bond's heal, impact): the drop rising at the
 *   Ranger, keyed on `healed`, never its amount.
 * - **The fang** (onBody, on the Ranger): Strike as One waiting, a hooked
 *   tooth on the rim's front with a gold leading edge; its payoff is board
 *   N's hobble. The pet's half, `strike-as-one-pet`, draws nothing.
 *
 * Nothing is drawn between the two bodies, and no amount is ever read.
 */
import { clamp01, capped } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import type {
  ImpactArt,
  ImpactFrame,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import { SHOUT_RING_SECONDS } from "./shout-marks.js";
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
import { FADE_SECONDS } from "./steel-stances.js";
import { HOBBLE_SECONDS, hobble } from "./steel-strikes.js";
import { ELITE_GOLD, along, stroke } from "./steel-vocab.js";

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

/** The pet's neck, u, along its facing and up from its feet: the collar runs from `NECK_TOP` up to `NECK_BOTTOM` down. */
const NECK_FORWARD = 6.6;
const NECK_TOP = 8.4;
const NECK_BOTTOM = 0.8;
const NECK_LEAN = 0.3;
const COLLAR_WIDE = 2.2;
/** The dark outline round every tawny stroke, u past its width. */
const OUTLINE = 1.2;
/** The pendants: the first one's place along the facing and down, how far apart, their height, u. */
const PENDANT_FORWARD = NECK_FORWARD + 0.4;
const PENDANT_DOWN = NECK_BOTTOM + 4;
const PENDANT_APART = 3.6;
const PENDANT_TALL = 3.2;

/** The fang on the Ranger's rim, u past it: its base and tip, its half-base, its hook. */
const FANG_FROM = 1.5;
const FANG_TO = 6.5;
const FANG_HALF = 2;
const FANG_HOOK = 1.2;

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

/** A point on the pet, `forward` along its facing and `down` from its feet, u. */
function petPoint(frame: OnBodyFrame, forward: number, down: number): Point {
  return {
    x: frame.at.x + frame.facing.x * forward,
    y: frame.at.y + frame.facing.y * forward + down,
  };
}

/** Which way the pet's head leans its pendants: +1 east, -1 west, straight north or south counting as east. */
function headSide(frame: OnBodyFrame): number {
  return frame.facing.x < 0 ? -1 : 1;
}

/** Where the pendant at `index` of the calls worn hangs: at the throat, then strung aft along the belly. */
export function pendantAt(frame: OnBodyFrame, index: number): Point {
  return petPoint(frame, PENDANT_FORWARD - index * PENDANT_APART, PENDANT_DOWN);
}

/** The collar's band across the neck, lit on its top end. */
function paintBand(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  tawnyLine(
    painter,
    [
      petPoint(frame, NECK_FORWARD, -NECK_TOP),
      petPoint(frame, NECK_FORWARD + NECK_LEAN, NECK_BOTTOM),
    ],
    COLLAR_WIDE,
    alpha,
  );
  stroke(
    painter,
    [
      petPoint(frame, NECK_FORWARD - 0.7, -NECK_TOP + 0.4),
      petPoint(frame, NECK_FORWARD - 0.4, -NECK_TOP + 3.4),
    ],
    0.7,
    TAWNY_LIT,
    alpha,
  );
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
  callsIn(frame.worn).forEach((id, index) => {
    paintPendant(painter, CALL_OF[id], pendantAt(frame, index), fx, alpha);
  });
}

/** A call's end: its own pendant fading where it hung, and the collar with it only if it was the last call. */
const COLLAR_END: OnBodyEnd = {
  seconds: FADE_SECONDS,
  paint(painter, frame, t) {
    const calls = callsIn(frame.worn);
    const own = frame.statusId;
    const index = calls.findIndex((id) => id === own);
    if (frame.reducedMotion || !isCall(own) || index < 0) {
      return;
    }
    const alpha = 1 - clamp01(t);
    if (calls.length === 1) {
      paintBand(painter, frame, alpha);
    }
    paintPendant(painter, CALL_OF[own], pendantAt(frame, index), headSide(frame), alpha);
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

/** The fang's three points on the rim's front toward `facing`: the back and front base corners, and the hooked tip. */
export function fangOf(frame: OnBodyFrame): [Point, Point, Point] {
  const { at, facing, radius } = frame;
  const side = { x: -facing.y, y: facing.x };
  const base = off(at, facing.x, facing.y, radius + FANG_FROM);
  const tip = off(off(at, facing.x, facing.y, radius + FANG_TO), side.x, side.y, FANG_HOOK);
  return [off(base, side.x, side.y, -FANG_HALF), off(base, side.x, side.y, FANG_HALF), tip];
}

function paintFang(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const [back, front, tip] = fangOf(frame);
  tawnyShape(painter, [back, front, tip], 0.8, alpha);
  stroke(painter, [front, tip], 0.6, ELITE_GOLD, alpha);
  stroke(painter, [back, tip], 0.5, TAWNY_LIT, alpha);
}

/** Strike as One's look: the fang on its own status, fading in from `startedAt`, a plain fade on any end. */
const FANG: OnBodyArt = {
  paintUnder() {
    // Over the body, on the rim.
  },
  paintOver(painter, frame) {
    if (frame.statusId !== STRIKE_AS_ONE_STATUS) {
      return;
    }
    const k =
      frame.reducedMotion || frame.startedAt === null
        ? 1
        : clamp01((frame.clock - frame.startedAt) / SETTLE_SECONDS);
    if (k > 0) {
      paintFang(painter, frame, k);
    }
  },
  bounds: bondBounds,
  end: {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      if (!frame.reducedMotion && frame.statusId === STRIKE_AS_ONE_STATUS) {
        paintFang(painter, frame, 1 - clamp01(t));
      }
    },
  },
};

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

/** Strike as One: the gold-lined call toward the foe on its cast, board N's hobble on the Ranger's crippling hit. */
const AS_ONE: ImpactArt = {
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
