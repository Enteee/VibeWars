/**
 * Board G, Hammer Mastery's standing blows (#5573) and smashes on the fallen (#5574, after
 * `docs/art/5273-steel-smashes-study.md`). Board F's smash on a standing foe,
 * with the payoffs boards A, E and F already own re-placed onto it; no new
 * mark:
 *
 * - **The smash and print**: F's, unchanged, once per struck hit, print 1 and
 *   stamp 1 on every row; A's gold hairline on Forceful Blow alone.
 * - **The wound at the print** (Fierce Blow, `applied` holding `deep-wound`):
 *   A's gash, unchanged in shape and colour, moved from the chest bite onto
 *   the head-print, along the smash's line.
 * - **The dulling** (Staggering Blow, Forceful Blow, `applied` holding
 *   `weakness`): F's three flakes off the foe's weapon hand.
 * - **The breaker** (Forceful Blow, a stance in `removedIds`): E's three arcs
 *   of the foe's pale band, thrown off its feet on the smash's far side.
 * - **The glint** (Auspicious Blow, the frame's `energy`): A's, at the
 *   Warrior's hand, the frame after.
 * - **The crit mark** (`hit.critical`): F's, at the print.
 *
 * The smashes on the fallen (Crushing Blow, Overbearing Smash, Belly Smash,
 * Pulverizing Smash, Renewing Smash) are the same smash, its aim following the
 * lying body by geometry; each payoff lands only on a fallen foe, so the
 * payoff is the read. G's own two looks:
 *
 * - **The ringing** (Overbearing Smash, `applied` holding `dazed`): three
 *   slivers in the renderer's Dazed colour thrown off the print along the blow,
 *   at most E's cap upward, each smaller and fainter, on a lit tail. Long and
 *   thin along the throw, never the cue's own four-point stars, so a fallen
 *   Dazed foe shows the strike that rang and the daze it left apart.
 * - **The dust** (Belly Smash): from the target's floor edge, a low chain of
 *   four tan puffs with a dark underside to each blinded neighbour's feet,
 *   drawn from `frame.hits`, bowed round any column it would cross.
 *
 * Mighty Blow and Mokele Smash are F's plain smash, Hammer Bash's. No amount
 * drives a look: the bonus damage, the adrenaline, the Energy gained and the
 * conditions' seconds are the catalog's, and "was weak" and the
 * unblockability are not on the frame.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { DUST_COLOUR, SPARK_COLOUR } from "./body-conditions.js";
import { STANCE_BAND_OFFSET } from "./body-rings.js";
import { clamp01 } from "./signature-kit.js";
import type {
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { BLOW_SECONDS, floorAlpha, paintGash, paintGlint, STAMP_SECONDS } from "./steel-blows.js";
import {
  bandsOf,
  hold,
  smashSignature,
  type Band,
  type FramePayoff,
  type SmashPayoff,
} from "./steel-hammers.js";
import { heldStance, paintBreaker, throwOf } from "./steel-sweeps.js";
import { along, CASTER_TALL, chestAt, overBand, step, stroke, turn } from "./steel-vocab.js";

/** How far A's glint reaches round the Warrior's hand: its star, px. */
const GLINT_REACH = 5;

/** The ringing's slivers: how far out along the throw, how far to the side of it, and their half-lengths, px. */
const SPARK_OUT = [6, 11, 16] as const;
const SPARK_SIDE = 3.2;
const SPARK_RADII = [3.2, 2.6, 2] as const;
/** Each spark's lit tail behind it: long and wide, px. */
const SPARK_TAIL = 4;
const SPARK_TAIL_WIDE = 0.9;
/** A sliver's half-width, of its half-length: a streak, not a star. */
const SLIVER_WIDE = 0.3;
/** How far out the slivers start, of their way, as they fly. */
const SPARK_FROM = 0.6;

/** The dust's dark underside, what keeps the tan puffs on a pale floor. */
export const DUST_SHADE = 0x5c5346;
/** The dust's four puffs: the first's and the growth to the last's radii across and up, px. */
const PUFFS = 4;
const PUFF_ACROSS = [2.6, 2.8] as const;
const PUFF_UP = [1.3, 1.1] as const;
/** How far out from each pair of feet the chain starts and ends: half a body, px. */
const DUST_OUT = ACTOR_RADIUS / 2;
/** How much the chain bows each try round a column it would cross, and the most, px. */
const DUST_BOW = 4;
const DUST_WIDEST = 60;
/** Each puff after the first rolls out this much later, s. */
const PUFF_STEP = 0.04;
/** The points round a puff's ellipse. */
const PUFF_SIDES = 12;

/** The wound at the print: A's gash centred on the head-print, along the smash, when it opened a Deep Wound. */
export const woundAtPrint: SmashPayoff = (painter, _frame, hit, landing, alpha) => {
  if (hit.applied.includes("deep-wound")) {
    paintGash(painter, landing.line.print, landing.way, alpha);
  }
};

/** The breaker on a smash: E's pieces of the foe's pale band, thrown along the smash's line, when it took a stance. */
export const smashBreaker: SmashPayoff = (painter, frame, hit, landing, alpha) => {
  if (heldStance(hit.removedIds)) {
    const way = throwOf(landing.line.own, landing.line.chest);
    paintBreaker(painter, frame, hit.at, ACTOR_RADIUS + STANCE_BAND_OFFSET, way, alpha);
  }
};

/**
 * The glint: A's, its hand held out of each struck body's band, as the smash
 * is, so a lying foe's low line keeps it. A body whose band the Warrior's own
 * chest is over, as a foe due south, is under the Warrior already.
 */
export const smashGlint: FramePayoff = (painter, frame) => {
  const hand = frame.caster;
  const feet = frame.casterFeet;
  if (hand === undefined || feet === undefined) {
    return;
  }
  const own = chestAt(feet, CASTER_TALL);
  const bands = frame.hits
    .map((hit) => ({ at: hit.at, tall: hit.tall, out: Math.sign(feet.x - hit.at.x) || 1 }))
    .filter((band) => !overBand(own, band));
  paintGlint(painter, { ...frame, caster: hold(hand, GLINT_REACH, bands) });
};

// --- Board G1, the standing blows -------------------------------------------------------

/** Staggering Blow: the plain smash, and the dulling when it made the foe Weak. */
export const STAGGERING_BLOW = smashSignature({ print: 1, stamp: 1, dulls: true });

/** Fierce Blow: the plain smash, and the wound at the print when it opened a Deep Wound. */
export const FIERCE_BLOW = smashSignature({ print: 1, stamp: 1 }, { hit: [woundAtPrint] });

/** Forceful Blow: the elite smash; the breaker when it took a stance, the dulling when it made the foe Weak. */
export const FORCEFUL_BLOW = smashSignature(
  { elite: true, print: 1, stamp: 1, dulls: true },
  { hit: [smashBreaker] },
);

/** Auspicious Blow: the plain smash, and the glint when it took Energy back. */
export const AUSPICIOUS_BLOW = smashSignature({ print: 1, stamp: 1 }, { frame: [smashGlint] });

/**
 * The ringing, when the smash Dazed the foe: three slivers thrown off the print
 * along the blow, at most E's cap upward, each smaller and fainter than the
 * last and a little to alternate sides, each with a lit tail behind it,
 * held out of every band as the print is.
 */
export const ringing: SmashPayoff = (painter, frame, hit, landing, alpha) => {
  if (hit.applied.includes("dazed")) {
    const way = throwOf(landing.line.own, landing.line.chest);
    paintRinging(painter, frame, landing.line.print, way, landing.line.bands, alpha);
  }
};

/**
 * The ringing's three slivers thrown from `at` along `way`, each held out of
 * `bands`: G's off the print, and Quivering Blade's off the slash's bite (#5589).
 */
export function paintRinging(
  painter: SignaturePainter,
  frame: ImpactFrame,
  at: Point,
  way: Point,
  bands: readonly Band[],
  alpha: number,
): void {
  const side = turn(way, Math.PI / 2);
  const flown = frame.reducedMotion
    ? 1
    : SPARK_FROM + (1 - SPARK_FROM) * clamp01(frame.age / BLOW_SECONDS);
  SPARK_OUT.forEach((out, index) => {
    const radius = SPARK_RADII[index] ?? 0;
    const thrown = step(step(at, way, out * flown), side, (index - 1) * SPARK_SIDE);
    const spark = hold(thrown, radius + SPARK_TAIL, bands);
    const tail = step(spark, way, -radius - SPARK_TAIL);
    stroke(painter, [tail, spark], SPARK_TAIL_WIDE, SPARK_COLOUR, (0.6 - 0.12 * index) * alpha);
    painter.fillStyle(SPARK_COLOUR, (1 - 0.2 * index) * alpha);
    painter.fillPoints(
      [
        step(spark, way, radius),
        step(spark, side, radius * SLIVER_WIDE),
        step(spark, way, -radius),
        step(spark, side, -radius * SLIVER_WIDE),
      ],
      true,
    );
  });
}

/** A puff of the dust: its centre and its radii across and up. */
interface Puff {
  readonly at: Point;
  readonly across: number;
  readonly up: number;
}

/** How the dust's chain bends: sideways by `bow` px, swung out to come in from the side or not. */
interface Bow {
  readonly bow: number;
  readonly swing: boolean;
}

/** The dust's four puffs from `from` to `to`, half a body out from each, bent by `bow` and `swing`. */
function chainOf(from: Point, to: Point, { bow, swing }: Bow): Puff[] {
  const way = along(from, to);
  const start = step(from, way, DUST_OUT);
  const end = step(to, way, -DUST_OUT);
  const side = turn(way, Math.PI / 2);
  return Array.from({ length: PUFFS }, (_, index) => {
    const k = index / (PUFFS - 1);
    const chord = { x: start.x + (end.x - start.x) * k, y: start.y + (end.y - start.y) * k };
    return {
      at: step(chord, side, bow * (swing ? k * (2 - k) : 4 * k * (1 - k))),
      across: PUFF_ACROSS[0] + PUFF_ACROSS[1] * k,
      up: PUFF_UP[0] + PUFF_UP[1] * k,
    };
  });
}

/**
 * How the dust's chain from the target's feet to a blinded neighbour's bends:
 * straight, else bowed sideways a step at a time until no puff reaches over a
 * band; every bow away from the Warrior first. Where its far end would lie in
 * the target's column, as a neighbour due north of a lying target asks, it
 * swings out and comes in to the neighbour's feet from the side. Straight when
 * nothing clears.
 */
export function bowOf(
  from: Point,
  to: Point,
  bands: readonly Band[],
  warrior: Point | undefined,
): Bow {
  const clear = (bend: Bow): boolean =>
    chainOf(from, to, bend).every((puff) =>
      [-puff.across, puff.across].every((dx) =>
        bands.every((band) => !overBand({ x: puff.at.x + dx, y: puff.at.y - puff.up }, band)),
      ),
    );
  const straight = { bow: 0, swing: false };
  if (clear(straight)) {
    return straight;
  }
  const way = along(from, to);
  const side = turn(way, Math.PI / 2);
  const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const away =
    warrior !== undefined && (warrior.x - mid.x) * side.x + (warrior.y - mid.y) * side.y > 0
      ? -1
      : 1;
  for (const swing of [false, true]) {
    for (const sign of [away, -away]) {
      for (let bow = DUST_BOW; bow <= DUST_WIDEST; bow += DUST_BOW) {
        const bend = { bow: sign * bow, swing };
        if (clear(bend)) {
          return bend;
        }
      }
    }
  }
  return straight;
}

/** The dust's chain from the target's feet to a blinded neighbour's, bent as `bowOf` settles it. */
export function dustOf(
  from: Point,
  to: Point,
  bands: readonly Band[],
  warrior: Point | undefined,
): Puff[] {
  return chainOf(from, to, bowOf(from, to, bands, warrior));
}

/** An ellipse round `at`, `across` by `up`. */
function ellipse(at: Point, across: number, up: number): Point[] {
  return Array.from({ length: PUFF_SIDES }, (_, index) => {
    const angle = (index / PUFF_SIDES) * 2 * Math.PI;
    return { x: at.x + Math.cos(angle) * across, y: at.y + Math.sin(angle) * up };
  });
}

/** One puff: its dark underside a little lower, then the tan, both thinning toward the neighbour. */
function paintPuff(painter: SignaturePainter, puff: Puff, k: number, alpha: number): void {
  painter.fillStyle(DUST_SHADE, (0.45 - 0.15 * k) * alpha);
  painter.fillPoints(
    ellipse({ x: puff.at.x, y: puff.at.y + puff.up * 0.45 }, puff.across, puff.up * 0.55),
    true,
  );
  painter.fillStyle(DUST_COLOUR, (0.88 - 0.4 * k) * alpha);
  painter.fillPoints(ellipse(puff.at, puff.across, puff.up), true);
}

/** The hits the dust runs to: every one off the target the splash made Blind. */
function blinded(hits: readonly ImpactHit[]): ImpactHit[] {
  return hits.filter((hit) => !hit.targeted && hit.applied.includes("blind"));
}

/**
 * Each blinded neighbour's bend, settled on the strike's first frame and kept
 * for its floor life, keyed on the neighbour's `applied`: the array its strike
 * message carries for it alone, the same every frame. The bodies move under
 * it; searching again each frame would cost a tenth of a frame's budget in an
 * 8v8 clump, and the chain would jump from side to side.
 */
const settled = new WeakMap<readonly string[], Bow>();

/**
 * The dust, on the floor: from the targeted hit to each blinded neighbour,
 * read off `frame.hits` itself, since a neighbour the hammer never touched has
 * no damage and no fall. Its puffs roll out toward the neighbour, all at once
 * when motion is reduced, and fade as a floor mark.
 */
export const dust: FramePayoff = (painter, frame) => {
  const target = frame.hits.find((hit) => hit.targeted);
  const alpha = floorAlpha(frame.age, STAMP_SECONDS, frame.reducedMotion);
  if (target === undefined || alpha <= 0) {
    return;
  }
  // A body whose line the target already lies over, as one due south of it,
  // the target hides; the chain leaves it out, as the smash does.
  const chest = chestAt(target.at, target.tall);
  const bands = bandsOf(frame).filter((band) => band.at === target.at || !overBand(chest, band));
  for (const hit of blinded(frame.hits)) {
    let bend = settled.get(hit.applied);
    if (bend === undefined) {
      bend = bowOf(target.at, hit.at, bands, frame.casterFeet);
      settled.set(hit.applied, bend);
    }
    chainOf(target.at, hit.at, bend).forEach((puff, index) => {
      if (frame.reducedMotion || frame.age >= index * PUFF_STEP) {
        paintPuff(painter, puff, index / (PUFFS - 1), alpha);
      }
    });
  }
};

// --- Board G2, the smashes on the fallen -------------------------------------------------

/** Crushing Blow: the smash on the fallen, and the wound at the print when it opened a Deep Wound. */
export const CRUSHING_BLOW = smashSignature({ print: 1, stamp: 1 }, { hit: [woundAtPrint] });

/** Overbearing Smash: the smash on the fallen, and the ringing when it Dazed the foe. */
export const OVERBEARING_SMASH = smashSignature({ print: 1, stamp: 1 }, { hit: [ringing] });

/** Belly Smash: the smash on the fallen target, and the dust to each neighbour it Blinded. */
export const BELLY_SMASH = smashSignature({ print: 1, stamp: 1 }, { ground: [dust] });

/** Pulverizing Smash: the smash on the fallen; the wound at the print, and the dulling when it made the foe Weak. */
export const PULVERIZING_SMASH = smashSignature(
  { print: 1, stamp: 1, dulls: true },
  { hit: [woundAtPrint] },
);

/** Renewing Smash: the smash on the fallen, and the glint when it took Energy back. */
export const RENEWING_SMASH = smashSignature({ print: 1, stamp: 1 }, { frame: [smashGlint] });

export const STEEL_SMASHES_SIGNATURES: SignatureTable = {
  // Hammer Mastery: the standing blows (#5573).
  "warrior.staggering-blow": STAGGERING_BLOW,
  "warrior.fierce-blow": FIERCE_BLOW,
  "warrior.forceful-blow": FORCEFUL_BLOW,
  "warrior.auspicious-blow": AUSPICIOUS_BLOW,
  // Hammer Mastery: the smashes on the fallen (#5574).
  "warrior.crushing-blow": CRUSHING_BLOW,
  "warrior.overbearing-smash": OVERBEARING_SMASH,
  "warrior.belly-smash": BELLY_SMASH,
  "warrior.pulverizing-smash": PULVERIZING_SMASH,
  "warrior.renewing-smash": RENEWING_SMASH,
};
