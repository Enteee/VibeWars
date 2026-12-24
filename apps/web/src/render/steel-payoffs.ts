import type { Box } from "./graphics-cull.js";
import { capped, clamp01, easeOut } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import {
  CHEST_AT,
  HANDOVER_SECONDS,
  PLAIN,
  STRIKE_SECONDS,
  ageOf,
  ahead,
  flight,
  landing,
  side,
  strikeAir,
  strikeBounds,
  strikeGround,
  struck,
  under,
  type Arrow,
  type Landing,
} from "./steel-arrows.js";
import { ELITE_GOLD, ENERGY, IRON_DARK, STEEL, STEEL_EDGE, star } from "./steel-vocab.js";

/**
 * The steel payoffs (#5506, Ranger slice 1D of #5273): Marksmanship and
 * Expertise board D, from `docs/art/5273-steel-payoffs-study.md`. The arrow
 * is plain in flight and pays off on the land, only when the frame says it
 * did. All nine fly board A's smear (`steel-arrows.ts`); six lands are board
 * A's strike with one thing changed, keyed on the skill id alone: the weight,
 * the close, the drive, the square, the shade and the oath. On top, two
 * payoff marks keyed on real frame fields: Keen Arrow's glint on the hit's
 * `critical`, and the return at the bow on the frame's `energy`.
 *
 * Nothing keys on an amount and nothing loops: the 0.5 s strike is the
 * longest beat, and no mark reaches r+8 on the foe or the Ranger. Under
 * reduced motion each beat holds one frame, as board A's.
 */

/** The weight's sparks: six, 0.42 rad apart, a third longer. */
const WEIGHT_SPARKS = 6;
const WEIGHT_APART = 0.42;
const WEIGHT_REACH = 1.3;
/** The close's: four slapped wide, 0.95 rad apart, a sixth longer. */
const CLOSE_APART = 0.95;
const CLOSE_REACH = 1.15;
/** The square's: four in a tight cone straight back, 0.3 rad apart, a quarter longer. */
const SQUARE_APART = 0.3;
const SQUARE_REACH = 1.25;
/** A shaft driven in to the vanes, px showing: the weight's and the drive's. */
const DRIVEN = 10;

/** The shade's crescent: how far out of the entry, px, and how far round each side of the line back, rad. */
const SHADE_OUT = 8.5;
const SHADE_HALF = 1.05;
/** The oath's band: how far out of the entry along the shaft, px, and its half length, iron and gold. */
const OATH_OUT = 9;
const OATH_HALF = 3.2;
const OATH_CORE_HALF = 2.8;
/** The glint: how far back out of the entry and in past it along the line, px, and its cross's half length. */
const GLINT_BACK = 9;
const GLINT_IN = 7;
const GLINT_CROSS = 3.2;
/** The glint's white core. */
const GLINT_CORE = 0xffffff;
/** The return: the star at the grip, px, and the two motes' starts and ends along the line out. */
export const RETURN_STAR = 3.6;
const RETURN_MOTES = [
  { near: 6, far: 12, radius: 1.7, alpha: 0.9 },
  { near: 12, far: 20, radius: 1.3, alpha: 0.55 },
] as const;
/** How far round the hand the return's box reaches, px: the farthest mote at its start. */
const RETURN_REACH = 20 + 1.3 + 1;

/** `count` angles `apart` rad apart, centred on the line back. */
function fan(count: number, apart: number): number[] {
  return Array.from({ length: count }, (_, index) => (index - (count - 1) / 2) * apart);
}

/** What a land adds to board A's strike, beyond its sparks and shaft. */
type Mark = "none" | "shade" | "oath";

/** A payoff shot: its arrow, the mark on its land, and the payoffs it reads. */
interface Payoff {
  readonly arrow: Arrow;
  readonly mark: Mark;
  /** Keen Arrow's: the glint on a critical hit. */
  readonly glint: boolean;
  /** Prepared Shot's and Body Shot's: the return at the bow on `energy`. */
  readonly returns: boolean;
}

/** A beat's fade over the strike's life: whole, then gone over its last quarter. */
function fadeOf(frame: ImpactFrame, age: number): number {
  return frame.reducedMotion
    ? 1
    : 1 - clamp01((age - STRIKE_SECONDS * 0.75) / (STRIKE_SECONDS * 0.25));
}

/** A 400 ms payoff's fade, held whole under reduced motion. */
function handoverOf(frame: ImpactFrame, age: number): number {
  if (frame.reducedMotion) {
    return 1;
  }
  const t = clamp01(age / HANDOVER_SECONDS);
  return 1 - t * t;
}

/** The shade: an iron crescent 8.5 px out of the entry on the side the arrow came from, cupping the sparks. */
function shade(painter: SignaturePainter, place: Landing, alpha: number): void {
  const back = Math.atan2(-place.way.y, -place.way.x);
  const points: Point[] = Array.from({ length: 11 }, (_, index) => {
    const angle = back - SHADE_HALF + (2 * SHADE_HALF * index) / 10;
    return under(
      {
        x: place.entry.x + Math.cos(angle) * SHADE_OUT,
        y: place.entry.y + Math.sin(angle) * SHADE_OUT,
      },
      place.top,
    );
  });
  painter.lineStyle(2.6, IRON_DARK, 0.95 * alpha);
  painter.strokePoints(points, false);
  painter.lineStyle(0.7, STEEL, 0.7 * alpha);
  painter.strokePoints(points, false);
}

/** The oath: a band across the standing shaft 9 px out of the entry, iron with the elite's gold core. */
function oath(painter: SignaturePainter, place: Landing, alpha: number): void {
  const at = ahead(place.entry, place.way, -OATH_OUT * place.scale);
  const across = side(place.way);
  const band = (half: number): [Point, Point] => [
    under(ahead(at, across, -half), place.top),
    under(ahead(at, across, half), place.top),
  ];
  const [ironFrom, ironTo] = band(OATH_HALF);
  painter.lineStyle(3.2, IRON_DARK, alpha);
  painter.lineBetween(ironFrom.x, ironFrom.y, ironTo.x, ironTo.y);
  const [goldFrom, goldTo] = band(OATH_CORE_HALF);
  painter.lineStyle(1.4, ELITE_GOLD, alpha);
  painter.lineBetween(goldFrom.x, goldFrom.y, goldTo.x, goldTo.y);
}

/** The glint: an edge-white flash along the shaft's line through the entry, a short cross at the entry. */
function glint(painter: SignaturePainter, place: Landing, alpha: number): void {
  const from = under(ahead(place.entry, place.way, -GLINT_BACK), place.top);
  const to = under(ahead(place.entry, place.way, GLINT_IN), place.top);
  painter.lineStyle(1.6, STEEL_EDGE, 0.95 * alpha);
  painter.lineBetween(from.x, from.y, to.x, to.y);
  painter.lineStyle(0.6, GLINT_CORE, 0.9 * alpha);
  painter.lineBetween(from.x, from.y, to.x, to.y);
  const across = side(place.way);
  const left = under(ahead(place.entry, across, -GLINT_CROSS), place.top);
  const right = under(ahead(place.entry, across, GLINT_CROSS), place.top);
  painter.lineStyle(1.1, STEEL_EDGE, 0.9 * alpha);
  painter.lineBetween(left.x, left.y, right.x, right.y);
}

/**
 * The return: a blue star at the bow's grip, two motes on the shot's line
 * drawn in toward it, the nearer the brighter. Board A's drain the other way
 * round. Its motes stand at the grip under reduced motion.
 */
export function returned(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hand: Point,
  way: Point,
): void {
  const age = ageOf(frame);
  const alpha = handoverOf(frame, age);
  if (alpha <= 0) {
    return;
  }
  const k = frame.reducedMotion ? 1 : easeOut(clamp01(age / HANDOVER_SECONDS));
  star(painter, hand, RETURN_STAR, ENERGY, 0.95 * alpha);
  for (const mote of RETURN_MOTES) {
    const at = ahead(hand, way, mote.near + (mote.far - mote.near) * (1 - k));
    painter.fillStyle(ENERGY, mote.alpha * alpha);
    painter.fillCircle(at.x, at.y, mote.radius);
  }
}

/** The return's box round the hand: the star and the farthest mote, whichever way the shot flew. */
export function returnBounds(hand: Point): Box {
  return {
    left: hand.x - RETURN_REACH,
    top: hand.y - RETURN_REACH,
    right: hand.x + RETURN_REACH,
    bottom: hand.y + RETURN_REACH,
  };
}

/** A payoff shot's land: board A's strike as its arrow has it, its mark, and the payoffs the frame says. */
function land(payoff: Payoff): ImpactArt {
  const { arrow } = payoff;
  const life = (): number => STRIKE_SECONDS;
  const art: ImpactArt = {
    life,
    paintGround(painter, frame) {
      const hit = struck(frame);
      if (hit !== undefined && frame.age < life()) {
        strikeGround(painter, frame, hit, arrow);
      }
    },
    paintAir(painter, frame) {
      const hit: ImpactHit | undefined = struck(frame);
      if (hit === undefined || frame.age >= life()) {
        return;
      }
      const place = landing(frame, hit, arrow, CHEST_AT);
      const age = ageOf(frame);
      const fade = fadeOf(frame, age);
      // The crescent cups the sparks from under them.
      if (payoff.mark === "shade") {
        shade(painter, place, fade);
      }
      strikeAir(painter, frame, hit, arrow);
      if (payoff.mark === "oath") {
        oath(painter, place, fade);
      }
      if (payoff.glint && hit.critical) {
        glint(painter, place, handoverOf(frame, age));
      }
      // Skipped, not moved, once the Ranger has gone.
      if (payoff.returns && frame.energy && frame.caster !== undefined) {
        returned(painter, frame, frame.caster, place.way);
      }
    },
    bounds: strikeBounds,
  };
  return payoff.returns ? { ...art, casterBounds: returnBounds } : art;
}

function payoffSignature(payoff: Payoff): SkillSignature {
  return capped({ projectile: flight(payoff.arrow), impact: land(payoff) });
}

const PLAIN_PAYOFF = { mark: "none", glint: false, returns: false } as const;

/** Determined Shot: the drive, the shaft driven in to the vanes, the push at 0.8. */
export const DETERMINED_SHOT = payoffSignature({
  ...PLAIN_PAYOFF,
  arrow: { ...PLAIN, id: "ranger.determined-shot", push: 0.8, showing: DRIVEN },
});
/** Keen Arrow: board A's strike, the push at 0.8; the glint over it on a critical. */
export const KEEN_ARROW = payoffSignature({
  ...PLAIN_PAYOFF,
  arrow: { ...PLAIN, id: "ranger.keen-arrow", push: 0.8 },
  glint: true,
});
/** Prepared Shot: gold, board A's strike, the push at 0.8; the return at the bow on Energy. */
export const PREPARED_SHOT = payoffSignature({
  ...PLAIN_PAYOFF,
  arrow: { ...PLAIN, id: "ranger.prepared-shot", elite: true, push: 0.8 },
  returns: true,
});
/** Sloth Hunter's Shot: the shade, the push at 0.8, whether or not the foe was casting. */
export const SLOTH_HUNTERS_SHOT = payoffSignature({
  ...PLAIN_PAYOFF,
  arrow: { ...PLAIN, id: "ranger.sloth-hunters-shot", push: 0.8 },
  mark: "shade",
});
/** Marauder's Shot: the weight, six sparks a third longer, the shaft driven in, the push at 1. */
export const MARAUDERS_SHOT = payoffSignature({
  ...PLAIN_PAYOFF,
  arrow: {
    ...PLAIN,
    id: "ranger.marauders-shot",
    push: 1,
    spread: fan(WEIGHT_SPARKS, WEIGHT_APART),
    sparkReach: WEIGHT_REACH,
    showing: DRIVEN,
  },
});
/** Body Shot: the square, the sparks in a tight cone, the push at 0.8; the return at the bow on Energy. */
export const BODY_SHOT = payoffSignature({
  ...PLAIN_PAYOFF,
  arrow: {
    ...PLAIN,
    id: "ranger.body-shot",
    push: 0.8,
    spread: fan(4, SQUARE_APART),
    sparkReach: SQUARE_REACH,
  },
  returns: true,
});
/** Oath Shot: gold, the oath's band on the standing shaft, the push at 0.8. */
export const OATH_SHOT = payoffSignature({
  ...PLAIN_PAYOFF,
  arrow: { ...PLAIN, id: "ranger.oath-shot", elite: true, push: 0.8 },
  mark: "oath",
});
/** Zojun's Shot and Point Blank Shot: one look, the close, the sparks slapped wide, the push at 1. */
export const ZOJUNS_SHOT = payoffSignature({
  ...PLAIN_PAYOFF,
  arrow: {
    ...PLAIN,
    id: "ranger.zojuns-shot",
    push: 1,
    spread: fan(4, CLOSE_APART),
    sparkReach: CLOSE_REACH,
  },
});

export const STEEL_PAYOFFS_SIGNATURES: SignatureTable = {
  // Marksmanship and Expertise, the payoffs (#5506).
  "ranger.determined-shot": DETERMINED_SHOT,
  "ranger.keen-arrow": KEEN_ARROW,
  "ranger.prepared-shot": PREPARED_SHOT,
  "ranger.sloth-hunters-shot": SLOTH_HUNTERS_SHOT,
  "ranger.marauders-shot": MARAUDERS_SHOT,
  "ranger.body-shot": BODY_SHOT,
  "ranger.oath-shot": OATH_SHOT,
  "ranger.zojuns-shot": ZOJUNS_SHOT,
  "ranger.point-blank-shot": ZOJUNS_SHOT,
};
