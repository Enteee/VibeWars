/**
 * Blood Magic's hexes and takes (#5354, ADR-0070), Necromancer slice 2A of
 * #5273 and the second of the Dark family, in #5332's language: Dark is
 * taking, its smoke curls down and pools, its blood is dark, cool and small
 * (docs/art/5273-dark-statuses-study.md).
 *
 * The Dark hex is a leech: its head in the right shoulder slot with a
 * maroon bead in it, its body curling down the outside of the right flank,
 * hugging the rim, and a smoke pool under the feet. The leech and the pool
 * are drawn from the body alone, never the status's seed or its own clock,
 * so every Dark hex on one body draws the same leech over itself and three
 * hexes still wear one. Each hex adds a second mark at a place of its own:
 * the siphon, the maw, the collar, the chest ring, the bound hand, the bond.
 *
 * A hex that takes answers its trigger with the bite: the mark pulses and
 * three beads are drawn out of the chest along a short lit thread into it.
 * The trigger is logged under the hex's own skill id, the wearer among its
 * damaged hits; `caster` on that frame is the hex's caster, who may stand
 * across the map, so nothing is ever drawn from it. The cast arrives under
 * the same id as a `marked` hit with no damage, and the bite paints nothing.
 *
 * A worn mark ends by sliding down into its pool: smoke never rises. On the
 * body every mark is lit along its upper edge; on the ground it keeps
 * `dark-strikes.ts`'s thin, faint rim. Nothing reaches past r+6 over the
 * body, under its bars. Every look is pure: the same frame paints the same
 * shapes. Under reduced motion each holds one still: no siphon pass, no
 * orbit, no bead on the bond, no barb flight.
 */

import {
  across,
  airFade,
  between,
  DARK_DEEP,
  DARK_GREEN,
  DARK_GREEN_DEEP,
  DARK_PULSE,
  DARK_RIM,
  DARK_SMOKE,
  darkPulse,
  darkSmoke,
  droplet,
  eyesOf,
  hitSeed,
  lifeThread,
  MAROON,
  MAROON_LIT,
  moved,
  seeded,
  smokePool,
  tendril,
  threadBeat,
  towards,
  wavePath,
  westOf,
} from "./dark-strikes.js";
import { darkPalm, gazeBeam } from "./dark-steals.js";
import { ELITE_GOLD } from "./elite-moments.js";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import {
  bodyBounds,
  boundsAround,
  capped,
  chestOf,
  clamp01,
  easeOut,
  elapsed,
  holds,
  none,
  shoulder,
  TURN,
  upBody,
} from "./signature-kit.js";
import type {
  CastArt,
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

/** How long a mark takes to form after it lands, s: the study's 400 ms cast beat. */
const FORM_SECONDS = 0.4;
/** How long a worn mark takes to sink, s. */
export const END_SECONDS = 0.6;
/** How flat a mark on the ground lies: its depth for its width. */
export const FLAT = 0.42;
/** The enchantment ring's brass, as the renderer draws it: what Strip Enchantment tears. */
export const RING_BRASS = 0xe8c27a;
/** The thin lit edge every on-body mark keeps along its top, px. */
export const LIT = 0.8;

/** How far it has formed on the body, 0..1: whole under reduced motion. */
export function formedOf(frame: OnBodyFrame): number {
  return frame.reducedMotion ? 1 : easeOut(clamp01(elapsed(frame) / FORM_SECONDS));
}

/** `count` points round `at`, `radius` px and `deep` of it tall, from angle `from` to `to`. */
export function arc(
  at: Point,
  radius: number,
  deep: number,
  from: number,
  to: number,
  count = 9,
): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = from + ((to - from) * index) / (count - 1);
    return { x: at.x + Math.cos(angle) * radius, y: at.y + Math.sin(angle) * radius * deep };
  });
}

/** A smoke disc on the body, `radius` px: its violet-black edge, its smoke and its lit top. */
export function smokeBead(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  alpha: number,
): void {
  painter.fillStyle(DARK_DEEP, 0.85 * alpha);
  painter.fillCircle(at.x, at.y, radius * 1.25);
  painter.fillStyle(DARK_SMOKE, alpha);
  painter.fillCircle(at.x, at.y, radius);
  painter.lineStyle(LIT, DARK_RIM, 0.85 * alpha);
  painter.strokePoints(arc(at, radius * 1.1, 1, Math.PI * 1.1, Math.PI * 1.9, 5), false);
}

/** A smoke line on the body: its dark core, the smoke, and the lit edge along its top. */
export function smokeLine(
  painter: SignaturePainter,
  points: readonly Point[],
  width: number,
  alpha: number,
  closed = false,
): void {
  painter.lineStyle(width + 1, DARK_DEEP, 0.85 * alpha);
  painter.strokePoints(points, closed);
  painter.lineStyle(width, DARK_SMOKE, alpha);
  painter.strokePoints(points, closed);
  painter.lineStyle(LIT, DARK_RIM, 0.85 * alpha);
  painter.strokePoints(
    points.map((point) => ({ x: point.x, y: point.y - width * 0.5 })),
    closed,
  );
}

// --- The leech and its pool -------------------------------------------------

/** The leech's head, radii, and its four body segments' share of it, thinning toward the tail. */
const LEECH_HEAD = 0.21;
const LEECH_SEGMENTS = [0.85, 0.7, 0.55, 0.42];
/** Where its body hugs the rim, radii out, and the waist its tail reaches, share of the height. */
const LEECH_RIM = 1.12;
const LEECH_WAIST = 0.4;
/** The pool under the feet: its half-width, radii, and how far below the feet it lies. */
const POOL = 1.15;
export const POOL_DROP = 0.35;

/** The leech's head: the right shoulder slot, the hex's since Mark of Rodgort. */
export function slotOf(frame: OnBodyFrame): Point {
  return shoulder(frame.at, frame.radius, frame.tall, 1);
}

/**
 * The leech on a body, `scale` of its size, `grown` of the way down from its
 * head and `slid` of the way down into the pool. Each Dark hex on a body
 * draws its own, from the body and the match clock only, so two formed
 * leeches at one scale lie on each other; a growing or larger one does not,
 * and stacked pools compound their alpha.
 */
function paintLeech(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  grown: number,
  alpha: number,
  scale = 1,
  slid = 0,
): void {
  if (alpha <= 0 || grown <= 0) {
    return;
  }
  const r = frame.radius;
  const head = slotOf(frame);
  const waist = upBody(frame, LEECH_WAIST, LEECH_RIM);
  const drop = slid * (frame.at.y - waist.y);
  // A slow writhe on the match clock, the same for every hex on the body.
  const writhe = frame.reducedMotion ? 0 : Math.sin(frame.clock * 2.2);
  for (let index = LEECH_SEGMENTS.length - 1; index >= 0; index -= 1) {
    const t = (index + 1) / LEECH_SEGMENTS.length;
    if (t > grown + 0.01) {
      continue;
    }
    const at = between(head, waist, t);
    const bow = Math.sin(t * Math.PI) * (0.6 + 0.3 * writhe);
    smokeBead(
      painter,
      { x: at.x + bow, y: at.y + drop },
      r * LEECH_HEAD * scale * (LEECH_SEGMENTS[index] ?? 0),
      alpha,
    );
  }
  const at = { x: head.x, y: head.y + drop };
  smokeBead(painter, at, r * LEECH_HEAD * scale, alpha);
  droplet(painter, at, 1.1 * scale, { x: 0, y: 1 }, 0, alpha);
}

/** The pool under the feet, grown `formed` of the way and `spread` wider as it goes. */
export function paintPool(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
  spread = 0,
): void {
  const at = { x: frame.at.x, y: frame.at.y + POOL_DROP * frame.radius };
  smokePool(painter, at, frame.radius * POOL * formed * (1 + 0.15 * spread), 0.85 * alpha);
}

/** What a hex draws besides the leech: its second mark, `formed` 0..1 and at `alpha`. */
export type Mark = (
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
) => void;

/** How a hex's second mark plays its end, `t` 0..1 of the way through. */
export type MarkEnd = (painter: SignaturePainter, frame: OnBodyFrame, t: number) => void;

/** The end beat's frame: the look's own time held, its status still worn. */
export function lastOf(frame: OnBodyFrame): OnBodyFrame {
  return { ...frame, endsAt: null };
}

/** A hex's art: the pool under the body, the leech `scale` large and `mark` over it, and the sink. */
export function hex(
  mark: Mark,
  options: { scale?: number; under?: Mark; end?: MarkEnd; reach?: number } = {},
): OnBodyArt {
  const scale = options.scale ?? 1;
  const under = options.under ?? none;
  return {
    paintUnder(painter, frame) {
      if (holds(frame)) {
        const formed = formedOf(frame);
        paintPool(painter, frame, formed, 1);
        under(painter, frame, formed, 1);
      }
    },
    paintOver(painter, frame) {
      if (holds(frame)) {
        const formed = formedOf(frame);
        paintLeech(painter, frame, formed, 1, scale);
        mark(painter, frame, formed, 1);
      }
    },
    bounds: bodyBounds(options.reach ?? 1.6, 8),
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        // The leech slides down into the pool, which spreads thin and goes; under
        // reduced motion it stands half slid and fades.
        const slid = frame.reducedMotion ? 0.5 : easeOut(t);
        const last = lastOf(frame);
        paintPool(painter, last, 1, 1 - t, slid);
        paintLeech(painter, last, 1, 1 - t, scale, slid);
        if (options.end === undefined) {
          mark(painter, { ...last, at: { x: last.at.x, y: last.at.y + slid * 6 } }, 1, 1 - t);
        } else {
          options.end(painter, last, t);
        }
      },
    },
  };
}

// --- The bite -----------------------------------------------------------------

/** How long a bite plays, s, and the thread's beads. */
const BITE_SECONDS = 0.3;
const BITE_BEADS = 3;
/** Where the bite stands under reduced motion: the beads halfway, the pulse whole. */
const BITE_STILL = 0.5;

/** The bodies a bite takes from: those it hurt. A cast's own `marked` hit, and the caster's heal, are neither. */
export function bitten(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.damage >= 1);
}

/** How far through its beat a bite is, 0..1: held under reduced motion. */
function biteBeat(frame: ImpactFrame): number {
  return frame.reducedMotion ? BITE_STILL : clamp01(frame.age / BITE_SECONDS);
}

/**
 * A hit's body, as an on-body mark sees it: its feet, its height and a
 * body's radius. Never an area's: that would set an area strike's marks out
 * past the body (#5378).
 */
export function wearerOf(frame: ImpactFrame, hit: ImpactHit): OnBodyFrame {
  return {
    // No status: a mark drawn for a strike.
    statusId: "",
    at: hit.at,
    tall: hit.tall,
    radius: Math.min(ACTOR_RADIUS, hit.tall > 0 ? hit.tall : ACTOR_RADIUS),
    moving: undefined,
    facing: hit.facing,
    clock: 0,
    startedAt: null,
    endsAt: null,
    reducedMotion: frame.reducedMotion,
    guardBeat: undefined,
    turnBeat: undefined,
    worn: [],
    wornStartedAt: new Map(),
    castProgress: null,
    castType: null,
    castSkillId: null,
    backfiredAt: null,
    firedAt: null,
    renewedAt: null,
    spentBy: null,
    endedBySwing: false,
    // Nothing a strike draws reads it.
    health: 1,
    releasedBy: null,
    stoppedKnockdown: false,
    hexed: false,
    minion: undefined,
    bound: 0,
    tip: undefined,
    seed: 0,
  };
}

/** Three beads drawn along a short lit thread from `from` into `to`, `k` of the way. */
export function beadThread(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  k: number,
  alpha: number,
  abreast = 0,
): void {
  painter.lineStyle(1.6, DARK_DEEP, 0.6 * alpha);
  painter.lineBetween(from.x, from.y, to.x, to.y);
  painter.lineStyle(LIT, DARK_RIM, 0.8 * alpha);
  painter.lineBetween(from.x, from.y - 0.8, to.x, to.y - 0.8);
  const d = towards(from, to);
  const side = across(d);
  for (let index = 0; index < BITE_BEADS; index += 1) {
    const t = clamp01(k - index * 0.22);
    if (t <= 0 || t >= 1) {
      continue;
    }
    const at = between(from, to, t);
    for (const lane of abreast > 0 ? [-abreast, abreast] : [0]) {
      droplet(painter, moved(at, side, lane), 1, d, 0, alpha);
    }
  }
}

/**
 * The bite (#5354): on each body the hex hurt, the mark at `markAt` pulses
 * and three beads are drawn from the chest into it; `extra` adds the hex's
 * own beat. Never from `frame.caster`, the hex's caster.
 */
function bite(
  markAt: (wearer: OnBodyFrame) => Point,
  extra: (painter: SignaturePainter, wearer: OnBodyFrame, t: number) => void = none,
): ImpactArt {
  return {
    life: () => BITE_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.age >= BITE_SECONDS) {
        return;
      }
      const t = biteBeat(frame);
      for (const hit of bitten(frame)) {
        const wearer = wearerOf(frame, hit);
        const mark = markAt(wearer);
        extra(painter, wearer, t);
        // The beads leave the chest as the mark swells, and are in by its end.
        beadThread(painter, upBody(wearer, 0.55), mark, Math.min(1, t * 1.6 + 0.1), 1 - 0.5 * t);
        darkPulse(painter, mark, 3.2, frame.reducedMotion ? 1 : 1 - t);
      }
    },
    bounds: boundsAround,
  };
}

// --- The Dark cast ------------------------------------------------------------

/** Smoke at the casting hand, curling down into a pool at the feet; `heavy` for the long casts. */
function darkCast(heavy: boolean): CastArt {
  const pool = heavy ? 11 : 7;
  return {
    paintGround(painter, frame) {
      if (frame.beat.phase !== "casting") {
        return;
      }
      const grow = frame.reducedMotion ? 1 : frame.beat.progress;
      // The long cast pools before the spell lands; a short one only starts to.
      smokePool(painter, frame.feet, pool * (heavy ? grow : 0.4 + 0.6 * grow), 0.7 * grow);
    },
    paintAir(painter, frame) {
      if (frame.beat.phase !== "casting") {
        return;
      }
      const grow = frame.reducedMotion ? 1 : frame.beat.progress;
      const { hand } = frame;
      painter.fillStyle(DARK_DEEP, 0.45 + 0.2 * grow);
      painter.fillCircle(hand.x, hand.y, 3.4 + 2 * grow);
      painter.fillStyle(DARK_SMOKE, 0.8);
      painter.fillCircle(hand.x, hand.y, 2.4 + 1.4 * grow);
      painter.fillStyle(DARK_PULSE, 0.7);
      painter.fillCircle(hand.x, hand.y, 0.9 + 0.4 * grow);
      if (!frame.reducedMotion) {
        const k = (frame.clock * 1.2) % 1;
        darkSmoke(painter, hand, frame.feet.y, frame.seed, k, 0.7 * grow, heavy ? 3 : 2);
      }
    },
  };
}

export const DARK_CAST = darkCast(false);
export const HEAVY_CAST = darkCast(true);

// --- Life Siphon and Life Transfer: the siphon ------------------------------

/** How often the siphon draws its beads, s, and the share of that its pass takes. */
const SIPHON_EVERY = 1.5;
const SIPHON_PASS = 0.45;

/** The siphon: a faint lit thread from the chest into the leech's head, its beads drawn along it each pass. */
function siphon(abreast: number): Mark {
  return (painter, frame, formed, alpha) => {
    const chest = upBody(frame, 0.55, 0.35);
    const head = slotOf(frame);
    const shown = formed * alpha;
    if (frame.reducedMotion) {
      // One still: the thread standing with its beads in place.
      beadThread(painter, chest, head, 0.7, shown, abreast);
      return;
    }
    const pass = (elapsed(frame) % SIPHON_EVERY) / SIPHON_EVERY;
    if (pass < SIPHON_PASS) {
      beadThread(painter, chest, head, (pass / SIPHON_PASS) * 1.44, shown, abreast);
    } else {
      painter.lineStyle(LIT, DARK_RIM, 0.35 * shown);
      painter.lineBetween(chest.x, chest.y, head.x, head.y);
    }
  };
}

/** Life Siphon (#5354): the leech and the siphon, three beads drawn into it every 1.5 s. */
export const LIFE_SIPHON: SkillSignature = { onBody: hex(siphon(0)) };

/** Life Transfer's leech, a third larger; how long its elite edge shows, s, and how far out, px. */
const TRANSFER_SCALE = 4 / 3;
export const ELITE_SECONDS = 1;
const ELITE_OUT = 5;

/** The elite's gold edge round the feet at r+5, for its first second; never under reduced motion. */
export function eliteEdge(painter: SignaturePainter, frame: OnBodyFrame): void {
  const since = elapsed(frame);
  if (frame.reducedMotion || since >= ELITE_SECONDS) {
    return;
  }
  const shape = ellipse(
    { x: frame.at.x, y: frame.at.y + POOL_DROP * frame.radius },
    frame.radius + ELITE_OUT,
    FLAT,
  );
  painter.lineStyle(1.2, ELITE_GOLD, 0.8 * (1 - since / ELITE_SECONDS));
  painter.strokePoints(shape, true);
}

/**
 * Life Transfer (#5354, elite): a larger leech and a double siphon, two beads
 * abreast, on every body it hexed; every leech slides down together.
 */
export const LIFE_TRANSFER: SkillSignature = {
  onBody: hex(siphon(1.2), {
    scale: TRANSFER_SCALE,
    under: (painter, frame) => {
      eliteEdge(painter, frame);
    },
    reach: 1.7,
  }),
};

// --- Soul Leech: the maw ------------------------------------------------------

/** The maw's three fangs on the head's lower edge: shut while worn, open as it bites. */
function paintMaw(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  open: number,
  alpha: number,
): void {
  const head = slotOf(frame);
  const size = frame.radius * LEECH_HEAD;
  const lip = head.y + size * 0.7;
  const long = size * (0.55 + 0.6 * open);
  for (const offset of [-0.6, 0, 0.6]) {
    const x = head.x + offset * size;
    painter.fillStyle(DARK_DEEP, alpha);
    painter.fillTriangle(x - 0.9, lip, x + 0.9, lip, x, lip + long);
    painter.lineStyle(0.5, DARK_RIM, 0.7 * alpha);
    painter.lineBetween(x - 0.9, lip, x, lip + long);
  }
  painter.fillStyle(DARK_PULSE, (0.5 + 0.4 * open) * alpha);
  painter.fillCircle(head.x + 0.3 * size, lip + long * 0.4, 0.6);
}

/** Soul Leech (#5354, elite): a leech with a maw, mouth shut; it bites when the foe casts. */
export const SOUL_LEECH: SkillSignature = capped({
  onBody: hex((painter, frame, formed, alpha) => {
    paintMaw(painter, frame, 0, formed * alpha);
  }),
  impact: bite(slotOf, (painter, wearer, t) => {
    paintMaw(painter, wearer, 1 - t, 1);
  }),
});

// --- Spoil Victor: the collar ------------------------------------------------

/** The collar round the neck: its half-width, radii, its height, share of the body's, and how flat. */
const COLLAR = 0.55;
const COLLAR_AT = 0.8;
const COLLAR_FLAT = 0.35;

/** The collar, `tight` 0..1 drawn in narrower and thicker, its knot at the front. */
function paintCollar(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  tight: number,
  alpha: number,
): void {
  const neck = upBody(frame, COLLAR_AT);
  const half = frame.radius * COLLAR * (1 - 0.2 * tight);
  smokeLine(painter, ellipse(neck, half, COLLAR_FLAT), 1.6 + 1.2 * tight, alpha, true);
  const knot = { x: neck.x, y: neck.y + half * COLLAR_FLAT };
  droplet(painter, knot, 1.3 + 0.6 * tight, { x: 0, y: 1 }, 0, alpha);
}

/** Spoil Victor (#5354, elite): the leech and a collar; it tightens and bites when the foe strikes the weaker. */
export const SPOIL_VICTOR: SkillSignature = capped({
  onBody: hex((painter, frame, formed, alpha) => {
    paintCollar(painter, frame, 0, formed * alpha);
  }),
  impact: bite(slotOf, (painter, wearer, t) => {
    const tight = wearer.reducedMotion ? 1 : Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.5);
    paintCollar(painter, wearer, tight, 1);
    // Two beads squeezed down from the knot.
    const neck = upBody(wearer, COLLAR_AT);
    const knot = { x: neck.x, y: neck.y + wearer.radius * COLLAR * COLLAR_FLAT };
    for (const side of [-1, 1]) {
      droplet(
        painter,
        { x: knot.x + side * 1.6, y: knot.y + 2 + 5 * t },
        0.9,
        { x: 0, y: 1 },
        t,
        1,
      );
    }
  }),
});

// --- Mark of Fury: the chest ring ----------------------------------------------

/** The ring on the chest, radii, and the gap it leaves open at its lower right, rad. */
const FURY_RING = 0.39;
const FURY_GAP = 0.7;
/** How far its arcs fall at the end, px. */
const FURY_FALL = 12;

/** The open smoke ring on the chest, lit on its upper left, a bead at its top. */
function paintFury(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const chest = upBody(frame, 0.5);
  const radius = frame.radius * FURY_RING;
  const from = FURY_GAP / 2 + Math.PI * 0.25;
  const to = from + (TURN - FURY_GAP) * formed;
  painter.lineStyle(2.4, DARK_DEEP, 0.85 * alpha);
  painter.strokePoints(arc(chest, radius, 1, from, to, 16), false);
  painter.lineStyle(1.6, DARK_SMOKE, alpha);
  painter.strokePoints(arc(chest, radius, 1, from, to, 16), false);
  painter.lineStyle(LIT, DARK_RIM, 0.9 * alpha);
  painter.strokePoints(arc(chest, radius + 0.6, 1, Math.PI, Math.PI * 1.5, 6), false);
  if (formed >= 1) {
    droplet(painter, { x: chest.x, y: chest.y - radius }, 1.1, { x: 0, y: 1 }, 0, alpha);
  }
}

/**
 * Mark of Fury (#5354): the leech and an open ring on the chest. It takes
 * nothing and has no message; at its end the ring breaks into three arcs
 * that fall as the leech slides down.
 */
export const MARK_OF_FURY: SkillSignature = {
  onBody: hex(paintFury, {
    end(painter, frame, t) {
      const chest = upBody(frame, 0.5);
      const radius = frame.radius * FURY_RING;
      const fall = frame.reducedMotion ? 0.5 : t * t;
      for (let piece = 0; piece < 3; piece += 1) {
        const from = (piece * TURN) / 3 + 0.2;
        const drift = (piece - 1) * 2 * fall;
        const at = { x: chest.x + drift, y: chest.y + FURY_FALL * fall };
        smokeLine(painter, arc(at, radius, 1, from, from + TURN / 3 - 0.5, 6), 1.4, 1 - t);
      }
    },
  }),
};

// --- Mark of Subversion: the bound hand -----------------------------------------

/** The off hand the loops bind: radii across to the left, share of the height up. */
const OFF_HAND_SIDE = -0.95;
const OFF_HAND_AT = 0.45;

export function offHandOf(frame: OnBodyFrame): Point {
  return upBody(frame, OFF_HAND_AT, OFF_HAND_SIDE);
}

/** Three smoke loops wound round the off hand, lit along their tops, and a deep knot. */
function paintBinding(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const hand = offHandOf(frame);
  const loops = Math.max(1, Math.ceil(3 * formed));
  for (let loop = 0; loop < loops; loop += 1) {
    const at = { x: hand.x, y: hand.y + (loop - 1) * 2.2 };
    smokeLine(painter, ellipse(at, 3.2, 0.4), 1, alpha, true);
  }
  painter.fillStyle(DARK_DEEP, alpha);
  painter.fillCircle(hand.x + 2.6, hand.y, 1.6);
  painter.fillStyle(MAROON, 0.9 * alpha);
  painter.fillCircle(hand.x + 2.6, hand.y, 0.8);
}

/** Mark of Subversion (#5354): the leech and the bound hand; when its spell fails, the hand bites. */
export const MARK_OF_SUBVERSION: SkillSignature = capped({
  onBody: hex((painter, frame, formed, alpha) => {
    paintBinding(painter, frame, formed, formed * alpha);
  }),
  impact: bite(offHandOf, (painter, wearer, t) => {
    const hand = offHandOf(wearer);
    darkPalm(painter, hand, 0.7 + 0.3 * (1 - t), MAROON, 1 - 0.6 * t);
    paintBinding(painter, wearer, 1, 1);
    // The bound hand drops two beads.
    for (const side of [-1, 1]) {
      droplet(
        painter,
        { x: hand.x + side * 1.4, y: hand.y + 3 + 6 * t },
        0.9,
        { x: 0, y: 1 },
        t,
        1,
      );
    }
  }),
});

// --- Blood Bond: the gift ---------------------------------------------------------

/** How long a gift's pulse beats, s, and the bond's tendril at the cast. */
const GIFT_SECONDS = 0.25;
const BOND_SECONDS = 0.5;

/** The bond's stub on the ground: a low tendril leaving the pool, a bead sliding along it. */
function paintBondStub(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const r = frame.radius;
  const from = { x: frame.at.x - 0.7 * r, y: frame.at.y + POOL_DROP * r + 0.25 * r };
  const to = { x: frame.at.x - 1.45 * r, y: frame.at.y + POOL_DROP * r + 0.45 * r };
  const path = wavePath(from, between(from, to, formed), 1.2, -1, seeded(7));
  tendril(painter, path, 2, 0.9 * alpha);
  if (!frame.reducedMotion && formed >= 1) {
    const k = (elapsed(frame) * 0.8) % 1;
    droplet(painter, between(from, to, k), 1, towards(from, to), 0, alpha);
  }
}

/**
 * Blood Bond (#5354): a leech on each bonded foe, the bond leaving its pool.
 * The gift: a bead and a lit maroon pulse at the feet of every body it
 * healed. The cast lays a short-lived tendril along the ground between the
 * foes it bonded.
 */
export const BLOOD_BOND: SkillSignature = capped({
  onBody: hex(none, { under: paintBondStub }),
  impact: {
    life: () => BOND_SECONDS,
    paintGround(painter, frame) {
      if (frame.age >= BOND_SECONDS) {
        return;
      }
      const marked = frame.hits.filter((hit) => hit.marked && hit.damage < 1);
      const alpha = frame.reducedMotion ? 1 : 1 - clamp01(frame.age / BOND_SECONDS);
      const k = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / 0.2));
      for (let index = 1; index < marked.length; index += 1) {
        const from = marked[index - 1]?.at;
        const to = marked[index]?.at;
        if (from !== undefined && to !== undefined) {
          const path = wavePath(from, between(from, to, k), 2, -1, seeded(hitSeed(frame, index)));
          tendril(painter, path, 2, alpha);
        }
      }
    },
    paintAir(painter, frame) {
      const t = frame.reducedMotion ? 0.3 : clamp01(frame.age / GIFT_SECONDS);
      if (t >= 1) {
        return;
      }
      for (const hit of frame.hits.filter((each) => each.healed > 0 && each.damage < 1)) {
        const feet = { x: hit.at.x, y: hit.at.y + 2 };
        painter.lineStyle(1.2, MAROON_LIT, 0.9 * (1 - t));
        painter.strokePoints(ellipse(feet, 4 + 6 * t, FLAT), true);
        darkPulse(painter, feet, 2.4, 1 - t);
        droplet(painter, { x: feet.x, y: feet.y - 6 * (1 - t) }, 1.3, { x: 0, y: 1 }, 1 - t, 1);
      }
    },
    bounds: boundsAround,
  },
});

// --- Strip Enchantment: the tear ------------------------------------------------

/** How long the tear takes, s, and how far its arcs lift, px. */
export const TEAR_SECONDS = 0.2;
const TEAR_LIFT = 8;
/** The thread back to the hand: when it leaves and how long it runs, s. */
const STRIP_THREAD_AT = 0.1;
const STRIP_THREAD = 0.3;

/** How far a tear's arcs move out from the ring as they lift, px. */
const TEAR_OUT = 3;

/** What a tear draws on each of its arcs besides the brass: its points, and the way out of the ring. */
export type TearEdge = (
  painter: SignaturePainter,
  points: readonly Point[],
  out: Point,
  alpha: number,
) => void;

/**
 * The tear on `hit`: its brass ring in `arcs` smoke-wrapped arcs lifting off
 * it, `t` of the way, beads falling between, `edge` on each arc.
 */
export function tear(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  index: number,
  t: number,
  alpha: number,
  arcs = 2,
  edge: TearEdge = none,
): void {
  const r = wearerOf(frame, hit).radius;
  const ring = { x: hit.at.x, y: hit.at.y + POOL_DROP * r };
  const share = TURN / arcs;
  for (let piece = 0; piece < arcs; piece += 1) {
    // From the left, as Strip Enchantment's two halves always went.
    const middle = Math.PI + piece * share;
    const at = {
      x: ring.x + Math.cos(middle) * TEAR_OUT * t,
      y: ring.y + Math.sin(middle) * TEAR_OUT * FLAT * t - TEAR_LIFT * t,
    };
    const from = middle - share * 0.45;
    const points = arc(at, r + 3, FLAT, from, from + share * 0.9, 8);
    tendril(painter, points, 2.2, 0.7 * alpha);
    painter.lineStyle(1.2, RING_BRASS, 0.95 * alpha);
    painter.strokePoints(points, false);
    edge(painter, points, { x: Math.cos(middle), y: Math.sin(middle) }, alpha);
  }
  const rnd = seeded(hitSeed(frame, index));
  for (let bead = 0; bead < 3; bead += 1) {
    const x = ring.x + (rnd() - 0.5) * 6;
    droplet(
      painter,
      { x, y: ring.y - TEAR_LIFT * t + 6 * t * (0.5 + rnd()) },
      0.9,
      { x: 0, y: 1 },
      t,
      alpha,
    );
  }
}

/**
 * Strip Enchantment (#5354): the brass ring tears into two smoke-wrapped arcs
 * lifting off each body it stripped, beads falling between them, and a life
 * thread runs from the chest to the caster's hand. A strip that removed
 * nothing has no hits, and draws nothing.
 */
export const STRIP_ENCHANTMENT: SkillSignature = capped({
  cast: DARK_CAST,
  impact: {
    life: () => 0.6,
    paintGround: none,
    paintAir(painter, frame) {
      const t = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / TEAR_SECONDS));
      const alpha = airFade(frame);
      const beat = threadBeat(frame, STRIP_THREAD_AT, STRIP_THREAD);
      for (const [index, hit] of bitten(frame).entries()) {
        tear(painter, frame, hit, index, t, alpha);
        if (frame.caster !== undefined) {
          lifeThread(painter, chestOf(hit), frame.caster, hitSeed(frame, index), beat);
        }
      }
      if (frame.caster !== undefined && bitten(frame).length > 0) {
        darkPulse(painter, frame.caster, 5, beat.pulse);
      }
    },
    bounds: boundsAround,
  },
});

// --- Jaundiced Gaze: the green bead -----------------------------------------------

/** The casting hand the green bead sits on: radii across to the right, share of the height up. */
const HAND_SIDE = 0.95;
const HAND_AT = 0.45;

/** The green bead on the casting hand, two green wisps hanging off it, `sink` px down. */
function paintJaundice(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
  sink = 0,
): void {
  const hand = upBody(frame, HAND_AT, HAND_SIDE);
  const at = { x: hand.x, y: hand.y + sink };
  const sway = frame.reducedMotion ? 0 : Math.sin(elapsed(frame) * 2.5) * 0.8;
  for (const side of [-1, 1]) {
    painter.lineStyle(0.9, DARK_GREEN_DEEP, 0.8 * alpha);
    painter.strokePoints(
      [
        at,
        { x: at.x + side * 1.2 + sway, y: at.y + 3 * formed },
        { x: at.x + side * 0.6 - sway, y: at.y + 6 * formed },
      ],
      false,
    );
  }
  painter.fillStyle(DARK_GREEN_DEEP, 0.9 * alpha);
  painter.fillCircle(at.x, at.y, 2.2 * formed);
  painter.fillStyle(DARK_GREEN, alpha);
  painter.fillCircle(at.x, at.y, 1.6 * formed);
  painter.lineStyle(LIT, DARK_RIM, 0.8 * alpha);
  painter.strokePoints(arc(at, 2.3 * formed, 1, Math.PI * 1.1, Math.PI * 1.9, 5), false);
}

/**
 * Jaundiced Gaze (#5354): the caster's green bead and wisps on its casting
 * hand while the next enchantment comes cheaper; at the end it drops off the
 * hand and goes. The stolen ring is not in the frame: a removal is not counted.
 */
export const JAUNDICED_GAZE: SkillSignature = {
  cast: DARK_CAST,
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (holds(frame)) {
        paintJaundice(painter, frame, formedOf(frame), 1);
      }
    },
    bounds: bodyBounds(1.4, 8),
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        const sink = frame.reducedMotion ? 3 : 8 * t * t;
        paintJaundice(painter, lastOf(frame), 1, 1 - t, sink);
      },
    },
  },
};

// --- Vampiric Spirit: the orbit ----------------------------------------------------

/** The orbit round the chest: its half-width, radii, how flat, and one lap, s. */
const ORBIT = 0.95;
const ORBIT_FLAT = 0.4;
const ORBIT_LAP = 3;
const ORBIT_BEADS = 3;

/** The orbiting beads, each with a lit wisp trailing it; `back` paints those behind the body. */
function paintOrbit(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
  back: boolean,
  inward = 0,
): void {
  const chest = upBody(frame, 0.55);
  const radius = frame.radius * ORBIT * formed * (1 - inward);
  const turn = frame.reducedMotion ? 0.3 : (elapsed(frame) / ORBIT_LAP) * TURN;
  for (let bead = 0; bead < ORBIT_BEADS; bead += 1) {
    const angle = turn + (bead * TURN) / ORBIT_BEADS;
    if (Math.sin(angle) < 0 !== back) {
      continue;
    }
    const at = {
      x: chest.x + Math.cos(angle) * radius,
      y: chest.y + Math.sin(angle) * radius * ORBIT_FLAT + inward * 4,
    };
    if (!frame.reducedMotion) {
      painter.lineStyle(LIT, DARK_RIM, 0.6 * alpha);
      painter.strokePoints(arc(chest, radius, ORBIT_FLAT, angle - 0.7, angle, 5), false);
    }
    droplet(painter, at, 1.3, { x: -Math.sin(angle), y: Math.cos(angle) }, 0, alpha);
  }
}

/** Vampiric Spirit's thread: when it arrives at the hand, s. */
const SPIRIT_THREAD = 0.3;

/**
 * Vampiric Spirit (#5354, elite): a life thread from the foe to the hand,
 * then three of its beads orbiting the caster's chest for 10 s, sinking into
 * it at the end.
 */
export const VAMPIRIC_SPIRIT: SkillSignature = capped({
  impact: {
    life: () => 0.6,
    paintGround: none,
    paintAir(painter, frame) {
      const beat = threadBeat(frame, 0, SPIRIT_THREAD);
      const struck = bitten(frame);
      for (const [index, hit] of struck.entries()) {
        const to = frame.caster ?? westOf(chestOf(hit));
        lifeThread(painter, chestOf(hit), to, hitSeed(frame, index), beat);
      }
      if (frame.caster !== undefined && struck.length > 0) {
        darkPulse(painter, frame.caster, 5, beat.pulse);
      }
    },
    bounds: boundsAround,
  },
  onBody: {
    paintUnder(painter, frame) {
      if (holds(frame)) {
        paintOrbit(painter, frame, formedOf(frame), 1, true);
      }
    },
    paintOver(painter, frame) {
      if (holds(frame)) {
        paintOrbit(painter, frame, formedOf(frame), 1, false);
        if (!frame.reducedMotion && elapsed(frame) < ELITE_SECONDS) {
          const shape = ellipse(upBody(frame, 0.55), frame.radius + ELITE_OUT, ORBIT_FLAT);
          painter.lineStyle(1.2, ELITE_GOLD, 0.8 * (1 - elapsed(frame) / ELITE_SECONDS));
          painter.strokePoints(shape, true);
        }
      }
    },
    bounds: bodyBounds(1.4, 8),
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        const inward = frame.reducedMotion ? 0.5 : easeOut(t);
        const last = lastOf(frame);
        paintOrbit(painter, last, 1, 1 - t, true, inward);
        paintOrbit(painter, last, 1, 1 - t, false, inward);
      },
    },
  },
});

// --- Blood Drinker: the thread to the mouth -------------------------------------------

/** How far under the eyes the mouth is, px. */
const MOUTH_UNDER_EYES = 3;

/** Blood Drinker (#5354): the heavier cast smoke, and the thread to the caster's mouth. */
export const BLOOD_DRINKER: SkillSignature = capped({
  cast: HEAVY_CAST,
  impact: {
    life: () => 0.6,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.caster === undefined) {
        return;
      }
      const eyes = eyesOf(frame.caster);
      const mouth = { x: eyes.x, y: eyes.y + MOUTH_UNDER_EYES };
      const beat = threadBeat(frame, 0, SPIRIT_THREAD);
      const struck = bitten(frame);
      for (const [index, hit] of struck.entries()) {
        lifeThread(painter, chestOf(hit), mouth, hitSeed(frame, index), beat);
      }
      if (struck.length > 0) {
        darkPulse(painter, mouth, 4, beat.pulse);
      }
    },
    bounds: boundsAround,
  },
});

// --- Oppressive Gaze: the press ------------------------------------------------------

/** The gaze's reach, s, the slab's fall, s, and its half-width, radii. */
const PRESS_GAZE = 0.1;
const PRESS_FALL = 0.2;
const SLAB = 0.6;
/** How far over the shoulders the slab forms, px, and the burst at the chest, px. */
const SLAB_OVER = 5;
const PRESS_BURST = 4;

/**
 * Oppressive Gaze (#5354): the gaze beam onto the first foe, and a smoke slab
 * forming over every foe it hurt and coming down onto its shoulders,
 * squirting smoke down its flanks and a small burst at its chest.
 */
export const OPPRESSIVE_GAZE: SkillSignature = capped({
  impact: {
    life: () => 0.6,
    paintGround: none,
    paintAir(painter, frame) {
      const struck = bitten(frame);
      const first = struck[0];
      if (first === undefined) {
        return;
      }
      const alpha = airFade(frame);
      if (frame.caster !== undefined) {
        const eyes = eyesOf(frame.caster);
        const reach = frame.reducedMotion ? 1 : clamp01(frame.age / PRESS_GAZE);
        gazeBeam(painter, eyes, between(eyes, chestOf(first), reach), 2.2, 0.6 * alpha, true);
      }
      const fall = frame.reducedMotion
        ? 1
        : easeOut(clamp01((frame.age - PRESS_GAZE) / PRESS_FALL));
      const landed = frame.reducedMotion
        ? 0.5
        : clamp01((frame.age - PRESS_GAZE - PRESS_FALL) / 0.2);
      for (const hit of struck) {
        const r = wearerOf(frame, hit).radius;
        const shoulders = hit.at.y - hit.tall * 0.85;
        const y = shoulders - SLAB_OVER * (1 - fall);
        const half = r * SLAB * (1 + 0.15 * landed);
        const slab = [
          { x: hit.at.x - half, y },
          { x: hit.at.x + half, y },
          { x: hit.at.x + half * 0.9, y: y + 3 - landed },
          { x: hit.at.x - half * 0.9, y: y + 3 - landed },
        ];
        painter.fillStyle(DARK_DEEP, 0.7 * alpha);
        painter.fillPoints(
          slab.map((point) => ({ x: point.x, y: point.y + 1 })),
          true,
        );
        painter.fillStyle(DARK_SMOKE, 0.95 * alpha);
        painter.fillPoints(slab, true);
        painter.lineStyle(LIT, DARK_RIM, 0.9 * alpha);
        painter.lineBetween(hit.at.x - half, y, hit.at.x + half, y);
        if (landed > 0) {
          for (const side of [-1, 1]) {
            const from = { x: hit.at.x + side * half, y: y + 2 };
            const to = { x: hit.at.x + side * (r * 0.9), y: from.y + hit.tall * 0.35 * landed };
            tendril(
              painter,
              [from, between(from, to, 0.5, -1), to],
              1.6,
              alpha * (1 - 0.5 * landed),
            );
          }
          darkPulse(painter, chestOf(hit), PRESS_BURST, 1 - landed);
        }
      }
    },
    bounds: boundsAround,
  },
});

// --- Barbed Signet: the barbs ----------------------------------------------------------

/** How long the barbs fly, s, and when they start to dissolve, s. */
const BARB_FLIGHT = 0.25;
const BARB_DISSOLVE = 0.4;
/** How many barbs stick in the first foe and in each other one. */
const BARBS_FIRST = 3;
const BARBS_OTHER = 2;

/** A hooked violet-black spike at `at`, pointing along `d`, lit along its back. */
function barb(painter: SignaturePainter, at: Point, d: Point, alpha: number): void {
  const side = across(d);
  const tail = moved(at, d, -6);
  const hook = moved(moved(at, d, -2), side, 2);
  painter.fillStyle(DARK_DEEP, alpha);
  painter.fillTriangle(
    at.x,
    at.y,
    moved(tail, side, 1.3).x,
    moved(tail, side, 1.3).y,
    moved(tail, side, -1.3).x,
    moved(tail, side, -1.3).y,
  );
  painter.lineStyle(1, DARK_SMOKE, alpha);
  painter.lineBetween(moved(at, d, -2.5).x, moved(at, d, -2.5).y, hook.x, hook.y);
  painter.lineStyle(LIT, DARK_RIM, 0.9 * alpha);
  painter.lineBetween(tail.x, tail.y - 1, at.x, at.y - 1);
}

/** Where barb `index` of `count` sticks in a body's flanks. */
function woundOf(hit: ImpactHit, radius: number, index: number, count: number): Point {
  const side = index % 2 === 0 ? -1 : 1;
  const row = Math.floor(index / 2) - (count > 2 ? 0.5 : 0);
  return {
    x: hit.at.x + side * radius * 0.85,
    y: hit.at.y - hit.tall * 0.4 + row * 4,
  };
}

/**
 * Barbed Signet (#5354): no cast smoke, a signet is not a spell. The dark
 * palm drops five of the caster's own droplets; barbs streak low from the
 * hand to every foe it bled, three in the first and two in each other, stick
 * in the flanks with a drip from each wound, then dissolve into smoke.
 */
export const BARBED_SIGNET: SkillSignature = capped({
  impact: {
    life: () => 0.6,
    paintGround: none,
    paintAir(painter, frame) {
      const bled = frame.hits.filter((hit) => hit.healed === 0 && !hit.marked);
      if (bled.length === 0) {
        return;
      }
      const alpha = airFade(frame);
      const hand = frame.caster;
      if (hand !== undefined) {
        darkPalm(painter, hand, 0.8, MAROON, 0.8 * alpha);
        const rnd = seeded(frame.seed);
        for (let drop = 0; drop < 5; drop += 1) {
          const k = frame.reducedMotion ? 0.5 : clamp01(frame.age / 0.4 - drop * 0.08);
          droplet(
            painter,
            { x: hand.x + (rnd() - 0.5) * 6, y: hand.y + 2 + 12 * k },
            0.9,
            { x: 0, y: 1 },
            k,
            alpha,
          );
        }
      }
      const flight = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / BARB_FLIGHT));
      const dissolve = frame.reducedMotion ? 0 : clamp01((frame.age - BARB_DISSOLVE) / 0.2);
      for (const [index, hit] of bled.entries()) {
        const count = index === 0 ? BARBS_FIRST : BARBS_OTHER;
        const r = wearerOf(frame, hit).radius;
        for (let spike = 0; spike < count; spike += 1) {
          const wound = woundOf(hit, r, spike, count);
          const from = hand ?? westOf(wound);
          const d = towards(from, wound);
          if (flight < 1) {
            barb(painter, between(from, wound, flight, 6 * Math.sin(flight * Math.PI)), d, alpha);
          } else {
            barb(painter, wound, d, alpha * (1 - dissolve));
            droplet(
              painter,
              { x: wound.x, y: wound.y + 2 + 3 * dissolve },
              0.8,
              { x: 0, y: 1 },
              0,
              alpha,
            );
            if (dissolve > 0) {
              darkSmoke(
                painter,
                wound,
                hit.at.y,
                hitSeed(frame, index * 3 + spike),
                dissolve,
                alpha * 0.6,
                1,
              );
            }
          }
        }
      }
    },
    bounds: boundsAround,
  },
});

export const DARK_STATUSES_SIGNATURES: SignatureTable = {
  // Blood Magic: hexes and takes (#5354).
  "necromancer.life-siphon": LIFE_SIPHON,
  "necromancer.life-transfer": LIFE_TRANSFER,
  "necromancer.soul-leech": SOUL_LEECH,
  "necromancer.spoil-victor": SPOIL_VICTOR,
  "necromancer.mark-of-fury": MARK_OF_FURY,
  "necromancer.mark-of-subversion": MARK_OF_SUBVERSION,
  "necromancer.blood-bond": BLOOD_BOND,
  "necromancer.strip-enchantment": STRIP_ENCHANTMENT,
  "necromancer.jaundiced-gaze": JAUNDICED_GAZE,
  "necromancer.vampiric-spirit": VAMPIRIC_SPIRIT,
  "necromancer.blood-drinker": BLOOD_DRINKER,
  "necromancer.oppressive-gaze": OPPRESSIVE_GAZE,
  "necromancer.barbed-signet": BARBED_SIGNET,
};
