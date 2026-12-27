/**
 * The Holy remnant: the six cleanses with no attribute (#6112, ADR-0070),
 * the kept bonds and resurrections (#6122) and the Smiting rest (#6125), the
 * Monk slices of study #6104 (docs/art/5273-holy-remnant-study.md). The remnant borrows, it does
 * not invent: the wipe, the lift and the draw are Protection's
 * (holy-cleanse.ts), the two signets' sign over the hand, the vigil and the
 * rise are the party board's (holy-party.ts), the knot is the bond board's
 * (holy-bond.ts), and Energy is the hand's, the vow board's rule (holy-vow.ts).
 * The Smiting marks sit in the statuses board's five places (holy-statuses.ts):
 * the hand, the rim, the chest, over the head and the shoulder slot.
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
 * - **Judge's Insight**, **Holy Wrath**, **Judge's Intervention**,
 *   **Balthazar's Pendulum**: the blade hand, the wrath thorns, the tall pane
 *   and the pendulum, edged gold and timed; the last three answer a foe with
 *   the judgement ray. No worn mark flares when its trigger fires.
 * - **Defender's Zeal**: the zeal brand on the foe; its Energy is one mote
 *   into the Monk's hand.
 * - **Signet of Mystic Wrath**, **Signet of Rage**: the sign, then a thin ray
 *   for each enchantment on the Monk, or Smite's one.
 *
 * Under reduced motion the hand mote stands at the hand for 300 ms, and
 * Martyr has no thread: its smudges are on the Monk at once, the givers'
 * half risen. The pane is white and whole, then gone; the pendulum stands on
 * its far side.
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
import {
  beatFade,
  BRAND,
  BRAND_MOTES,
  brandAt,
  DISC,
  goldDisc,
  goldLine,
  goldShape,
  HAND_SIDE,
  HAND_UP,
  HOLY_CAST,
  JUDGE_HEIGHT,
  JUDGE_SECONDS,
  JUDGE_WIDTH,
  judgement,
  lastOf,
  MIRROR_UP,
  paintPane,
  paintSplinters,
  paintStain,
  paintThorns,
  paneOf,
  RIM_UP,
  THORN_PAST,
  timed,
} from "./holy-statuses.js";
import {
  flashRing,
  HOLY_CORE,
  HOLY_EDGE,
  HOLY_MOTE,
  holyRay,
  RAY_HEIGHT,
  rayBeat,
  SMITE,
} from "./holy-strikes.js";
import { casterVowBounds, HAND_MOTE_SECONDS, handMote } from "./holy-vow.js";
import {
  bodyBounds,
  boundsAround,
  capped,
  clamp01,
  easeOut,
  none,
  shoulder,
  upBody,
} from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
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

// --- The Smiting rest: the worn marks (#6125) ------------------------------------------

/** How far the blade stands off the hand's disc, px. */
const BLADE = 7;

/** The weapon hand, as Strength of Honor's. */
function handOf(frame: OnBodyFrame): Point {
  return upBody(frame, HAND_UP, HAND_SIDE);
}

/** Judge's Insight (#6125): a disc at the weapon hand and a blade of light off it. No swing tells it, so it never flares. */
export const JUDGES_INSIGHT: SkillSignature = {
  cast: HOLY_CAST,
  onBody: timed(
    none,
    (painter, frame, formed, alpha) => {
      const hand = handOf(frame);
      const size = frame.radius * DISC * formed;
      const tip = { x: hand.x, y: hand.y - size - BLADE * formed };
      goldLine(painter, [{ x: hand.x, y: hand.y - size * 0.6 }, tip], false, 1.6, alpha, true);
      goldDisc(painter, hand, size, alpha);
      painter.fillStyle(HOLY_CORE, alpha);
      painter.fillCircle(tip.x, tip.y, 0.8);
    },
    bodyBounds(HAND_SIDE + DISC, 9),
    0,
    handOf,
  ),
};

/** Holy Wrath's thorns: how many, at the diagonals, and how broad, rad half across. */
const WRATH_THORNS = 4;
const WRATH_SPREAD = 0.3;

/** Holy Wrath (#6125): four broad thorns; each attack it reflects drops the thin ray on the attacker. */
export const HOLY_WRATH: SkillSignature = capped({
  cast: HOLY_CAST,
  onBody: timed(
    (painter, frame, formed, alpha) => {
      paintThorns(painter, frame, formed, false, alpha, WRATH_THORNS, WRATH_SPREAD);
    },
    (painter, frame, formed, alpha) => {
      paintThorns(painter, frame, formed, true, alpha, WRATH_THORNS, WRATH_SPREAD);
    },
    bodyBounds(1.04, THORN_PAST + 2),
    BRAND_MOTES,
    (frame) => upBody(frame, RIM_UP),
  ),
  impact: judgement(JUDGE_WIDTH, 9),
});

/** The tall pane's half-width and half-height, radii: Reversal of Damage's stood on end. */
const PANE_WIDE = 0.25;
const PANE_TALL = 0.5;
/** How much of its end the pane stays white, and stands under reduced motion: 0.2 s and 0.3 s. */
const PANE_WHITE = 1 / 3;
const PANE_STILL = 0.5;

/** The tall pane, `formed` of its size. */
function tallPane(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const size = frame.radius * formed;
  paintPane(painter, frame, size * PANE_WIDE, size * PANE_TALL, formed, alpha);
}

/** The pane at its end: white and splintering when a blow, by skill or swing, took it; else it fades. */
function paneEnd(painter: SignaturePainter, frame: OnBodyFrame, t: number): void {
  if (frame.spentBy === null && !frame.endedBySwing) {
    tallPane(painter, lastOf(frame), 1, 1 - t);
    return;
  }
  const lit = frame.reducedMotion ? Number(t < PANE_STILL) : 1 - clamp01(t / PANE_WHITE);
  if (lit > 0) {
    const pane = paneOf(frame, frame.radius * PANE_WIDE, frame.radius * PANE_TALL);
    painter.fillStyle(HOLY_CORE, lit);
    painter.fillPoints(pane, true);
    goldLine(painter, pane, true, 0.8, lit);
  }
  if (!frame.reducedMotion) {
    paintSplinters(painter, frame, t);
  }
}

/** Judge's Intervention (#6125): a tall pane at the chest; the blow it negates splinters it and drops the ray on the attacker. */
export const JUDGES_INTERVENTION: SkillSignature = capped({
  cast: HOLY_CAST,
  onBody: timed(
    none,
    tallPane,
    bodyBounds(0.6, 6),
    0,
    (frame) => upBody(frame, MIRROR_UP),
    paneEnd,
  ),
  impact: judgement(JUDGE_WIDTH, 9),
});

/** The pendulum's pivot, body heights up; its bob, radii; its flare's glow, bobs across. */
const PIVOT_UP = 1.2;
const BOB = DISC;
const BOB_GLOW = 1.6;
/** From when in its end the turned pendulum fades, a share of it. */
const SWUNG = 0.6;

/** The pendulum let down `formed` of its rod, hung `over` of the way from the left shoulder to the right. */
function paintPendulum(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
  over = 0,
  flare = 0,
): void {
  const pivot = upBody(frame, PIVOT_UP);
  const right = shoulder(frame.at, frame.radius, frame.tall, 1);
  const rod = Math.hypot(right.x - pivot.x, right.y - pivot.y) * formed;
  const angle = Math.atan2(right.x - pivot.x, right.y - pivot.y) * (2 * over - 1);
  const bob = { x: pivot.x + Math.sin(angle) * rod, y: pivot.y + Math.cos(angle) * rod };
  const size = frame.radius * BOB * formed;
  goldLine(painter, [pivot, bob], false, 1, alpha);
  painter.fillStyle(HOLY_EDGE, alpha);
  painter.fillCircle(pivot.x, pivot.y, 1.4);
  goldDisc(painter, bob, size, alpha);
  if (flare > 0) {
    painter.fillStyle(HOLY_CORE, 0.35 * flare * alpha);
    painter.fillCircle(bob.x, bob.y, size * BOB_GLOW);
    painter.fillStyle(HOLY_CORE, 0.9 * flare * alpha);
    painter.fillCircle(bob.x, bob.y, size);
  }
}

/**
 * Balthazar's Pendulum (#6125, elite): a rod from over the head to a bob at
 * the left shoulder. Turning a knockdown it swings over to the right, white,
 * and the ray lands on the knocker; run out, it fades where it hangs.
 */
export const BALTHAZARS_PENDULUM: SkillSignature = capped({
  cast: HOLY_CAST,
  onBody: timed(
    none,
    paintPendulum,
    bodyBounds(1.05, 7),
    0,
    (frame) => upBody(frame, PIVOT_UP),
    (painter, frame, t) => {
      if (!frame.stoppedKnockdown) {
        paintPendulum(painter, frame, 1, 1 - t);
        return;
      }
      const alpha = 1 - clamp01((t - SWUNG) / (1 - SWUNG));
      paintPendulum(painter, frame, 1, alpha, frame.reducedMotion ? 1 : easeOut(t), 1);
    },
  ),
  impact: judgement(JUDGE_WIDTH, 9),
});

/** The zeal brand: a chevron pointing up, `size` px half across, and a still mote over it. */
function zealBrand(
  painter: SignaturePainter,
  at: Point,
  size: number,
  formed: number,
  alpha: number,
): void {
  const point = (x: number, y: number): Point => ({ x: at.x + x * size, y: at.y + y * size });
  const chevron = [
    point(-1, 0.5),
    point(0, -0.35),
    point(1, 0.5),
    point(1, 1),
    point(0, 0.2),
    point(-1, 1),
  ];
  goldShape(painter, chevron, alpha);
  const mote = point(0, -1.25);
  painter.fillStyle(HOLY_EDGE, 0.8 * alpha);
  painter.fillCircle(mote.x, mote.y, 1.8 * formed);
  painter.fillStyle(HOLY_MOTE, alpha);
  painter.fillCircle(mote.x, mote.y, 1.2 * formed);
}

/** Defender's Zeal (#6125, elite): the brand on the foe; each hit it lands drops one mote into the Monk's hand. */
export const DEFENDERS_ZEAL: SkillSignature = {
  cast: HOLY_CAST,
  onBody: timed(
    paintStain,
    (painter, frame, formed, alpha) => {
      zealBrand(painter, brandAt(frame), frame.radius * BRAND * formed, formed, alpha);
    },
    bodyBounds(1.05, 7),
    BRAND_MOTES,
    brandAt,
  ),
  impact: { ...handLand(false, (frame) => frame.energy), energyOnly: true },
};

// --- The Smiting rest: the two signets (#6125) -----------------------------------------

/** Mystic Wrath's rays: at most how many, and their fan's half-width at the feet, radii. */
const RAYS_MOST = 4;
const FAN = 0.5;
/** Smite's ray, px: the one that lands when the Monk is out of view. */
const LONE_WIDTH = 6;

/** Where `count` rays land: evenly across a shallow arc before the feet at `at`, `reach` px to each side. */
function fanAt(at: Point, count: number, reach: number): Point[] {
  return Array.from({ length: count }, (_, ray) => {
    const across = count === 1 ? 0 : (2 * ray) / (count - 1) - 1;
    return {
      x: at.x + across * reach,
      y: at.y + Math.sqrt(1 - across * across) * reach * POOL_FLAT,
    };
  });
}

/** Signet of Mystic Wrath (#6125): the sign, then a thin ray for each enchantment on the Monk, four at most. */
export const SIGNET_OF_MYSTIC_WRATH: SkillSignature = capped({
  cast: SIGN_CAST,
  impact: {
    life: () => JUDGE_SECONDS,
    paintGround(painter, frame) {
      for (const hit of struck(frame)) {
        flashRing(painter, hit.at, 9, 0.8 * beatFade(frame));
      }
    },
    paintAir(painter, frame) {
      for (const hit of struck(frame)) {
        if (frame.casterEnchantments === 0) {
          holyRay(painter, hit.at, LONE_WIDTH, RAY_HEIGHT, rayBeat(frame));
          continue;
        }
        const count = Math.min(RAYS_MOST, frame.casterEnchantments);
        for (const at of fanAt(hit.at, count, frame.radius * FAN)) {
          holyRay(painter, at, JUDGE_WIDTH, JUDGE_HEIGHT, rayBeat(frame));
        }
      }
    },
    bounds: boundsAround,
  },
});

/** The bodies a signet hurt. */
function struck(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.damage >= 1);
}

/** Signet of Rage (#6125): the sign, then Smite's ray. */
export const SIGNET_OF_RAGE: SkillSignature = { ...SMITE, cast: SIGN_CAST };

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
  // The Smiting rest (#6125).
  "monk.judges-insight": JUDGES_INSIGHT,
  "monk.holy-wrath": HOLY_WRATH,
  "monk.judges-intervention": JUDGES_INTERVENTION,
  "monk.defenders-zeal": DEFENDERS_ZEAL,
  "monk.balthazars-pendulum": BALTHAZARS_PENDULUM,
  "monk.signet-of-mystic-wrath": SIGNET_OF_MYSTIC_WRATH,
  "monk.signet-of-rage": SIGNET_OF_RAGE,
};
