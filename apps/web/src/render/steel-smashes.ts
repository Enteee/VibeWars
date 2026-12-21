/**
 * Board G, Hammer Mastery's standing blows (#5573, after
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
 * Mighty Blow and Mokele Smash are F's plain smash, Hammer Bash's. No amount
 * drives a look: the bonus damage, the adrenaline, the Energy gained and the
 * conditions' seconds are the catalog's, and "was weak" and the
 * unblockability are not on the frame.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { STANCE_BAND_OFFSET } from "./body-rings.js";
import { paintGash, paintGlint } from "./steel-blows.js";
import {
  hold,
  overBand,
  smashSignature,
  type FramePayoff,
  type SmashPayoff,
} from "./steel-hammers.js";
import { heldStance, paintBreaker, throwOf } from "./steel-sweeps.js";
import { CASTER_TALL, chestAt } from "./steel-vocab.js";

/** How far A's glint reaches round the Warrior's hand: its star, px. */
const GLINT_REACH = 5;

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
