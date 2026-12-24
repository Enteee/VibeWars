/**
 * The Warrior's board M, the steel and the clinch (#5649, epic #5273):
 * Distracting Blow and Distracting Strike's feint, Skull Crack, Wild Blow,
 * Symbolic Strike and Grapple, as the asset-designer's study draws them
 * (docs/art/5273-steel-brawl-study.md, #5637). 1M2 (#5650) adds its six: Frenzied Defense, Flurry, "For Great Justice!",
 * "Coward!", "You're All Alone!" and "On Your Knees!", J's, B's and L's marks
 * with a tenth guard and a seventh plate.
 *
 * Every look is board A's, E's or 1K2's, re-placed; the one new piece is
 * the feint's clamp, which moves A's parry out of every bar band: as drawn,
 * then mirrored across the Warrior's line of swing, then stepped down and up
 * the foe's rim, then squashed toward level about the cross, else left out.
 * The feint reads `interrupted` off every hit, never `struck`: a Distracting
 * hit has no damage. No amount drives a look.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { STANCE_BAND_OFFSET } from "./body-rings.js";
import { capped, none } from "./signature-kit.js";
import type { ImpactArt, ImpactFrame, Point, SignatureTable } from "./skill-signatures.js";
import {
  BLOW_SECONDS,
  blowAlpha,
  blowImpact,
  FALL_SECONDS,
  handBounds,
  paintParry,
  type ParryShape,
  parryShape,
  type Payoff,
  PLAIN,
  STAMP_SECONDS,
  strikeBounds,
  type Swing,
  swingOf,
} from "./steel-blows.js";
import {
  critOn,
  ownHit,
  paintClampedFall,
  paintPush,
  paintSelfFall,
  pushOf,
} from "./steel-footing.js";
import { wornGuard } from "./steel-blocks.js";
import { bandsOf, type Band } from "./steel-hammers.js";
import { heldStance, paintBreaker, throwOf } from "./steel-sweeps.js";
import { rally, sweep } from "./steel-shouts.js";
import { bark } from "./steel-signets.js";
import { steelStance } from "./steel-stances.js";
import { along, lerpPoint, overBand } from "./steel-vocab.js";

// --- The feint's clamp ----------------------------------------------------------------

/** The feint's steps off the foe's hand, u: down by up to 9, up the foe's rim by up to 24. */
const STEPS = [3, -3, 6, -6, 9, -9, -12, -15, -18, -21, -24] as const;
/** The feint's squashes toward level about the cross, after the full size. */
const FLATTENS = [1, 0.75, 0.55, 0.4] as const;

/** One place the feint may take: its squash, its step down the screen, u, and whether it is mirrored. */
export interface FeintTry {
  readonly squash: number;
  readonly step: number;
  readonly mirrored: boolean;
}

/** The study's `TRIES`, in order: as drawn, mirrored, then each squash's steps, plain then mirrored. */
export const TRIES: readonly FeintTry[] = [
  { squash: 1, step: 0, mirrored: false },
  { squash: 1, step: 0, mirrored: true },
  ...FLATTENS.flatMap((squash) =>
    STEPS.flatMap((step) => [false, true].map((mirrored) => ({ squash, step, mirrored }))),
  ),
];

/** How far round each point of the blades the bands are kept off, u (the study's 1.5 u). */
const FEINT_REACH = 1.5;
/** A's spark at the cross: its radius, and how many points round it are tried. */
const SPARK_RADIUS = 5;
const SPARK_POINTS = 8;
/** How many pieces each blade is tried along. */
const BLADE_PIECES = 8;

/** `p` mirrored across the line through `on` along the unit `way`. */
function mirror(p: Point, on: Point, way: Point): Point {
  const dx = p.x - on.x;
  const dy = p.y - on.y;
  const k = 2 * (dx * way.x + dy * way.y);
  return { x: on.x + k * way.x - dx, y: on.y + k * way.y - dy };
}

/** `shape` placed by `place`: mirrored across the Warrior's line through the hand, squashed about the cross, stepped. */
export function placeParry(shape: ParryShape, place: FeintTry, ours: Point): ParryShape {
  const at = (p: Point): Point => {
    const q = place.mirrored ? mirror(p, shape.hand, ours) : p;
    return { x: q.x, y: shape.cross.y + (q.y - shape.cross.y) * place.squash + place.step };
  };
  return {
    hand: at(shape.hand),
    wide: at(shape.wide),
    a: at(shape.a),
    b: at(shape.b),
    cross: at(shape.cross),
  };
}

/** Every point the band test tries for `shape`: along both blades, and round the spark at the cross. */
export function parryPoints(shape: ParryShape): Point[] {
  const points: Point[] = [];
  for (let index = 0; index <= BLADE_PIECES; index += 1) {
    const k = index / BLADE_PIECES;
    points.push(lerpPoint(shape.hand, shape.wide, k), lerpPoint(shape.a, shape.b, k));
  }
  for (let index = 0; index < SPARK_POINTS; index += 1) {
    const angle = (index * 2 * Math.PI) / SPARK_POINTS;
    points.push({
      x: shape.cross.x + Math.cos(angle) * SPARK_RADIUS,
      y: shape.cross.y + Math.sin(angle) * SPARK_RADIUS,
    });
  }
  return points;
}

/** Whether a mark of `FEINT_REACH` round `p` lies over any of `bands`' r+8 line. */
function overAnyBand(p: Point, bands: readonly Band[]): boolean {
  return bands.some((band) =>
    [-FEINT_REACH, FEINT_REACH].some((dx) => overBand({ x: p.x + dx, y: p.y - FEINT_REACH }, band)),
  );
}

/**
 * The feint's place on `swing`: A's parry at the first of `TRIES` whose
 * blades and spark clear the band of every hit in the frame and of the
 * Warrior; none if no try clears.
 */
export function feintOf(frame: ImpactFrame, swing: Swing): ParryShape | undefined {
  const shape = parryShape(swing);
  const ours = along(swing.centre, swing.chest);
  const bands = bandsOf(frame);
  for (const place of TRIES) {
    const placed = placeParry(shape, place, ours);
    if (!parryPoints(placed).some((p) => overAnyBand(p, bands))) {
      return placed;
    }
  }
  return undefined;
}

/** A's parry, clamped, when the hit cut a swing short: the feint's, and Skull Crack's. */
export const clampedParry: Payoff = (painter, frame, hit, swing) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  if (!hit.interrupted || alpha <= 0) {
    return;
  }
  const placed = feintOf(frame, swing);
  if (placed !== undefined) {
    paintParry(painter, placed, alpha);
  }
};

/**
 * The feint: the clamped parry alone, on every hit it cut short, read off
 * every hit, never `struck`; no edge, bite or stamp, whatever the damage.
 * An idle foe sends `interrupt-missed`, no hit, and nothing paints.
 */
const FEINT: ImpactArt = {
  life: () => BLOW_SECONDS,
  paintGround: none,
  paintAir(painter, frame) {
    for (const hit of frame.hits) {
      clampedParry(painter, frame, hit, swingOf(frame, hit));
    }
  },
  bounds: strikeBounds,
};

// --- The blows ------------------------------------------------------------------------

/** E's breaker on A's swing, when the blow took a stance (by its category): Whirling Axe's, thrown from the Warrior. */
const breakerOn: Payoff = (painter, frame, hit, swing) => {
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  if (alpha <= 0 || !heldStance(hit.removedIds)) {
    return;
  }
  const way = throwOf(swing.from, hit.at);
  paintBreaker(painter, frame, hit.at, ACTOR_RADIUS + STANCE_BAND_OFFSET, way, alpha);
};

/** Wild Blow's payoff: E's crit flash at A's bite, then E's breaker. */
const wildCrit = critOn(PLAIN);
const wild: Payoff = (painter, frame, hit, swing) => {
  wildCrit(painter, frame, hit, swing);
  breakerOn(painter, frame, hit, swing);
};

// --- The clinch -----------------------------------------------------------------------

/**
 * The clinch: 1K2's push from the hand onto the targeted foe only, without
 * the hairline; A's fall under every other fallen hit, and 1K2's self-fall
 * under the Warrior's own, all clamped, one strike. Nothing struck: no edge,
 * bite or stamp. The lost stance plays its own plain end.
 */
const CLINCH: ImpactArt = {
  life: (frame) => (frame.hits.some((hit) => hit.knocked) ? FALL_SECONDS : STAMP_SECONDS),
  paintGround(painter, frame) {
    for (const hit of frame.hits) {
      if (hit.knocked && !ownHit(frame, hit)) {
        paintClampedFall(painter, frame, hit.at, swingOf(frame, hit).from);
      }
    }
    paintSelfFall(painter, frame);
  },
  paintAir(painter, frame) {
    const alpha = blowAlpha(frame.age, frame.reducedMotion);
    const foe = frame.hits.find((hit) => hit.targeted && !ownHit(frame, hit));
    const push = alpha > 0 && foe !== undefined ? pushOf(frame, foe) : undefined;
    if (push !== undefined) {
      paintPush(painter, push, alpha, false);
    }
  },
  bounds: strikeBounds,
  casterBounds: handBounds,
  hitBounds: (at) => strikeBounds(at.x, at.y),
  emptyTarget: true,
};

// --- The six --------------------------------------------------------------------------

/** Distracting Blow and Distracting Strike (#5649): the feint, one look; the disable is the lock layer's. */
export const DISTRACTING_BLOW = capped({ impact: FEINT });

/** Skull Crack (#5649, elite): A's blow with the hairline, the bite at head height; the clamped parry when it cut. */
export const SKULL_CRACK = capped({
  impact: blowImpact({ edge: { elite: true }, bite: 1, stamp: 1, at: "head" }, clampedParry),
});

/** Wild Blow (#5649): A's plain blow, E's crit flash, and E's breaker when it took a stance. */
export const WILD_BLOW = capped({ impact: blowImpact(PLAIN, wild) });

/** Symbolic Strike (#5649): A's plain blow, one weight, whatever the signets. */
export const SYMBOLIC_STRIKE = capped({ impact: blowImpact(PLAIN) });

/** Grapple (#5649): the clinch. */
export const GRAPPLE = capped({ impact: CLINCH });

// --- The stance and the voice ---------------------------------------------------------

/** Frenzied Defense (#5650): J's guard with the swallowtail, J's flare on a block, no nicks. */
export const FRENZIED_DEFENSE = capped({ onBody: wornGuard("swallowtail") });

/** Flurry (#5650): B's plain tooth. */
export const FLURRY = capped({ onBody: steelStance({ teeth: "tooth", elite: false }) });

/** "For Great Justice!" (#5650): L's order bark and the crossed-blades plate. */
export const FOR_GREAT_JUSTICE = capped({ impact: bark("order"), onBody: rally("justice") });

/** "Coward!" (#5650, elite): the bark at the named foe with the hairline, and L's sweep under it when it fell. */
export const COWARD = capped({ impact: sweep(bark("take", true)) });

/** "You're All Alone!" (#5650, elite): the bark at the named foe; the Crippled and Weakness cues are the renderer's. */
export const YOURE_ALL_ALONE = capped({ impact: bark("take", true) });

/** "On Your Knees!" (#5650): the order bark along the facing, nothing more. */
export const ON_YOUR_KNEES = capped({ impact: bark("order") });

export const STEEL_BRAWL_SIGNATURES: SignatureTable = {
  // No attribute: the steel (#5649).
  "warrior.distracting-blow": DISTRACTING_BLOW,
  "warrior.distracting-strike": DISTRACTING_BLOW,
  "warrior.skull-crack": SKULL_CRACK,
  "warrior.wild-blow": WILD_BLOW,
  "warrior.symbolic-strike": SYMBOLIC_STRIKE,
  "warrior.grapple": GRAPPLE,
  // No attribute: the stance and the voice (#5650).
  "warrior.frenzied-defense": FRENZIED_DEFENSE,
  "warrior.flurry": FLURRY,
  "warrior.for-great-justice": FOR_GREAT_JUSTICE,
  "warrior.coward": COWARD,
  "warrior.youre-all-alone": YOURE_ALL_ALONE,
  "warrior.on-your-knees": ON_YOUR_KNEES,
};
