/**
 * The Holy remnant: the six cleanses with no attribute (#6112, ADR-0070) and
 * the kept bonds and resurrections (#6122), Monk slices A and B of study
 * #6104 (docs/art/5273-holy-remnant-study.md). The remnant borrows, it does
 * not invent: the wipe, the lift and the draw are Protection's
 * (holy-cleanse.ts), the two signets' sign over the hand, the vigil and the
 * rise are the party board's (holy-party.ts), the knot is the bond board's
 * (holy-bond.ts), and Energy is the hand's, the vow board's rule (holy-vow.ts).
 *
 * - **Remove Hex**, **Purge Conditions**, **Signet of Removal**: the lift,
 *   the wipe, or one of each.
 * - **Purge Signet**: both, and one mote leaving the Monk's hand when it
 *   paid, never a count.
 * - **Empathic Removal**: one of each and the pour, on the ally and the Monk.
 * - **Martyr**: one grey thread from each ally who lost something to the
 *   Monk, where what landed on them settles.
 * - **Holy Veil**, **Essence Bond**, **Succor**: the knot while kept. The
 *   veil lifts one pane as it drops; the bonds' Energy is one mote into the
 *   Monk's hand, or off it.
 * - **Resurrect**, **Light of Dwayna**, **Vengeance**: the vigil and the
 *   rise; Vengeance leaves its pool under the body, running dry.
 *
 * Under reduced motion the hand mote stands at the hand for 300 ms, and
 * Martyr has no thread: its smudges are on the Monk at once, the givers'
 * half risen.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import { KEPT_KNOT, smudge, smudgeSlot } from "./holy-bond.js";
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
import { layPool } from "./holy-mend.js";
import { rising, SIGN_CAST, VIGIL_CAST, VIGIL_POOL } from "./holy-party.js";
import { HOLY_CAST } from "./holy-statuses.js";
import { HOLY_EDGE } from "./holy-strikes.js";
import { casterVowBounds, HAND_MOTE_SECONDS, handMote } from "./holy-vow.js";
import { bodyBounds, boundsAround, clamp01, easeOut, none } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { ellipse } from "./water-strikes.js";

/** How long what Martyr took stands on the Monk after the draw, then fades, s. */
const LANDED_SECONDS = 0.3;
const LANDED_FADE = 0.15;

/** What Vengeance's pool is wide as it runs dry, px: the body's rim, where the drain still shows. */
export const POOL_RIM = 11;
/** The line round Vengeance's pool, px: its drain on ground as pale as the glow. */
const POOL_EDGE = 0.8;
/** How flat that pool lies: the vigil's. */
const POOL_FLAT = 0.5;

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

// --- The kept bonds (#6122) ------------------------------------------------------------

/**
 * Holy Veil (#6122, maintained): the knot while kept. Its trigger as it ends
 * lifts one pane, on a bearer that lost a hex; nothing for its own expiry.
 */
export const HOLY_VEIL: SkillSignature = {
  cast: HOLY_CAST,
  onBody: KEPT_KNOT,
  impact: cleanse({ smudges: () => 0, panes: hexesUpTo(1) }),
};

/**
 * One mote at the Monk's hand on a trigger that `moved` their Energy: into it,
 * or, `lost`, off it. The enchantment's own cast has a hit, and draws none.
 */
function handLand(lost: boolean, moved: (frame: ImpactFrame) => boolean): ImpactArt {
  return {
    life: () => HAND_MOTE_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.hits.length === 0 && moved(frame) && frame.caster !== undefined) {
        handMote(painter, frame.caster, frame.age / HAND_MOTE_SECONDS, lost, frame.reducedMotion);
      }
    },
    bounds: boundsAround,
    casterBounds: casterVowBounds,
  };
}

/** Essence Bond (#6122, maintained): the knot; each blow that pays the Monk drops one mote into their hand. */
export const ESSENCE_BOND: SkillSignature = {
  cast: HOLY_CAST,
  onBody: KEPT_KNOT,
  impact: { ...handLand(false, (frame) => frame.energy), energyOnly: true },
};

/** Succor (#6122, maintained): the knot; each spell the ally casts lifts one mote off the Monk's hand. */
export const SUCCOR: SkillSignature = {
  cast: HOLY_CAST,
  onBody: KEPT_KNOT,
  impact: { ...handLand(true, (frame) => frame.casterLost), casterLostOnly: true },
};

// --- The resurrections (#6122) ---------------------------------------------------------

const RISE = rising();

/** Resurrect (#6122): the vigil, then the rise on the raised body. */
export const RESURRECT: SkillSignature = { cast: VIGIL_CAST, impact: RISE };

/** Light of Dwayna (#6122): one vigil, then the rise on every body it raised, each boxed on its own. */
export const LIGHT_OF_DWAYNA: SkillSignature = {
  cast: VIGIL_CAST,
  impact: { ...RISE, hitBounds: (at) => RISE.bounds(at.x, at.y, 0) },
};

/**
 * Vengeance's pool (#6122): the vigil's, left under the raised body and
 * narrowing to the body's rim as its time runs out. The death is the renderer's.
 */
const VENGEANCE_POOL: OnBodyArt = {
  paintUnder(painter, { at, clock, startedAt, endsAt }) {
    if (startedAt === null || endsAt === null || clock >= endsAt) {
      return;
    }
    const left = 1 - clamp01((clock - startedAt) / (endsAt - startedAt));
    const across = POOL_RIM + VIGIL_POOL * left;
    layPool(painter, at, across, POOL_FLAT, 1);
    painter.lineStyle(POOL_EDGE, HOLY_EDGE, 0.8);
    painter.strokePoints(ellipse(at, across, POOL_FLAT), true);
  },
  paintOver: none,
  // layPool's outer ellipse is a quarter wider than the pool.
  bounds: bodyBounds(0, 1.25 * (POOL_RIM + VIGIL_POOL)),
};

/** Vengeance (#6122): the vigil and the rise, then the pool kept until it runs dry. */
export const VENGEANCE: SkillSignature = {
  cast: VIGIL_CAST,
  impact: RISE,
  onBody: VENGEANCE_POOL,
};

export const HOLY_REMNANT_SIGNATURES: SignatureTable = {
  // No attribute: the six cleanses (#6112).
  "monk.remove-hex": REMOVE_HEX,
  "monk.purge-conditions": PURGE_CONDITIONS,
  "monk.signet-of-removal": SIGNET_OF_REMOVAL,
  "monk.purge-signet": PURGE_SIGNET,
  "monk.empathic-removal": EMPATHIC_REMOVAL,
  "monk.martyr": MARTYR,
  // The kept bonds and the resurrections (#6122).
  "monk.holy-veil": HOLY_VEIL,
  "monk.essence-bond": ESSENCE_BOND,
  "monk.succor": SUCCOR,
  "monk.vengeance": VENGEANCE,
  "monk.resurrect": RESURRECT,
  "monk.light-of-dwayna": LIGHT_OF_DWAYNA,
};
