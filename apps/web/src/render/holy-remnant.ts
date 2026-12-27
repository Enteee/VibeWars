/**
 * The Holy remnant: the six cleanses with no attribute (#6112, ADR-0070),
 * Monk slice A of study #6104 (docs/art/5273-holy-remnant-study.md). The
 * remnant borrows, it does not invent: the wipe, the lift and the draw are
 * Protection's (holy-cleanse.ts), the two signets' sign over the hand is the
 * party board's (holy-party.ts), and Energy is the hand's, the vow board's
 * rule (holy-vow.ts).
 *
 * - **Remove Hex**, **Purge Conditions**, **Signet of Removal**: the lift,
 *   the wipe, or one of each.
 * - **Purge Signet**: both, and one mote leaving the Monk's hand when it
 *   paid, never a count.
 * - **Empathic Removal**: one of each and the pour, on the ally and the Monk.
 * - **Martyr**: one grey thread from each ally who lost something to the
 *   Monk, where what landed on them settles.
 *
 * Under reduced motion the hand mote stands at the hand for 300 ms, and
 * Martyr has no thread: its smudges are on the Monk at once, the givers'
 * half risen.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import { smudge, smudgeSlot } from "./holy-bond.js";
import {
  cleanse,
  draw,
  DRAW_FADE,
  DRAW_SECONDS,
  drawCasterBounds,
  LIFT_TO,
  liftInPlace,
  SMUDGE_MOST,
  upTo,
} from "./holy-cleanse.js";
import { SIGN_CAST } from "./holy-party.js";
import { HOLY_CAST } from "./holy-statuses.js";
import { casterVowBounds, HAND_MOTE_SECONDS, handMote } from "./holy-vow.js";
import { boundsAround, clamp01, easeOut, none } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/** How long what Martyr took stands on the Monk after the draw, then fades, s. */
const LANDED_SECONDS = 0.3;
const LANDED_FADE = 0.15;

/** What a cleanse paints round any one body it reached. */
function bodyBox(at: Point): Box {
  return boundsAround(at.x, at.y, ACTOR_RADIUS);
}

/** At most `most` of the hexes `hit` lost. */
function hexesUpTo(most: number): (hit: ImpactHit) => number {
  return (hit) => Math.min(hit.removedHexes, most);
}

/** At most `most` of the conditions `hit` lost, for a skill that takes hexes too. */
function conditionsUpTo(most: number): (hit: ImpactHit) => number {
  return (hit) => Math.min(hit.removed - hit.removedHexes, most);
}

/** Remove Hex (#6112): one pane off the right shoulder. */
export const REMOVE_HEX: SkillSignature = {
  cast: HOLY_CAST,
  impact: cleanse({ smudges: () => 0, panes: hexesUpTo(1) }),
};

/** Purge Conditions (#6112): one stroke over the whole shoulder, three smudges at most. */
export const PURGE_CONDITIONS: SkillSignature = {
  cast: HOLY_CAST,
  impact: cleanse({ smudges: upTo(SMUDGE_MOST) }),
};

/**
 * Signet of Removal (#6112, elite): the sign, then one lift and one wipe. On
 * an ally with no enchantment nothing is lost, so the sign is all there is.
 */
export const SIGNET_OF_REMOVAL: SkillSignature = {
  cast: SIGN_CAST,
  impact: cleanse({ smudges: conditionsUpTo(1), panes: hexesUpTo(1) }),
};

/** Purge Signet's land: everything wiped and lifted. */
const PURGE = cleanse({
  smudges: conditionsUpTo(SMUDGE_MOST),
  panes: hexesUpTo(SMUDGE_MOST),
});

/** Purge Signet (#6112): the sign, the wipe and the lift, and one mote off the Monk's hand when it paid. */
export const PURGE_SIGNET: SkillSignature = {
  cast: SIGN_CAST,
  impact: {
    ...PURGE,
    paintAir(painter, frame) {
      PURGE.paintAir(painter, frame);
      if (frame.casterLost && frame.caster !== undefined) {
        handMote(painter, frame.caster, frame.age / HAND_MOTE_SECONDS, true, frame.reducedMotion);
      }
    },
    casterBounds: casterVowBounds,
  },
};

/** Empathic Removal (#6112, elite): one of each and the pour, on the ally and on the Monk alike. */
export const EMPATHIC_REMOVAL: SkillSignature = {
  cast: HOLY_CAST,
  impact: {
    ...cleanse({ smudges: conditionsUpTo(1), panes: hexesUpTo(1) }),
    removalHits: true,
    hitBounds: bodyBox,
  },
};

// --- Martyr --------------------------------------------------------------------------

/** What landed on the Monk, in their own slots once the draw is over; at once under reduced motion. */
function paintLanded(painter: SignaturePainter, frame: ImpactFrame, tall: number): void {
  const since = frame.reducedMotion ? frame.age : frame.age - DRAW_SECONDS;
  if (frame.casterFeet === undefined || since < 0 || since >= LANDED_SECONDS) {
    return;
  }
  const lit = frame.reducedMotion
    ? 1
    : 1 - clamp01((since - (LANDED_SECONDS - LANDED_FADE)) / LANDED_FADE);
  const count = Math.min(frame.casterApplied.length, SMUDGE_MOST);
  for (let index = 0; index < count; index += 1) {
    const slot = smudgeSlot(frame.casterFeet, frame.radius, tall, index);
    smudge(painter, slot, frame.radius, 0, lit, frame.seed + index);
  }
}

const MARTYR_DRAW: ImpactArt = {
  life: () => DRAW_SECONDS + LANDED_SECONDS,
  removalHits: true,
  paintGround: none,
  paintAir(painter, frame) {
    const { age, casterFeet } = frame;
    // The Monk is a hit too when Burning lands on them, with nothing removed.
    const givers = frame.hits.filter((hit) => hit.removed > 0);
    for (const hit of givers) {
      if (casterFeet === undefined) {
        if (age < LIFT_TO) {
          liftInPlace(painter, frame, hit);
        }
      } else if (frame.reducedMotion) {
        if (age < DRAW_SECONDS) {
          liftInPlace(painter, frame, hit);
        }
      } else if (age < DRAW_SECONDS + DRAW_FADE) {
        const run = easeOut(clamp01(age / DRAW_SECONDS));
        const lit = 1 - clamp01((age - DRAW_SECONDS) / DRAW_FADE);
        draw(painter, frame, hit, { at: casterFeet, tall: hit.tall }, 1, run, lit);
      }
    }
    const [first] = givers;
    if (first !== undefined) {
      paintLanded(painter, frame, first.tall);
    }
  },
  bounds: boundsAround,
  hitBounds: bodyBox,
  casterBounds: drawCasterBounds,
};

/**
 * Martyr (#6112, elite): one grey thread from each ally who lost something,
 * its smudge travelling to the Monk; then as many as landed, three at most,
 * stand on the Monk's shoulder. With the Monk out of view they lift in place.
 */
export const MARTYR: SkillSignature = { cast: HOLY_CAST, impact: MARTYR_DRAW };

export const HOLY_REMNANT_SIGNATURES: SignatureTable = {
  // No attribute: the six cleanses (#6112).
  "monk.remove-hex": REMOVE_HEX,
  "monk.purge-conditions": PURGE_CONDITIONS,
  "monk.signet-of-removal": SIGNET_OF_REMOVAL,
  "monk.purge-signet": PURGE_SIGNET,
  "monk.empathic-removal": EMPATHIC_REMOVAL,
  "monk.martyr": MARTYR,
};
