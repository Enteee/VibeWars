/**
 * Blood Magic's hexes and takes (#5354, ADR-0070), Necromancer slice 2A of
 * #5273 and the second of the Dark family, in #5332's language
 * (`dark-strikes.ts`), after the study (docs/art/5273-dark-statuses-study.md).
 *
 * The Dark hex is a leech: a smoke parasite whose head sits in the right
 * shoulder slot with a maroon bead in it, its body curling down the right
 * flank hugging the rim at 1.12 r, over a smoke pool at the feet. Each hex
 * adds a second mark at a place of its own (the siphon, the maw, the
 * collar, the chest ring, the bound hand, the bond on the ground), so three
 * worn at once still read as three. The renderer's violet halo stays the
 * read of "hexed"; nothing reaches past r+6, under the health bar.
 *
 * One leech and one pool serve every Dark hex on a body. An `onBody` look
 * sees its own status only, so they share by being one shape: the leech
 * and the pool are drawn from the body alone (its feet, size and the match
 * clock), never from the status's seed, and every hex draws them on the
 * same spot. Two hexes lay the same leech twice, and it reads as one.
 *
 * The bite: the mark pulses and three beads are drawn out of the chest
 * along a short lit thread into it, 300 ms, on the hexed body only. It is
 * an `impact` keyed on the hex's own skill id, whose `caster` is the hex's
 * caster, who may be across the map: nothing is drawn from it. A cast's own
 * `marked` hit has no damage, and the bite paints nothing for it.
 *
 * The end sinks: the leech slides down the flank into its pool, which
 * spreads thin and goes, 600 ms. Smoke never rises. Every look is pure:
 * the same frame paints the same shapes. Under reduced motion each holds
 * one still: no siphon pass, no orbit, no bead on the bond, no barb flight.
 */

import { chestOf, none } from "./air-strikes.js";
import {
  across,
  between,
  DARK_DEEP,
  DARK_GREEN,
  DARK_GREEN_DEEP,
  DARK_PULSE,
  DARK_RIM,
  DARK_SMOKE,
  darkImpact,
  darkPulse,
  darkSmoke,
  droplet,
  drips,
  eyesOf,
  hitSeed,
  lifeThread,
  MAROON_LIT,
  moved,
  poolBeat,
  seeded,
  smokePool,
  tendril,
  THICK,
  threadBeat,
  towards,
  TURN,
  wavePath,
  westOf,
  type ThreadBeat,
  type ThreadLook,
} from "./dark-strikes.js";
import { gazeBeam } from "./dark-steals.js";
import { ELITE_GOLD } from "./elite-moments.js";
import { boundsAround, capped, clamp01, easeOut } from "./fire-signatures.js";
import { bodyBounds, elapsed, holds, shoulder, spent } from "./fire-statuses.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import { ellipse } from "./water-strikes.js";

/** How long a mark takes to form after it lands, s: the study's 400 ms cast beat. */
const FORM_SECONDS = 0.4;
/** How long the end beat plays, s: the leech sliding into its pool. */
const END_SECONDS = 0.6;
/** Where the end is held under reduced motion: the leech half slid, the pool half gone. */
const STILL_SLIDE = 0.5;
/** The enchantment ring's brass, as the renderer draws it: Strip Enchantment tears it. */
const RING_BRASS = 0xe8c27a;
/**
 * A struck body's radius, px: an `ImpactHit` carries its feet and height
 * but no radius, so the bite finds the shoulder slot on the study's body.
 */
const BODY = 14;

/** A body as a mark sees it: its feet, height and radius, px. */
interface Body {
  readonly at: Point;
  readonly tall: number;
  readonly radius: number;
}

/** A struck body, on the study's radius. */
function bodyOfHit(hit: ImpactHit): Body {
  return { at: hit.at, tall: hit.tall, radius: BODY };
}

/** A point `share` of the body's height up from its feet, `side` radii across. */
function upBody(body: Body, share: number, side = 0): Point {
  return { x: body.at.x + side * body.radius, y: body.at.y - body.tall * share };
}

/** How far it has formed on the body, 0..1: whole under reduced motion. */
function formedOf(frame: OnBodyFrame): number {
  return frame.reducedMotion ? 1 : easeOut(clamp01(elapsed(frame) / FORM_SECONDS));
}

/** The end beat's frame: the look's own time held, its status still worn. */
function lastOf(frame: OnBodyFrame): OnBodyFrame {
  return { ...frame, endsAt: null };
}

/** How far the end has slid, 0..1: held half way under reduced motion. */
function slideOf(frame: OnBodyFrame, t: number): number {
  return frame.reducedMotion ? STILL_SLIDE : t * t;
}

/** A closed path made open, its first point again at its end, for a stroke that rounds it. */
function round(points: readonly Point[]): Point[] {
  const [first] = points;
  return first === undefined ? [] : [...points, first];
}

/** Points along an ellipse round `c`, `wide` by `deep` px, from angle `from` to `to`. */
function arc(c: Point, wide: number, deep: number, from: number, to: number, count = 10): Point[] {
  return Array.from({ length: count }, (_, k) => {
    const angle = from + ((to - from) * k) / (count - 1);
    return { x: c.x + Math.cos(angle) * wide, y: c.y + Math.sin(angle) * deep };
  });
}

/**
 * A smoke cord on the body along `points`, `width` px: the violet-black
 * core, the smoke, and the pale violet light along its upper edge, always,
 * since smoke on the dark body is invisible otherwise.
 */
function cord(
  painter: SignaturePainter,
  points: readonly Point[],
  width: number,
  alpha: number,
): void {
  if (alpha <= 0 || points.length < 2) {
    return;
  }
  painter.lineStyle(width * 1.6, DARK_DEEP, 0.75 * alpha);
  painter.strokePoints([...points], false);
  painter.lineStyle(width, DARK_SMOKE, 0.95 * alpha);
  painter.strokePoints([...points], false);
  painter.lineStyle(0.7, DARK_RIM, 0.85 * alpha);
  painter.strokePoints(
    points.map((point) => ({ x: point.x, y: point.y - width * 0.6 })),
    false,
  );
}

/** A smoke disc on the body, `radius` px, lit along its upper edge. */
function lump(painter: SignaturePainter, at: Point, radius: number, alpha: number): void {
  if (alpha <= 0 || radius <= 0) {
    return;
  }
  painter.fillStyle(DARK_DEEP, 0.9 * alpha);
  painter.fillCircle(at.x, at.y, radius * 1.3);
  painter.fillStyle(DARK_SMOKE, alpha);
  painter.fillCircle(at.x, at.y, radius);
  painter.lineStyle(0.8, DARK_RIM, 0.85 * alpha);
  painter.strokePoints(
    arc(at, radius * 1.15, radius * 1.15, Math.PI * 1.1, Math.PI * 1.9, 6),
    false,
  );
}

// --- The leech and its pool ---------------------------------------------------

/** The leech's body hugs the rim at this many radii; it ends at the waist, a share of the height up. */
const LEECH_HUG = 1.12;
const WAIST = 0.45;
/** Its head's radius, then its four thinning segments', radii. */
const LEECH_HEAD = 0.2;
const LEECH_SEGMENTS = [0.17, 0.14, 0.11, 0.08] as const;
/** The pool's half-width under the feet, radii: 1.6 r across. */
const POOL = 0.8;
/** How far the pool sits below the feet, px: its crescent shows past the body. */
const POOL_DROP = 2;

/** The leech's head: in the right shoulder slot, the hex's place since Mark of Rodgort. */
function slotOf(body: Body): Point {
  return shoulder(body.at, body.radius, body.tall, 1);
}

/**
 * The leech's head and its segments down the right flank to the waist,
 * swaying with the match clock (still under reduced motion): the body's,
 * never a status's, so every Dark hex on it lays it on the same spot.
 */
function leechPath(frame: OnBodyFrame, drop: number): Point[] {
  const head = slotOf(frame);
  const r = frame.radius;
  const waist = frame.at.y - frame.tall * WAIST;
  const sway = frame.reducedMotion ? 0 : frame.clock * 2.2;
  return [
    { x: head.x, y: head.y + drop },
    ...LEECH_SEGMENTS.map((_, index) => {
      const t = (index + 1) / LEECH_SEGMENTS.length;
      const out = r * (1.05 + (LEECH_HUG - 1.05) * Math.min(1, t * 2));
      return {
        x: frame.at.x + out + Math.sin(sway + index * 1.3) * 0.5 * t,
        y: head.y + (waist - head.y) * t + drop,
      };
    }),
  ];
}

/**
 * The leech, `scale` its size (Life Transfer's is a third larger), grown
 * from the slot `formed` of the way, slid `drop` px down the flank.
 */
function paintLeech(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  scale: number,
  formed: number,
  alpha: number,
  drop = 0,
): void {
  const path = leechPath(frame, drop);
  const r = frame.radius * scale;
  const grown = path.slice(0, 1 + Math.ceil(formed * LEECH_SEGMENTS.length));
  cord(painter, grown, r * 0.18, alpha);
  for (const [index, size] of LEECH_SEGMENTS.entries()) {
    const own = clamp01(formed * LEECH_SEGMENTS.length - index);
    const at = path[index + 1];
    if (at !== undefined && own > 0) {
      lump(painter, at, r * size * own, alpha);
    }
  }
  const [head] = path;
  if (head !== undefined) {
    lump(painter, head, r * LEECH_HEAD * (0.4 + 0.6 * formed), alpha);
    droplet(painter, head, Math.max(0.8, r * 0.07), { x: 0, y: 1 }, 0, alpha);
  }
}

/** The pool under the feet, `scale` its size, `fill` how full it has grown. */
function paintPool(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  scale: number,
  fill: number,
  alpha: number,
): void {
  smokePool(
    painter,
    { x: frame.at.x, y: frame.at.y + POOL_DROP },
    frame.radius * POOL * scale * fill,
    alpha,
  );
}

// --- A hex: the leech, the pool and a second mark ------------------------------

/** What a hex paints of its own: `formed` 0..1 and at `alpha`. */
type Mark = (painter: SignaturePainter, frame: OnBodyFrame, formed: number, alpha: number) => void;

interface HexLook {
  /** The leech's and the pool's size: 1, or Life Transfer's third larger. */
  readonly scale: number;
  /** Its second mark under the body, at the feet, and on and round the body. */
  readonly under: Mark;
  readonly over: Mark;
  /** How far it reaches past the body, radii. */
  readonly reach: number;
  /** An elite's thin gold edge at r+5 round the feet for its first second. */
  readonly elite: boolean;
  /** Its second mark's end, `slide` 0..1; without one it fades as the leech slides. */
  readonly end?: (painter: SignaturePainter, frame: OnBodyFrame, t: number, slide: number) => void;
}

/** How long the elite edge shows, s, and how far past the rim, px. */
const ELITE_SECONDS = 1;
const ELITE_PAST = 5;

/** The elite edge round the feet, fading over its first second; none under reduced motion. */
function eliteEdge(painter: SignaturePainter, frame: OnBodyFrame): void {
  const shown = frame.reducedMotion ? 0 : 1 - elapsed(frame) / ELITE_SECONDS;
  if (shown <= 0) {
    return;
  }
  painter.lineStyle(1, ELITE_GOLD, 0.8 * shown);
  painter.strokePoints(round(ellipse(frame.at, frame.radius + ELITE_PAST, 0.5)), false);
}

/** A Dark hex (#5354): the shared leech and pool, its own second mark, and the end that sinks. */
function hex(look: HexLook): OnBodyArt {
  return {
    paintUnder(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const formed = formedOf(frame);
      // The pool fills as the hex runs: later it is fuller.
      paintPool(painter, frame, look.scale, (0.3 + 0.7 * formed) * (0.85 + 0.15 * spent(frame)), 1);
      if (look.elite) {
        eliteEdge(painter, frame);
      }
      look.under(painter, frame, formed, 1);
    },
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const formed = formedOf(frame);
      paintLeech(painter, frame, look.scale, formed, 1);
      look.over(painter, frame, formed, 1);
    },
    bounds: bodyBounds(look.reach, 7),
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        const last = lastOf(frame);
        const slide = slideOf(frame, t);
        const gone = 1 - t;
        // The pool spreads thin and goes; the leech slides down into it.
        paintPool(painter, last, look.scale, 1 + 0.4 * slide, 0.6 * gone);
        paintLeech(painter, last, look.scale, 1, gone, slide * frame.tall * (1 - WAIST));
        if (look.end === undefined) {
          look.under(painter, last, 1, gone);
          look.over(painter, last, 1, gone);
        } else {
          look.end(painter, last, t, slide);
        }
      },
    },
  };
}

// --- The bite ---------------------------------------------------------------

/** How long the bite's beads take, s, the whole beat's life, s, and its pulse, px. */
const BITE_SECONDS = 0.3;
const BITE_LIFE = 0.45;
const BITE_PULSE = 3.5;
/** The bite's thread: short, thin, three beads. */
const BEADS: ThreadLook = { width: 1.4, amp: 1, sag: 0, drops: 3 };

/** The mark's pulse at the bite: whole as it bites, gone by the end of its beads. */
function bitePulse(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : 1 - clamp01(frame.age / BITE_SECONDS);
}

/** How far through the bite it is, 0..1: whole under reduced motion. */
function biteOf(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : clamp01(frame.age / BITE_SECONDS);
}

/**
 * The bite (#5354): on each body it took from, the mark at `into` pulses
 * and three beads are drawn out of the chest along a short lit thread into
 * it; `extra` adds the hex's own beat. Only hits it hurt: a cast's `marked`
 * hit and the caster's heal are neither, and `frame.caster` is never read.
 */
function bite(
  into: (body: Body) => Point,
  extra: (painter: SignaturePainter, frame: ImpactFrame, body: Body) => void = none,
): SkillSignature {
  return darkImpact(BITE_LIFE, none, (painter, frame) => {
    const beat = threadBeat(frame, 0, BITE_SECONDS);
    for (const [index, hit] of frame.hits.entries()) {
      const body = bodyOfHit(hit);
      const mark = into(body);
      darkPulse(painter, mark, BITE_PULSE, bitePulse(frame));
      extra(painter, frame, body);
      lifeThread(painter, chestOf(hit), mark, hitSeed(frame, index), beat, BEADS);
    }
  });
}

// --- Life Siphon and Life Transfer: the siphon -----------------------------------

/** A siphon pass: one per period, s, each this long, s. */
const SIPHON_PERIOD = 1.5;
const SIPHON_PASS = 0.6;
/** Life Transfer's leech, a third larger. */
const TRANSFER_SCALE = 4 / 3;

/**
 * The siphon: once a period, three beads drawn along a short lit thread from
 * the chest into the leech's head, two abreast for Life Transfer. None under
 * reduced motion.
 */
function siphon(abreast: boolean, scale: number): Mark {
  return (painter, frame, _formed, alpha) => {
    const into = elapsed(frame) % SIPHON_PERIOD;
    if (frame.reducedMotion || into >= SIPHON_PASS) {
      return;
    }
    const t = into / SIPHON_PASS;
    const beat: ThreadBeat = {
      k: t,
      alpha: alpha * (1 - clamp01((t - 0.8) / 0.2)),
      sway: frame.clock * 3,
      pulse: 0,
    };
    const chest = upBody(frame, 0.55, 0.3);
    const head = slotOf(frame);
    const lanes = abreast ? [-1.6 * scale, 1.6 * scale] : [0];
    for (const [index, lane] of lanes.entries()) {
      lifeThread(
        painter,
        { x: chest.x, y: chest.y + lane },
        { x: head.x, y: head.y + lane },
        frame.seed + index * 13,
        beat,
        BEADS,
      );
    }
  };
}

/** Life Siphon (#5354): the leech and its siphon passes. It has no message while worn. */
export const LIFE_SIPHON: SkillSignature = {
  onBody: hex({ scale: 1, under: none, over: siphon(false, 1), reach: 1.4, elite: false }),
};

/** Life Transfer (#5354, elite): a larger leech and a double siphon on every body it hexed. */
export const LIFE_TRANSFER: SkillSignature = {
  onBody: hex({
    scale: TRANSFER_SCALE,
    under: none,
    over: siphon(true, TRANSFER_SCALE),
    reach: 1.6,
    elite: true,
  }),
};

// --- Soul Leech: the maw ---------------------------------------------------------

/**
 * The maw: three deep fangs on the head's lower edge, `open` 0 shut, 1 at
 * the bite, and a pale glint between them.
 */
function maw(painter: SignaturePainter, body: Body, open: number, alpha: number): void {
  const head = slotOf(body);
  const r = body.radius;
  const lip = head.y + r * LEECH_HEAD * 0.9;
  const long = r * (0.1 + 0.12 * open);
  for (const side of [-1, 0, 1]) {
    const x = head.x + side * r * 0.09;
    painter.fillStyle(DARK_DEEP, alpha);
    painter.fillTriangle(x - 0.9, lip, x + 0.9, lip, x, lip + long);
    painter.lineStyle(0.5, DARK_RIM, 0.8 * alpha);
    painter.lineBetween(x - 0.9, lip, x, lip + long);
  }
  painter.fillStyle(DARK_PULSE, 0.9 * alpha);
  painter.fillCircle(head.x - r * 0.045, lip + long * 0.4, 0.6);
}

/** Soul Leech (#5354, elite): the leech with a maw, biting when the foe casts. */
export const SOUL_LEECH: SkillSignature = {
  onBody: hex({
    scale: 1,
    under: none,
    over: (painter, frame, formed, alpha) => {
      maw(painter, frame, 0, alpha * formed);
    },
    reach: 1.4,
    elite: false,
  }),
  ...bite(slotOf, (painter, frame, body) => {
    maw(painter, body, bitePulse(frame), 1);
  }),
};

// --- Spoil Victor: the collar ----------------------------------------------------

/** The collar: how high it sits, a share of the height, its half-width and depth, radii. */
const NECK = 0.8;
const COLLAR_WIDE = 0.55;
const COLLAR_DEEP = 0.2;

/** The collar round the neck, `tight` 0 worn, 1 tightened at the bite, its maroon knot at its front. */
function collar(
  painter: SignaturePainter,
  body: Body,
  formed: number,
  tight: number,
  alpha: number,
): void {
  const neck = upBody(body, NECK);
  const r = body.radius;
  const wide = r * COLLAR_WIDE * (1 - 0.2 * tight) * (0.5 + 0.5 * formed);
  const deep = r * COLLAR_DEEP * (1 - 0.15 * tight);
  cord(painter, round(arc(neck, wide, deep, 0, TURN, 16)), 1.8 + 1.2 * tight, alpha);
  const knot = { x: neck.x, y: neck.y + deep };
  painter.fillStyle(DARK_DEEP, 0.9 * alpha);
  painter.fillCircle(knot.x, knot.y, 1.8 + 0.5 * tight);
  droplet(painter, knot, 1.1 + 0.4 * tight, { x: 0, y: 1 }, 0, alpha);
}

/** Spoil Victor (#5354, elite): the collar, tightening at the bite, two beads squeezed down. */
export const SPOIL_VICTOR: SkillSignature = {
  onBody: hex({
    scale: 1,
    under: none,
    over: (painter, frame, formed, alpha) => {
      collar(painter, frame, formed, 0, alpha);
    },
    reach: 1.4,
    elite: false,
  }),
  ...bite(slotOf, (painter, frame, body) => {
    const tight = bitePulse(frame);
    collar(painter, body, 1, tight, 1);
    const knot = upBody(body, NECK);
    const squeezed = biteOf(frame);
    for (const side of [-1, 1]) {
      droplet(
        painter,
        { x: knot.x + side * 1.6, y: knot.y + body.radius * COLLAR_DEEP + 2 + 4 * squeezed },
        1,
        { x: 0, y: 1 },
        frame.reducedMotion ? 0 : 0.4,
        1,
      );
    }
  }),
};

// --- Mark of Fury: the chest ring ------------------------------------------------

/** The ring: its radius, radii (5.5 u on the study's body), and its gap, rad. */
const FURY_RING = 5.5 / 14;
const FURY_GAP = 0.9;

/** The open ring on the chest, `share` of it drawn, each third `fall` px down, apart. */
function furyRing(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  size: number,
  alpha: number,
  fall = 0,
): void {
  const chest = upBody(frame, 0.55);
  const r = frame.radius * FURY_RING * size;
  const from = -Math.PI / 2 + FURY_GAP / 2 + Math.PI;
  const span = TURN - FURY_GAP;
  for (let third = 0; third < 3; third += 1) {
    const start = from + (span * third) / 3 + (fall > 0 ? 0.12 : 0);
    const end = from + (span * (third + 1)) / 3 - (fall > 0 ? 0.12 : 0);
    const drop = fall * (1 + third * 0.3);
    const points = arc({ x: chest.x, y: chest.y + drop }, r, r, start, end, 5);
    cord(painter, points, 1.6, alpha);
  }
  if (fall === 0) {
    droplet(painter, { x: chest.x, y: chest.y - r }, 1.2, { x: 0, y: 1 }, 0, alpha);
  }
}

/** Mark of Fury (#5354): the chest ring, a target for its attackers. No message, no bite. */
export const MARK_OF_FURY: SkillSignature = {
  onBody: hex({
    scale: 1,
    under: none,
    over: (painter, frame, formed, alpha) => {
      furyRing(painter, frame, 0.4 + 0.6 * formed, alpha);
    },
    reach: 1.4,
    elite: false,
    // The ring breaks into three arcs that fall as the leech slides down.
    end: (painter, frame, t, slide) => {
      furyRing(painter, frame, 1, 1 - t, 0.5 + slide * frame.tall * 0.3);
    },
  }),
};

// --- Mark of Subversion: the bound hand ------------------------------------------

/** The off hand, the casting hand: a share of the height up, radii to the left. */
const OFF_HAND_UP = 0.5;
const OFF_HAND_SIDE = -0.95;

function offHandOf(body: Body): Point {
  return upBody(body, OFF_HAND_UP, OFF_HAND_SIDE);
}

/** Three smoke loops wound round the off hand, lit along their tops, and their deep knot. */
function binding(painter: SignaturePainter, body: Body, formed: number, alpha: number): void {
  const hand = offHandOf(body);
  const r = body.radius;
  for (let loop = 0; loop < 3; loop += 1) {
    const own = clamp01(formed * 3 - loop);
    if (own <= 0) {
      continue;
    }
    const c = { x: hand.x, y: hand.y + (loop - 1) * r * 0.13 };
    cord(painter, round(arc(c, r * 0.22 * own, r * 0.08, 0, TURN, 12)), 1.2, alpha);
  }
  painter.fillStyle(DARK_DEEP, alpha);
  painter.fillCircle(hand.x + r * 0.18, hand.y, 1.6);
  painter.fillStyle(DARK_RIM, 0.6 * alpha);
  painter.fillCircle(hand.x + r * 0.18 - 0.5, hand.y - 0.5, 0.5);
}

/** Mark of Subversion (#5354): the bound hand, which pulses and drops two beads when the spell fails. */
export const MARK_OF_SUBVERSION: SkillSignature = {
  onBody: hex({
    scale: 1,
    under: none,
    over: (painter, frame, formed, alpha) => {
      binding(painter, frame, formed, alpha);
    },
    reach: 1.4,
    elite: false,
  }),
  ...bite(offHandOf, (painter, frame, body) => {
    const hand = offHandOf(body);
    const fall = biteOf(frame);
    for (const side of [-1, 1]) {
      droplet(
        painter,
        { x: hand.x + side * 1.5, y: hand.y + 3 + 5 * fall },
        1,
        { x: 0, y: 1 },
        frame.reducedMotion ? 0 : 0.4,
        1,
      );
    }
  }),
};

// --- Blood Bond: the bond on the ground ------------------------------------------

/** The bond's ring round the pool, radii, and its bead's lap, s. */
const BOND_RING = 0.95;
const BOND_LAP = 2.4;
/** The gift: how long its pulse beats, s, and how big, px. */
const GIFT_SECONDS = 0.25;
const GIFT_PULSE = 4;
/** How long the bond's tendril between the bonded runs as the hex lands, s, and its life, s. */
const BOND_RUN = 0.2;
const BOND_LIFE = 0.4;

/**
 * The bond: a low smoke tendril round the pool's edge, a bead sliding along
 * it (standing at the front under reduced motion). The tendril from pool to
 * pool is dropped: `onBody` sees one body.
 */
function bondRing(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const c = { x: frame.at.x, y: frame.at.y + POOL_DROP };
  const wide = frame.radius * BOND_RING * (0.4 + 0.6 * formed);
  const points = round(arc(c, wide, wide * 0.42, 0, TURN, 18));
  tendril(painter, points, 1.6, alpha);
  const angle = frame.reducedMotion
    ? Math.PI / 2
    : Math.PI / 2 + (elapsed(frame) / BOND_LAP) * TURN;
  const bead = { x: c.x + Math.cos(angle) * wide, y: c.y + Math.sin(angle) * wide * 0.42 };
  droplet(painter, bead, 1.2, { x: 0, y: 1 }, 0, alpha * formed);
}

/**
 * Blood Bond's gift (#5354): a bead and a maroon-ringed pulse at each healed
 * hit's feet, the bite in reverse, on an ally's hit and on a bonded foe's
 * death alike. As the hex lands, a short-lived tendril runs between the
 * bodies it bonded. Nothing else: a lone `marked` hit and a hurt one paint
 * nothing, and `frame.caster` is never read.
 */
const BLOOD_BOND_GIFT: ImpactArt = {
  life: () => BOND_LIFE,
  paintGround(painter, frame) {
    if (frame.age >= BOND_LIFE) {
      return;
    }
    const beat = frame.reducedMotion ? 1 : clamp01(frame.age / GIFT_SECONDS);
    for (const hit of frame.hits.filter((candidate) => candidate.healed)) {
      if (!frame.reducedMotion && frame.age >= GIFT_SECONDS) {
        continue;
      }
      const strength = frame.reducedMotion ? 1 : 1 - beat;
      darkPulse(painter, hit.at, GIFT_PULSE, strength);
      painter.lineStyle(0.9, MAROON_LIT, 0.8 * strength);
      painter.strokePoints(round(ellipse(hit.at, GIFT_PULSE * 1.5, 0.5)), false);
      droplet(painter, { x: hit.at.x, y: hit.at.y - 6 * (1 - beat) }, 1.3, { x: 0, y: 1 }, 0, 1);
    }
    const bonded = frame.hits.filter((candidate) => candidate.marked);
    const k = frame.reducedMotion ? 1 : clamp01(frame.age / BOND_RUN);
    const shown = frame.reducedMotion
      ? 1
      : 1 - clamp01((frame.age - BOND_RUN) / (BOND_LIFE - BOND_RUN));
    for (let index = 1; index < bonded.length; index += 1) {
      const from = bonded[index - 1];
      const to = bonded[index];
      if (from === undefined || to === undefined) {
        continue;
      }
      const path = wavePath(from.at, to.at, 2, -1, seeded(hitSeed(frame, index)));
      tendril(
        painter,
        path.slice(0, Math.max(2, Math.round(k * (path.length - 1)) + 1)),
        1.6,
        shown,
      );
    }
  },
  paintAir: none,
  bounds: boundsAround,
};

/** Blood Bond (#5354): a leech on each bonded foe, the bond round its pool, the gift at the healed. */
export const BLOOD_BOND: SkillSignature = {
  onBody: hex({
    scale: 1,
    under: bondRing,
    over: none,
    reach: 1.4,
    elite: false,
  }),
  ...capped({ impact: BLOOD_BOND_GIFT }),
};

// --- The takes: the cast smoke ----------------------------------------------------

/**
 * Smoke gathering at the hand as the cast fills, curling down into a pool
 * at the feet; `heavy` for Blood Drinker's two-second cast, whose smoke is
 * thicker and pools before the spell lands. The curls stop under reduced
 * motion, where the hand and the pool stand whole.
 */
function darkCast(heavy: boolean): CastArt {
  const pool = heavy ? 10 : 6;
  const hand = heavy ? 3 : 2.2;
  return {
    paintGround(painter, frame) {
      if (frame.beat.phase !== "casting") {
        return;
      }
      const grow = frame.reducedMotion ? 1 : frame.beat.progress;
      smokePool(
        painter,
        { x: frame.feet.x, y: frame.feet.y + 2 },
        2 + pool * grow,
        0.4 + 0.5 * grow,
      );
    },
    paintAir(painter, frame) {
      if (frame.beat.phase !== "casting") {
        return;
      }
      const grow = frame.reducedMotion ? 1 : frame.beat.progress;
      if (!frame.reducedMotion) {
        const k = (frame.clock * 1.3) % 1;
        darkSmoke(
          painter,
          frame.hand,
          frame.feet.y,
          frame.seed,
          k,
          0.4 + 0.4 * grow,
          heavy ? 3 : 2,
        );
      }
      lump(painter, frame.hand, hand + 1.5 * grow, 0.6 + 0.4 * grow);
    },
  };
}

const DARK_CAST = darkCast(false);
const HEAVY_CAST = darkCast(true);

/** How long a take's thread runs, s, when it leaves, s, and its pulse at the caster, px. */
const TAKE_LIFE = 0.6;
const TAKE_AT = 0.15;
const TAKE_THREAD = 0.3;
const TAKE_PULSE = 5;

// --- Strip Enchantment: the tear --------------------------------------------------

/** The tear: how long it takes, s, the ring's radius round the feet, px, and how far its arcs part, px. */
const TEAR_SECONDS = 0.2;
const TEAR_RING = BODY + 3;
const TEAR_PART = 5;

/**
 * The tear: the brass ring at the feet splits into two arcs that lift off
 * the body, apart, each wrapped in smoke, beads falling between them.
 */
function tear(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit, index: number): void {
  const t = frame.reducedMotion ? 0.6 : clamp01(frame.age / TEAR_SECONDS);
  const shown = frame.reducedMotion ? 1 : 1 - clamp01((frame.age - 0.35) / 0.2);
  if (shown <= 0) {
    return;
  }
  const rnd = seeded(hitSeed(frame, index) + 90);
  for (const side of [-1, 1]) {
    const c = { x: hit.at.x + side * TEAR_PART * t, y: hit.at.y - 4 * t };
    const from = side < 0 ? Math.PI * 0.6 : -Math.PI * 0.4;
    const points = arc(c, TEAR_RING, TEAR_RING * 0.5, from, from + Math.PI * 0.8, 8);
    painter.lineStyle(2.4, DARK_DEEP, 0.6 * shown);
    painter.strokePoints(points, false);
    painter.lineStyle(1.2, RING_BRASS, 0.9 * shown);
    painter.strokePoints(points, false);
    for (const point of points.filter((_, k) => k % 3 === 1)) {
      painter.fillStyle(DARK_SMOKE, 0.7 * shown);
      painter.fillCircle(point.x, point.y + (rnd() - 0.5) * 2, 2.2);
    }
  }
  for (let bead = 0; bead < 3; bead += 1) {
    const x = hit.at.x + (bead - 1) * 2.5;
    droplet(
      painter,
      { x, y: hit.at.y - 8 + 8 * t * (0.6 + 0.4 * rnd()) },
      1,
      { x: 0, y: 1 },
      0,
      shown,
    );
  }
}

/** Strip Enchantment (#5354): the tear, and because something was stripped, a thread to the hand. */
export const STRIP_ENCHANTMENT: SkillSignature = {
  cast: DARK_CAST,
  ...darkImpact(TAKE_LIFE, none, (painter, frame) => {
    const beat = threadBeat(frame, TAKE_AT, TAKE_THREAD);
    for (const [index, hit] of frame.hits.entries()) {
      tear(painter, frame, hit, index);
      if (frame.caster !== undefined) {
        lifeThread(painter, chestOf(hit), frame.caster, hitSeed(frame, index), beat);
      }
    }
    if (frame.caster !== undefined) {
      darkPulse(painter, frame.caster, TAKE_PULSE, beat.pulse);
    }
  }),
};

// --- Jaundiced Gaze: the green bead -----------------------------------------------

/** The casting hand the bead sits on: a share of the height up, radii to the right. */
const HAND_UP = 0.5;
const HAND_SIDE = 0.95;
/** The bead, radii, and how far its wisps hang, a share of the height. */
const GREEN_BEAD = 0.15;
const WISP_HANG = 0.22;

/** The green bead on the casting hand and its two wisps hanging, sunk `drop` px. */
function greenBead(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
  drop = 0,
): void {
  const hand = upBody(frame, HAND_UP, HAND_SIDE);
  const at = { x: hand.x, y: hand.y + drop };
  const size = frame.radius * GREEN_BEAD * (0.4 + 0.6 * formed);
  const sway = frame.reducedMotion ? 0 : Math.sin(frame.clock * 2.5) * 0.8;
  for (const side of [-1, 1]) {
    const hang = frame.tall * WISP_HANG * formed;
    const points = [
      { x: at.x + side * size * 0.5, y: at.y + size * 0.5 },
      { x: at.x + side * size * 0.8 + sway * 0.5, y: at.y + hang * 0.5 },
      { x: at.x + side * size * 0.4 + sway, y: at.y + hang },
    ];
    painter.lineStyle(1.2, DARK_GREEN_DEEP, 0.8 * alpha);
    painter.strokePoints(points, false);
    painter.lineStyle(0.6, DARK_GREEN, 0.7 * alpha);
    painter.strokePoints(points, false);
  }
  painter.fillStyle(DARK_GREEN_DEEP, 0.9 * alpha);
  painter.fillCircle(at.x, at.y, size * 1.3);
  painter.fillStyle(DARK_GREEN, alpha);
  painter.fillCircle(at.x, at.y, size);
  painter.fillStyle(DARK_RIM, 0.7 * alpha);
  painter.fillCircle(at.x - size * 0.3, at.y - size * 0.35, size * 0.3);
}

/**
 * Jaundiced Gaze (#5354): the caster wears a green bead on its casting
 * hand, from its `jaundiced-gaze` status: the only green a friend wears.
 * The removal is not in the frame (`status-removed` is not counted), so the
 * study's beam pulling the foe's ring is dropped.
 */
export const JAUNDICED_GAZE: SkillSignature = {
  cast: DARK_CAST,
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (holds(frame)) {
        greenBead(painter, frame, formedOf(frame), 1);
      }
    },
    bounds: bodyBounds(HAND_SIDE + GREEN_BEAD * 1.3, 4),
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        greenBead(painter, lastOf(frame), 1, 1 - t, slideOf(frame, t) * 6);
      },
    },
  },
};

// --- Vampiric Spirit: the orbit ----------------------------------------------------

/** The orbit round the chest: its half-width and depth, radii, and one lap, s. */
const ORBIT_WIDE = 0.85;
const ORBIT_DEEP = 0.25;
const ORBIT_LAP = 3;
const ORBIT_BEADS = 3;

/**
 * The three beads in a flat orbit round the chest, each trailing a lit
 * wisp, behind the body (`front` false) or before it; `size` of the orbit
 * (they sink into the chest as it goes). Held still under reduced motion.
 */
function orbit(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  size: number,
  alpha: number,
  front: boolean,
): void {
  const chest = upBody(frame, 0.55);
  const wide = frame.radius * ORBIT_WIDE * size;
  const deep = frame.radius * ORBIT_DEEP * size;
  const turn = (elapsed(frame) / ORBIT_LAP) * TURN;
  for (let bead = 0; bead < ORBIT_BEADS; bead += 1) {
    const angle = turn + (TURN * bead) / ORBIT_BEADS + 0.4;
    if (Math.sin(angle) >= 0 !== front) {
      continue;
    }
    const wisp = arc(chest, wide, deep, angle - 0.7, angle, 5);
    painter.lineStyle(1.2, DARK_SMOKE, 0.8 * alpha);
    painter.strokePoints(wisp, false);
    painter.lineStyle(0.5, DARK_RIM, 0.7 * alpha);
    painter.strokePoints(
      wisp.map((point) => ({ x: point.x, y: point.y - 0.6 })),
      false,
    );
    const at = { x: chest.x + Math.cos(angle) * wide, y: chest.y + Math.sin(angle) * deep };
    droplet(painter, at, 1.4, { x: 0, y: 1 }, 0, alpha);
  }
}

/**
 * Vampiric Spirit (#5354, elite): a thread from the foe to the hand, then
 * the three-bead orbit from the caster's `vampiric-spirit` status, sinking
 * into the chest at the end.
 */
export const VAMPIRIC_SPIRIT: SkillSignature = {
  ...darkImpact(TAKE_LIFE, none, (painter, frame) => {
    const beat = threadBeat(frame, 0, TAKE_THREAD);
    for (const [index, hit] of frame.hits.entries()) {
      if (frame.caster === undefined) {
        // Nothing runs back once the caster has gone: the life torn out, on the body.
        darkPulse(painter, chestOf(hit), TAKE_PULSE, beat.pulse > 0 ? beat.pulse : 1 - beat.k);
      } else {
        lifeThread(painter, chestOf(hit), frame.caster, hitSeed(frame, index), beat);
      }
    }
    if (frame.caster !== undefined) {
      darkPulse(painter, frame.caster, TAKE_PULSE, beat.pulse);
    }
  }),
  onBody: {
    paintUnder(painter, frame) {
      if (holds(frame)) {
        orbit(painter, frame, formedOf(frame), 1, false);
      }
    },
    paintOver(painter, frame) {
      if (holds(frame)) {
        orbit(painter, frame, formedOf(frame), 1, true);
      }
    },
    bounds: bodyBounds(ORBIT_WIDE + 0.15, 4),
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        const size = 1 - slideOf(frame, t);
        orbit(painter, lastOf(frame), size, 1 - t, false);
        orbit(painter, lastOf(frame), size, 1 - t, true);
      },
    },
  },
};

// --- Blood Drinker: the thread to the mouth ----------------------------------------

/** The caster's mouth: the face's lower edge, toward `to`. */
function mouthOf(hand: Point, to: Point): Point {
  const eyes = eyesOf(hand);
  return { x: eyes.x + Math.sign(to.x - eyes.x) * 2, y: eyes.y + 3 };
}

/** Blood Drinker (#5354): the heavier cast smoke, and the thread to the mouth, where it beats. */
export const BLOOD_DRINKER: SkillSignature = {
  cast: HEAVY_CAST,
  ...darkImpact(TAKE_LIFE, none, (painter, frame) => {
    const beat = threadBeat(frame, 0, TAKE_THREAD);
    const [first] = frame.hits;
    const hand = frame.caster;
    if (hand === undefined || first === undefined) {
      for (const hit of frame.hits) {
        darkPulse(painter, chestOf(hit), TAKE_PULSE, beat.pulse > 0 ? beat.pulse : 1 - beat.k);
      }
      return;
    }
    const mouth = mouthOf(hand, first.at);
    for (const [index, hit] of frame.hits.entries()) {
      lifeThread(painter, chestOf(hit), mouth, hitSeed(frame, index), beat, THICK);
    }
    darkPulse(painter, mouth, TAKE_PULSE, beat.pulse);
  }),
};

// --- Oppressive Gaze: the slabs ------------------------------------------------------

/** The gaze's reach, s; the slab's fall, s, and its half-width, px; when it presses, s. */
const GAZE_REACH = 0.1;
const SLAB_FALL = 0.15;
const SLAB_WIDE = 10;
const PRESS_AT = GAZE_REACH + SLAB_FALL;
/** The burst at the chest as it presses, px. */
const PRESS_PULSE = 4;

/** A smoke slab coming down over `hit` to its shoulders, `k` of its fall, lit along its top. */
function slab(painter: SignaturePainter, hit: ImpactHit, k: number, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  const top = hit.at.y - hit.tall - 4;
  const shoulders = hit.at.y - hit.tall * 0.85;
  const y = top + (shoulders - top) * k;
  const wide = SLAB_WIDE * (1 + 0.15 * k);
  const deep = 2.6 - 0.6 * k;
  const shape = [
    { x: hit.at.x - wide, y: y - deep },
    { x: hit.at.x + wide, y: y - deep },
    { x: hit.at.x + wide * 0.9, y: y + deep },
    { x: hit.at.x - wide * 0.9, y: y + deep },
  ];
  painter.fillStyle(DARK_DEEP, 0.8 * alpha);
  painter.fillPoints(
    shape.map((point) => ({ x: point.x, y: point.y + 1 })),
    true,
  );
  painter.fillStyle(DARK_SMOKE, 0.95 * alpha);
  painter.fillPoints(shape, true);
  painter.lineStyle(0.8, DARK_RIM, 0.85 * alpha);
  painter.lineBetween(hit.at.x - wide, y - deep, hit.at.x + wide, y - deep);
}

/** Oppressive Gaze (#5354): the gaze beam, and a slab pressing down on every body it hurt. */
export const OPPRESSIVE_GAZE: SkillSignature = darkImpact(
  TAKE_LIFE + 0.3,
  (painter, frame) => {
    const { size, alpha } = poolBeat(frame, PRESS_AT, 0.3, TAKE_LIFE + 0.3);
    for (const hit of frame.hits) {
      smokePool(painter, { x: hit.at.x, y: hit.at.y + 2 }, 3 + 6 * size, alpha);
    }
  },
  (painter, frame) => {
    const [first] = frame.hits;
    if (first === undefined) {
      return;
    }
    const fade = frame.reducedMotion ? 1 : 1 - clamp01((frame.age - 0.4) / 0.2);
    const chest = chestOf(first);
    const eyes = frame.caster === undefined ? undefined : eyesOf(frame.caster);
    const from = eyes ?? westOf(chest);
    const reach = frame.reducedMotion ? 1 : clamp01(frame.age / GAZE_REACH);
    gazeBeam(painter, from, between(from, chest, reach), 2.2, 0.8 * fade, eyes !== undefined);
    const k = frame.reducedMotion ? 1 : easeOut(clamp01((frame.age - GAZE_REACH) / SLAB_FALL));
    const pressed = frame.reducedMotion ? 1 : clamp01((frame.age - PRESS_AT) / 0.2);
    for (const [index, hit] of frame.hits.entries()) {
      slab(painter, hit, k, fade);
      if (frame.reducedMotion || frame.age >= PRESS_AT) {
        darkPulse(painter, chestOf(hit), PRESS_PULSE, frame.reducedMotion ? 1 : 1 - pressed);
      }
      if (!frame.reducedMotion && frame.age >= PRESS_AT) {
        // The press squirts smoke down both flanks.
        for (const side of [-1, 1]) {
          darkSmoke(
            painter,
            { x: hit.at.x + side * SLAB_WIDE * 0.9, y: hit.at.y - hit.tall * 0.8 },
            hit.at.y,
            hitSeed(frame, index) + side * 5,
            pressed,
            fade,
            1,
          );
        }
      }
    }
  },
);

// --- Barbed Signet: the barbs -------------------------------------------------------

/** The barbs' flight, s; when they dissolve and how long that takes, s; the whole life, s. */
const BARB_FLIGHT = 0.25;
const BARB_GO = 0.4;
const BARB_GONE = 0.2;
const BARB_LIFE = 0.9;
/** A barb's length, px, and how deep in the flank it sticks, px from the rim. */
const BARB_LONG = 6;
/** The sacrifice: droplets off the caster's hand. */
const SACRIFICE_DROPS = 5;

/** A barb at `at` pointing along `d`: a deep hooked spike, lit along its back. */
function barb(painter: SignaturePainter, at: Point, d: Point, alpha: number): void {
  const side = across(d);
  const tail = moved(at, d, -BARB_LONG);
  const hook = moved(moved(at, d, -BARB_LONG * 0.4), side, 1.8);
  painter.fillStyle(DARK_DEEP, alpha);
  painter.fillTriangle(
    moved(tail, side, 1).x,
    moved(tail, side, 1).y,
    moved(tail, side, -1).x,
    moved(tail, side, -1).y,
    at.x,
    at.y,
  );
  painter.fillTriangle(
    hook.x,
    hook.y,
    at.x,
    at.y,
    moved(at, d, -BARB_LONG * 0.6).x,
    moved(at, d, -BARB_LONG * 0.6).y,
  );
  painter.lineStyle(0.6, DARK_RIM, 0.85 * alpha);
  painter.lineBetween(moved(tail, side, 1).x, moved(tail, side, 1).y, at.x, at.y);
}

/** Where barb `index` of `count` sticks in `hit`'s flanks, alternating sides, and the side. */
function woundOf(hit: ImpactHit, index: number, count: number): { at: Point; side: number } {
  const side = index % 2 === 0 ? 1 : -1;
  const up = 0.35 + 0.35 * ((index + 0.5) / count);
  return { at: { x: hit.at.x + side * BODY * 0.85, y: hit.at.y - hit.tall * up }, side };
}

/** The bodies the barbs fly to: every one the signet bled, not one only healed. */
function barbed(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => !hit.healed || hit.damage >= 1);
}

/**
 * Barbed Signet (#5354): no cast smoke, a signet is not a spell. The
 * sacrifice drips off the hand and the barbs fly from it to every body it
 * bled (its hits are the Bleeding it applies, it deals no damage), three
 * in the first and two in each other, stick in the flanks with a drip from
 * each wound, and dissolve to smoke curling down.
 */
export const BARBED_SIGNET: SkillSignature = capped({
  impact: {
    life: () => BARB_LIFE,
    paintGround(painter, frame) {
      if (frame.age >= BARB_LIFE) {
        return;
      }
      const { size, alpha } = poolBeat(frame, BARB_GO, 0.3, BARB_LIFE);
      for (const hit of barbed(frame)) {
        smokePool(painter, { x: hit.at.x, y: hit.at.y + 2 }, 3 + 5 * size, alpha);
      }
    },
    paintAir(painter, frame) {
      const hand = frame.caster;
      const fly = frame.reducedMotion ? 1 : clamp01(frame.age / BARB_FLIGHT);
      const shown = frame.reducedMotion ? 1 : 1 - clamp01((frame.age - BARB_GO) / BARB_GONE);
      if (hand !== undefined) {
        const rnd = seeded(frame.seed + 40);
        for (let drop = 0; drop < SACRIFICE_DROPS; drop += 1) {
          const fall = (frame.reducedMotion ? 0.4 : clamp01(frame.age / 0.4)) * (0.6 + 0.4 * rnd());
          const at = { x: hand.x + (drop - 2) * 1.6, y: hand.y + 2 + 12 * fall };
          droplet(painter, at, 1, { x: 0, y: 1 }, frame.reducedMotion ? 0 : 0.5, shown);
        }
      }
      for (const [index, hit] of barbed(frame).entries()) {
        const count = index === 0 ? 3 : 2;
        for (let one = 0; one < count; one += 1) {
          const wound = woundOf(hit, one, count);
          const from = hand ?? wound.at;
          const at =
            hand === undefined
              ? wound.at
              : between(from, wound.at, fly, 3 * Math.sin(fly * Math.PI));
          const d = hand === undefined ? { x: -wound.side, y: 0 } : towards(from, wound.at);
          barb(painter, at, d, shown);
          if (fly >= 1) {
            drips(painter, wound.at, 1, seeded(hitSeed(frame, index) + one), 3, shown);
          }
        }
        if (!frame.reducedMotion && frame.age >= BARB_GO) {
          darkSmoke(
            painter,
            chestOf(hit),
            hit.at.y + 2,
            hitSeed(frame, index) + 70,
            clamp01((frame.age - BARB_GO) / BARB_GONE),
            shown,
          );
        }
      }
    },
    bounds: boundsAround,
  },
});
