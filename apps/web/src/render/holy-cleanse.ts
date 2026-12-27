/**
 * Protection Prayers' cleanses, pacts and Rebirth (#5395, ADR-0070), Monk
 * slice 4, board C of #5273 (docs/art/5273-holy-cleanse-study.md), beside
 * board B's bonds (holy-bond.ts) and the party board (holy-party.ts).
 * Smiting removes by burning; Protection removes by **wiping**: the palm's
 * **stroke**, a soft gold-white arc at r+1 sweeping over the left shoulder,
 * and under it board B's smudge lift. The heal after a wipe is #5368's pour,
 * sized by the ladder and nothing else. The **ember** is Burning's smudge
 * with an orange heart, the **draw** Draw Conditions' grey thread from the
 * ally's shoulder to the Monk's. A hex leaves upward off the right shoulder
 * as the **pale lift** or the **gilding**, and Convert Hexes leaves a
 * **tile** inside the rim. A pact is the **binding** round a foe's weapon
 * hand, and its end the **snap**. Amity's land is the **adjacent ring**,
 * Rebirth's #5383's vigil, rise and hollow.
 *
 * A wipe's stroke runs 0–0.3 s and its lift 0.1–0.45 s; a pour after it
 * starts at 0.3 s and runs #5368's 0.6 s. A hit with nothing removed and
 * nothing healed paints nothing. Every worn mark stays inside r+6. Under
 * reduced motion the stroke stands at full over a clear shoulder, the thread
 * stands for 300 ms, the gilding is the disc at rest, the snap is two arcs
 * standing apart, and pour and bloom stand 0.6 s.
 */

import { AREA_ADJACENT, AREA_EARSHOT } from "@vibewars/game-core";
import type { Box } from "./graphics-cull.js";
import { HUSH, HUSH_DARK, liftSmudges, SMUDGE, smudge, smudgeSlot } from "./holy-bond.js";
import { arcOf, END_SECONDS, GUARD_BOUNDS, rimAt, softLine, type Ring } from "./holy-guard.js";
import { bloom, HEAL_SECONDS, palmFlash, paneAt, plainHeal } from "./holy-mend.js";
import {
  casterHollow,
  reachedAt,
  rising,
  spill,
  SPILL_SECONDS,
  spillBounds,
  spillLight,
  spillRun,
  VIGIL_CAST,
} from "./holy-party.js";
import { HAND_UP, HOLY_CAST } from "./holy-statuses.js";
import { HOLY_CORE, HOLY_GOLD } from "./holy-strikes.js";
import { answerBloom } from "./holy-worn.js";
import { boundsAround, chestOf, clamp01, easeOut, holds, none, shoulder } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { ellipse } from "./water-strikes.js";

/** A degree, rad. */
const DEGREE = Math.PI / 180;

/** The stroke: off the top over the left shoulder, rad, out past the rim, px, and its width, px. */
const STROKE_FROM = 22 * DEGREE;
const STROKE_TO = 83 * DEGREE;
const STROKE_OUT = 1;
const STROKE_WIDTH = 2.2;
/** Where the stroke's circle sits from the first smudge: in and down, radii (the study's slot). */
const STROKE_IN = 0.55;
const STROKE_DOWN = 0.75;
/** The wipe's beats, s: the stroke across, then fading; the lift's start and end; the pour's start. */
const STROKE_SECONDS = 0.3;
const STROKE_FADE = 0.2;
const LIFT_FROM = 0.1;
export const LIFT_TO = 0.45;
const POUR_FROM = 0.3;
/** How long a cleanse plays on its body: the wipe and the pour after it. */
export const WIPE_SECONDS = POUR_FROM + HEAL_SECONDS;
/** The most smudges or panes that leave one body: the slots inside r+6. */
export const SMUDGE_MOST = 3;
/** A hex pane's lift: how high, radii, the next one's step out and up, radii, and the gilding's disc, radii. */
const PANE_RISE = 0.5;
const PANE_STEP_OUT = 0.26;
const PANE_STEP_UP = 0.1;
export const GILD = 0.38;
const GILD_HEART = 0.14;
/** The draw: how long the smudges travel and the thread then fades, s; its sag, radii, and its motes. */
export const DRAW_SECONDS = 0.3;
export const DRAW_FADE = 0.15;
const DRAW_SAG = 0.35;
const DRAW_WIDTH = 0.8;
const DRAW_MOTES = 5;
/** How far round the Monk's hand the thread's end, its smudge slots and the bloom may sit, px (#5403). */
const DRAW_HAND_REACH = 36;
/** The tile: off the top, rad, inside the rim, px, and its side, px. */
const TILE_AT = 25 * DEGREE;
const TILE_IN = 1.5;
export const TILE = 3;
/** The binding: out and down from the body to the weapon hand, radii; the ring, the hand and its point, radii. */
const HAND_OUT = 0.85;
const HAND_DOWN = 0.1;
export const BINDING = 0.32;
const BINDING_WIDTH = 1.2;
const BOUND_HAND = 0.17;
const BOUND_POINT = 0.08;
/** The snap: how long, s, and how far its two arcs fly, radii. */
export const SNAP_SECONDS = 0.3;
const SNAP_FLY = 0.4;
/** The adjacent ring: out by 0.3 s, gone by 0.5 s; its width, px, and how flat it lies. */
const RING_OUT = 0.3;
export const RING_SECONDS = 0.5;
const RING_WIDTH = 1.6;
const FLAT = 0.5;
/** Rebirth's rise: a narrower column than Restore Life's, px, and how far from it the Monk's hollow may be, px. */
const REBIRTH_COLUMN = 10;
const REBIRTH_REACH = 60;

/** The heal after a wipe: #5368's plain heal, 0.3 s late. */
const HEAL = plainHeal(POUR_FROM);

/** `frame` `delay` s later: a beat that starts when something reaches the body. */
function later(frame: ImpactFrame, delay: number): ImpactFrame {
  return frame.reducedMotion || delay <= 0 ? frame : { ...frame, age: frame.age - delay };
}

/** Whether a cleanse did nothing to `hit`: nothing removed and nothing healed. */
function untouched(hit: ImpactHit): boolean {
  return hit.removed === 0 && hit.healed === 0;
}

// --- The wipe ----------------------------------------------------------------------

/** The stroke's circle on `hit`: its first smudge sits inside it, as the study's slot sits in the body. */
function strokeRing(frame: ImpactFrame, hit: ImpactHit): Ring {
  const r = frame.radius;
  const slot = smudgeSlot(hit.at, r, hit.tall, 0);
  return { at: { x: slot.x + r * STROKE_IN, y: slot.y + r * STROKE_DOWN }, radius: r };
}

/** The stroke `on` 0..1 across the left shoulder, `lit` 0..1. */
function stroke(painter: SignaturePainter, ring: Ring, on: number, lit: number): void {
  if (on <= 0 || lit <= 0) {
    return;
  }
  const to = STROKE_FROM + (STROKE_TO - STROKE_FROM) * on;
  softLine(
    painter,
    arcOf(ring, ring.radius + STROKE_OUT, -to, -STROKE_FROM),
    false,
    STROKE_WIDTH,
    (0.6 + 0.4 * on) * lit,
  );
}

/**
 * The wipe on `hit`: the stroke over the left shoulder, and under it `count`
 * smudges lifting, the first the ember when `ember`. Under reduced motion
 * the stroke stands at full over a shoulder already clear.
 */
export function wipe(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  count: number,
  ember: boolean,
): void {
  const { age } = frame;
  if (count <= 0 || age < 0) {
    return;
  }
  const ring = strokeRing(frame, hit);
  if (frame.reducedMotion) {
    stroke(painter, ring, 1, age < LIFT_TO ? 1 : 0);
    return;
  }
  stroke(
    painter,
    ring,
    clamp01(age / STROKE_SECONDS),
    1 - clamp01((age - STROKE_SECONDS) / STROKE_FADE),
  );
  if (age < LIFT_TO) {
    const k = clamp01((age - LIFT_FROM) / (LIFT_TO - LIFT_FROM));
    liftSmudges(painter, frame, hit, Math.min(count, SMUDGE_MOST), k, ember);
  }
}

// --- Hexes ---------------------------------------------------------------------------

/**
 * `count` hex panes leaving `hit`'s right shoulder over the lift's beat: each
 * rises half a radius and thins (the pale lift), or turns into a gold disc
 * with a white heart as it rises (the gilding). Under reduced motion the pale
 * pane stands half risen and the gilding is the disc at rest.
 */
export function liftPanes(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  count: number,
  gild: boolean,
): void {
  const { age } = frame;
  if (count <= 0 || age >= LIFT_TO) {
    return;
  }
  const r = frame.radius;
  const on = frame.reducedMotion
    ? gild
      ? 0
      : 0.5
    : clamp01((age - LIFT_FROM) / (LIFT_TO - LIFT_FROM));
  const base = shoulder(hit.at, r, hit.tall, 1);
  for (let index = 0; index < Math.min(count, SMUDGE_MOST); index += 1) {
    const at = {
      x: base.x + r * PANE_STEP_OUT * index,
      y: base.y - r * PANE_STEP_UP * index - r * PANE_RISE * on,
    };
    if (!gild || !frame.reducedMotion) {
      paneAt(painter, at, r, 1 - on * 0.7);
    }
    if (gild) {
      const shown = frame.reducedMotion ? 1 : on;
      painter.fillStyle(HOLY_GOLD, 0.85 * shown * (1 - on * 0.4));
      painter.fillCircle(at.x, at.y, r * GILD);
      painter.fillStyle(HOLY_CORE, 0.9 * shown * (1 - on * 0.4));
      painter.fillCircle(at.x, at.y, r * GILD_HEART);
    }
  }
}

/** The tile: a deeper-gold square inside the rim 25° right of the top, turned to it, a white point in it. */
function paintTile(painter: SignaturePainter, body: Ring, lit: number): void {
  const c = rimAt(body, body.radius - TILE_IN, TILE_AT);
  const half = TILE / 2;
  const along = { x: Math.cos(TILE_AT), y: Math.sin(TILE_AT) };
  const across = { x: -along.y, y: along.x };
  const corner = (a: number, b: number): Point => ({
    x: c.x + (along.x * a + across.x * b) * half,
    y: c.y + (along.y * a + across.y * b) * half,
  });
  painter.fillStyle(HOLY_GOLD, 0.95 * lit);
  painter.fillPoints([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], true);
  painter.fillStyle(HOLY_CORE, 0.9 * lit);
  painter.fillCircle(c.x, c.y, 0.8);
}

// --- The cleanses --------------------------------------------------------------------

/** What a cleanse does to a body: how many smudges it wipes and panes it lifts, and how. */
export interface Cleanse {
  readonly smudges: (hit: ImpactHit) => number;
  readonly panes?: (hit: ImpactHit) => number;
  /** Whether its panes gild: on a body it marked (Convert Hexes). */
  readonly gild?: boolean;
  /** Whether its first smudge is the ember. */
  readonly ember?: boolean;
  /** Whether the palm flashes first: a touch. */
  readonly palm?: boolean;
}

/** One cleanse's wipe, panes and pour on `hit`. */
function cleanseHit(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  index: number,
  look: Cleanse,
): void {
  if (frame.age < 0 || frame.age >= WIPE_SECONDS) {
    return;
  }
  if (look.palm === true) {
    palmFlash(painter, frame, hit);
  }
  wipe(painter, frame, hit, look.smudges(hit), look.ember === true);
  liftPanes(painter, frame, hit, look.panes?.(hit) ?? 0, look.gild === true && hit.marked);
  if (hit.healed > 0) {
    HEAL.air(painter, frame, hit, index);
  }
}

/** A single-target cleanse's impact: the wipe and the pour on its target, the target landed when stripped only: the Monk too, who is no `emptyTarget` (#6112). */
export function cleanse(look: Cleanse): ImpactArt {
  return {
    life: () => WIPE_SECONDS,
    emptyTarget: true,
    removalHits: true,
    paintGround(painter, frame) {
      if (frame.age >= WIPE_SECONDS) {
        return;
      }
      for (const hit of frame.hits) {
        if (hit.healed > 0) {
          HEAL.ground(painter, frame, hit);
        }
      }
    },
    paintAir(painter, frame) {
      for (const [index, hit] of frame.hits.entries()) {
        if (!untouched(hit)) {
          cleanseHit(painter, frame, hit, index, look);
        }
      }
    },
    bounds: boundsAround,
  };
}

/** At most `most` of the conditions `hit` lost. */
export function upTo(most: number): (hit: ImpactHit) => number {
  return (hit) => Math.min(hit.removed, most);
}

/** Mend Condition (#5395): one smudge wiped, then the pour when it healed; neither, nothing. */
export const MEND_CONDITION: SkillSignature = {
  cast: HOLY_CAST,
  impact: cleanse({ smudges: upTo(1) }),
};

/** Mend Ailment (#5395): one smudge wiped, the pour for what is left; on the last, the wipe alone. */
export const MEND_AILMENT: SkillSignature = {
  cast: HOLY_CAST,
  impact: cleanse({ smudges: upTo(1) }),
};

/** Dismiss Condition (#5395): the wipe and the pour, each on its own; enchanted and clean, the pour alone. */
export const DISMISS_CONDITION: SkillSignature = {
  cast: HOLY_CAST,
  impact: cleanse({ smudges: upTo(1) }),
};

/** Mending Touch (#5395): Healing Touch's palm flash, one stroke over two smudges at most, then the pour. */
export const MENDING_TOUCH: SkillSignature = {
  cast: HOLY_CAST,
  impact: cleanse({ smudges: upTo(2), palm: true }),
};

/** Restore Condition (#5395, elite): one stroke over the whole shoulder, three at most, then the pour. */
export const RESTORE_CONDITION: SkillSignature = {
  cast: HOLY_CAST,
  impact: cleanse({ smudges: upTo(SMUDGE_MOST) }),
};

/** Convert Hexes' tile, worn: one, as the client does not know how many Necromancer hexes it took. */
const TILE_WORN: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    if (holds(frame)) {
      paintTile(painter, frame, 1);
    }
  },
  bounds: GUARD_BOUNDS,
  end: {
    seconds: END_SECONDS,
    paint(painter, frame, t) {
      if (!frame.reducedMotion) {
        paintTile(painter, frame, 1 - t);
      }
    },
  },
};

/**
 * Convert Hexes (#5395): the panes it took leave the right shoulder, gilding
 * on the body its armor went on and lifting pale where none did; the tile
 * worn inside the rim, and the plain fade at its end.
 */
export const CONVERT_HEXES: SkillSignature = {
  cast: HOLY_CAST,
  impact: cleanse({ smudges: () => 0, panes: upTo(SMUDGE_MOST), gild: true }),
  onBody: TILE_WORN,
};

/** Divert Hexes (#5395, elite): the hexes lift pale on the right as its conditions wipe on the left, then the pour. */
export const DIVERT_HEXES: SkillSignature = {
  cast: HOLY_CAST,
  impact: cleanse({
    smudges: (hit) => Math.min(hit.removed - hit.removedHexes, SMUDGE_MOST),
    panes: (hit) => hit.removedHexes,
  }),
};

// --- Extinguish ----------------------------------------------------------------------

/** Where a party skill starts: the Monk's feet, or the strike's own place once the Monk is gone. */
function feetOf(frame: ImpactFrame): Point {
  return frame.casterFeet ?? frame.at;
}

/** Extinguish's look on each body: its Burning wiped, the ember, and the pour. */
const EMBER_WIPE: Cleanse = { smudges: upTo(SMUDGE_MOST), ember: true };

/**
 * Extinguish (#5395): #5383's spill to earshot from the Monk's feet, and on
 * each body it healed, as the band reaches it, the wipe with the ember and
 * then the pour. A party with no Burning gets the spill alone.
 */
export const EXTINGUISH: SkillSignature = {
  cast: HOLY_CAST,
  impact: {
    life: (frame) =>
      Math.max(
        SPILL_SECONDS,
        ...frame.hits.map((hit) => reachedAt(feetOf(frame), hit.at, AREA_EARSHOT) + WIPE_SECONDS),
      ),
    paintGround(painter, frame) {
      const origin = feetOf(frame);
      spill(painter, origin, AREA_EARSHOT, spillRun(frame), spillLight(frame));
      for (const hit of frame.hits) {
        const late = later(frame, reachedAt(origin, hit.at, AREA_EARSHOT));
        if (hit.healed > 0 && late.age >= 0 && late.age < WIPE_SECONDS) {
          HEAL.ground(painter, late, hit);
        }
      }
    },
    paintAir(painter, frame) {
      const origin = feetOf(frame);
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.healed > 0) {
          const late = later(frame, reachedAt(origin, hit.at, AREA_EARSHOT));
          cleanseHit(painter, late, hit, index, EMBER_WIPE);
        }
      }
    },
    // The strike stands on its first body, up to earshot from the Monk the spill runs from.
    bounds: spillBounds(2 * AREA_EARSHOT),
  },
};

// --- Draw Conditions -----------------------------------------------------------------

/** A point `t` 0..1 along the sagging thread from `from` to `to`. */
function along(from: Point, to: Point, t: number, sag: number): Point {
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t + Math.sin(t * Math.PI) * sag,
  };
}

/**
 * The draw from `ally` to the Monk at `feet`: for each of `count` smudges,
 * the sagging grey thread between their slots, five grey motes trailing its
 * head, and the smudge itself travelling, `run` 0..1, `lit` 0..1 as the
 * thread fades. Past the run the smudges sit on the Monk.
 */
export function draw(
  painter: SignaturePainter,
  frame: ImpactFrame,
  ally: ImpactHit,
  monk: { readonly at: Point; readonly tall: number },
  count: number,
  run: number,
  lit: number,
): void {
  const r = frame.radius;
  const sag = r * DRAW_SAG;
  for (let index = 0; index < Math.min(count, SMUDGE_MOST); index += 1) {
    const from = smudgeSlot(ally.at, r, ally.tall, index);
    const to = smudgeSlot(monk.at, r, monk.tall, index);
    const thread = Array.from({ length: 11 }, (_, step) => along(from, to, step / 10, sag));
    painter.lineStyle(DRAW_WIDTH, SMUDGE, 0.45 * lit);
    painter.strokePoints(thread, false);
    if (!frame.reducedMotion) {
      for (let trail = 0; trail < DRAW_MOTES; trail += 1) {
        const p = along(from, to, clamp01(run - (trail + 1) * 0.08), sag);
        painter.fillStyle(SMUDGE, 0.9 * lit * (1 - trail * 0.15));
        painter.fillCircle(p.x, p.y, 0.9);
      }
    }
    smudge(painter, along(from, to, run, sag), r, 0, 0.9 + 0.1 * run, frame.seed + index);
  }
}

/** The smudges `hit` lost lifting where it stands, with nowhere to draw them to; half risen under reduced motion. */
export function liftInPlace(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): void {
  const k = frame.reducedMotion ? 0.5 : clamp01(frame.age / LIFT_TO);
  const count = Math.min(hit.removed, SMUDGE_MOST);
  liftSmudges(painter, frame, hit, count, k, false, !frame.reducedMotion);
}

/** What the draw paints round the Monk's hand: the thread's end and its smudge slots. */
export function drawCasterBounds(hand: Point): Box {
  return {
    left: hand.x - DRAW_HAND_REACH,
    top: hand.y - DRAW_HAND_REACH,
    right: hand.x + DRAW_HAND_REACH,
    bottom: hand.y + DRAW_HAND_REACH,
  };
}

/**
 * Draw Conditions (#5395): no stroke. The ally's smudges travel the grey
 * thread to the Monk's matching slots over 300 ms, the thread fading after;
 * then the Monk's gain is #5371's answer bloom on the chest, no pour. With
 * the Monk out of view the smudges lift in place.
 */
export const DRAW_CONDITIONS: SkillSignature = {
  cast: HOLY_CAST,
  impact: {
    life: () => DRAW_SECONDS + HEAL_SECONDS,
    emptyTarget: true,
    paintGround: none,
    paintAir(painter, frame) {
      const { age } = frame;
      const monk = frame.hits.find((hit) => hit.healed > 0 && hit.removed === 0);
      for (const hit of frame.hits) {
        if (hit.removed <= 0 || age >= DRAW_SECONDS + DRAW_FADE) {
          continue;
        }
        if (frame.casterFeet === undefined) {
          liftInPlace(painter, frame, hit);
          continue;
        }
        if (frame.reducedMotion && age >= DRAW_SECONDS) {
          continue;
        }
        const run = frame.reducedMotion ? 1 : easeOut(clamp01(age / DRAW_SECONDS));
        const lit = frame.reducedMotion ? 1 : 1 - clamp01((age - DRAW_SECONDS) / DRAW_FADE);
        draw(
          painter,
          frame,
          hit,
          { at: frame.casterFeet, tall: monk?.tall ?? hit.tall },
          hit.removed,
          run,
          lit,
        );
      }
      if (monk !== undefined && age >= DRAW_SECONDS) {
        const k = frame.reducedMotion
          ? age < DRAW_SECONDS + HEAL_SECONDS
            ? 1
            : 0
          : ((age - DRAW_SECONDS) * 2) / HEAL_SECONDS;
        bloom(painter, chestOf(monk), k, 1, answerBloom(monk.healedFor));
      }
    },
    bounds: (x, y, radius) => {
      const box = boundsAround(x, y, radius);
      return { ...box, left: box.left - 260, right: box.right + 260 };
    },
    casterBounds: drawCasterBounds,
  },
};

// --- The pacts -----------------------------------------------------------------------

/** A body's weapon hand: where the statuses board's honor disc sits, a little in and down. */
export function weaponHand(frame: OnBodyFrame): Point {
  return {
    x: frame.at.x + frame.radius * HAND_OUT,
    y: frame.at.y - frame.tall * HAND_UP + frame.radius * HAND_DOWN,
  };
}

/** The binding: a soft gold ring round the weapon hand, the hand hushed grey inside, a white point on top. */
function paintBinding(painter: SignaturePainter, frame: OnBodyFrame, lit: number): void {
  const hand = weaponHand(frame);
  const r = frame.radius;
  painter.fillStyle(HUSH, 0.85 * lit);
  painter.fillCircle(hand.x, hand.y, r * BOUND_HAND);
  painter.fillStyle(HUSH_DARK, 0.8 * lit);
  painter.fillCircle(hand.x, hand.y, r * BOUND_POINT);
  const ring = { at: hand, radius: r * BINDING };
  softLine(painter, arcOf(ring, ring.radius, -Math.PI, Math.PI), true, BINDING_WIDTH, lit);
  painter.fillStyle(HOLY_CORE, 0.95 * lit);
  painter.fillCircle(hand.x, hand.y - ring.radius, 1);
}

/**
 * The snap `t` 0..1 through: the ring parted into two arcs flying 0.4 r off
 * the hand and fading, a white point where it was. Under reduced motion the
 * two arcs stand apart for the 300 ms.
 */
const SNAP: OnBodyEnd = {
  seconds: SNAP_SECONDS,
  paint(painter, frame, t) {
    const hand = weaponHand(frame);
    const r = frame.radius;
    const snap = frame.reducedMotion ? 1 : t;
    const lit = frame.reducedMotion ? 1 : 1 - t;
    const off = r * SNAP_FLY * snap;
    const radius = r * BINDING;
    const right = { at: { x: hand.x + off, y: hand.y - off * 0.3 }, radius };
    const left = { at: { x: hand.x - off, y: hand.y + off * 0.3 }, radius };
    softLine(painter, arcOf(right, radius, 0.2, Math.PI - 0.2), false, BINDING_WIDTH, lit);
    softLine(
      painter,
      arcOf(left, radius, Math.PI + 0.2, 2 * Math.PI - 0.2),
      false,
      BINDING_WIDTH,
      lit,
    );
    painter.fillStyle(HOLY_CORE, 0.9 * lit);
    painter.fillCircle(hand.x, hand.y, 1.2 * (1 + snap));
  },
};

/** The binding worn, closed from its first frame; its end the snap, however it ends. */
const BOUND: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    if (holds(frame)) {
      paintBinding(painter, frame, 1);
    }
  },
  bounds: (x, y, tall, radius) => {
    const reach = radius * (HAND_OUT + BINDING + SNAP_FLY) + 4;
    return { left: x - reach, top: y - tall - 6, right: x + reach, bottom: y + 6 };
  },
  end: SNAP,
};

/** Pacifism (#5395): the binding on the foe; its end, the snap. */
export const PACIFISM: SkillSignature = { cast: HOLY_CAST, onBody: BOUND };

/**
 * Amity's land: a soft gold ring running out to adjacent round the Monk's
 * feet by 0.3 s and gone by 0.5 s; under reduced motion standing at its
 * reach for the 0.5 s.
 */
const ADJACENT_RING: ImpactArt = {
  life: () => RING_SECONDS,
  paintGround(painter, frame) {
    if (frame.age >= RING_SECONDS) {
      return;
    }
    const on = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / RING_OUT));
    const lit = frame.reducedMotion
      ? 1
      : 1 - clamp01((frame.age - RING_OUT) / (RING_SECONDS - RING_OUT));
    if (on > 0 && lit > 0) {
      softLine(
        painter,
        ellipse(feetOf(frame), AREA_ADJACENT * on, FLAT),
        true,
        RING_WIDTH,
        0.7 * lit,
      );
    }
  },
  paintAir: none,
  // The strike stands on its first foe, adjacent to the Monk the ring runs round.
  bounds: (x, y) => ({
    left: x - 2 * AREA_ADJACENT - 8,
    top: y - 2 * AREA_ADJACENT * FLAT - 8,
    right: x + 2 * AREA_ADJACENT + 8,
    bottom: y + 2 * AREA_ADJACENT * FLAT + 8,
  }),
};

/** Amity (#5395, elite): the adjacent ring at the land, and a binding on each foe, each with its own snap. */
export const AMITY: SkillSignature = { cast: HOLY_CAST, impact: ADJACENT_RING, onBody: BOUND };

// --- Rebirth -------------------------------------------------------------------------

/**
 * Rebirth (#5395): #5383's vigil over the five-second cast, then the rise,
 * a 10 u column, on the raised body beside the Monk, and the hollow at the
 * Monk's heart on every land: the drain always runs.
 */
export const REBIRTH: SkillSignature = {
  cast: VIGIL_CAST,
  impact: rising({ paintGround: none, paintAir: casterHollow }, REBIRTH_REACH, REBIRTH_COLUMN),
};

export const HOLY_CLEANSE_SIGNATURES: SignatureTable = {
  // Protection Prayers: cleanses, pacts and Rebirth (#5395).
  "monk.mend-condition": MEND_CONDITION,
  "monk.mend-ailment": MEND_AILMENT,
  "monk.dismiss-condition": DISMISS_CONDITION,
  "monk.mending-touch": MENDING_TOUCH,
  "monk.restore-condition": RESTORE_CONDITION,
  "monk.draw-conditions": DRAW_CONDITIONS,
  "monk.extinguish": EXTINGUISH,
  "monk.convert-hexes": CONVERT_HEXES,
  "monk.divert-hexes": DIVERT_HEXES,
  "monk.pacifism": PACIFISM,
  "monk.amity": AMITY,
  "monk.rebirth": REBIRTH,
};
