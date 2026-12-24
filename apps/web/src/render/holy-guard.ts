/**
 * Protection Prayers' shields and caps (#5392, ADR-0070), Monk slice 4,
 * board A of #5273, in the Holy family's light: soft gold-white with a
 * white heart and no edge line (docs/art/5273-holy-guard-study.md). A
 * Protection enchantment is a **guard**, an arc on the top rim of the ring
 * round the feet at r+1, between the body's edge and the brass ring, whose
 * span is its block chance: ±45° for 50%, ±67.5° for 75%, the ring closed
 * for Aegis's veil. Armor is a deeper gold **band** inside the rim, the
 * per-hit cap a **lintel** over the head, Stability a **stake ring** on the
 * ground, Shielding Hands two **palms** outside the shoulders. Each has a
 * place of its own, so five worn on one body still read as five, and none
 * reaches past r+6, under the brass ring's motes and the health bar.
 *
 * A block flares the guard whole for 250 ms with a white point and two short
 * rays at its top: the frame's `guardBeat`, joined here to the guard the body
 * wears. The event names no attacker, so the point never turns toward one.
 * Shield Guardian's guard ends in the tick of its own block, so its end beat
 * draws that block as the break, and the ring that leaves the blocker.
 *
 * Every look is pure. Under reduced motion each mark is whole from the cast
 * on, a flare is lit at full for its 250 ms, and the ends are gone at once:
 * the guards are there, then not.
 */

import { GUARD_BEAT_SECONDS, type GuardBeat } from "./guard-beats.js";
import { bloom, HEAL_SECONDS } from "./holy-mend.js";
import { HOLY_CAST } from "./holy-statuses.js";
import { HOLY_CORE, HOLY_GOLD, HOLY_LIGHT, HOLY_MOTE, mote } from "./holy-strikes.js";
import { bodyBounds, clamp01, easeOut, elapsed, holds, none } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/** A degree, rad. */
const DEGREE = Math.PI / 180;
/** How far out of the body's edge the guard stands, and how thick it is, px. */
export const GUARD_OUT = 1;
export const GUARD_WIDTH = 2;
/** The guard's half-spans, rad: a 50% block, a 75% block; and Aura of Faith's. */
export const SPAN_HALF = 45 * DEGREE;
export const SPAN_WIDE = 67.5 * DEGREE;
export const SPAN_FAITH = 54 * DEGREE;
/** How far inside the body's edge the armor band lies, and its thickness, px. */
export const BAND_IN = 1.3;
export const BAND_WIDTH = 1.3;
/** The lintel: above the head, px; its half-width, radii; Protective Spirit's and the Bond's thickness, px. */
const LINTEL_UP = 0.5;
export const LINTEL_HALF = 0.42;
export const LINTEL_SPIRIT = 1.8;
export const LINTEL_BOND = 1.2;
/** How long a lintel's end ticks reach down, px. */
const LINTEL_TICK = 1.6;
/** The palms: where they sit off the top, and their half-span, rad. */
export const PALM_AT = 61 * DEGREE;
export const PALM_HALF = 14 * DEGREE;
/** The stake ring on the ground, radii across and deep, and how far its four pegs reach out, px. */
export const STAKE_WIDE = 1.2;
export const STAKE_DEEP = 0.5;
export const STAKE_PEG = 2.2;
/** Shield of Absorption's guard, fresh, px: the thinnest in the line. */
const ABSORB_WIDTH = 1.5;
/** Pensive Guardian's beads: off the top, rad, and their size, px. */
const BEADS = [-30 * DEGREE, 0, 30 * DEGREE] as const;
const BEAD = 0.9;
/** The enchantment ring's brass, as the renderer draws it: the beads are the attackers'. */
const RING_BRASS = 0xe8c27a;
/** Shield of Regeneration's five parked motes, radii across and up from the feet: inside the band. */
const BREATH: readonly Point[] = [
  { x: -0.4, y: -0.15 },
  { x: 0.4, y: -0.25 },
  { x: -0.3, y: -0.38 },
  { x: 0.3, y: -0.5 },
  { x: 0, y: -0.6 },
];
const BREATH_MOTE = 0.9;
/** Aura of Faith's mote-gold inner arc: how far inside the edge, and thick, px. */
const FAITH_IN = 1.8;
const FAITH_WIDTH = 1.1;
/** How long the cast-in takes after the status lands, s, and how long an end fades, s. */
const FORM_SECONDS = 0.4;
export const END_SECONDS = 0.4;
/** The flare's white point and its two rays: their reach out of the arc, px, and their lean, rad. */
const POINT = 1.4;
const RAY_FROM = 1.5;
const RAY_TO = 4.5;
const RAY_LEAN = 0.35;
/** The ring that leaves Shield Guardian's blocker, px. */
export const BREAK_RING = 20;
/** Shielding Hands' and Shield Guardian's bloom: 4 px, and 1 px more per 18 health. */
const BLOOM_FROM = 4;
const BLOOM_PER = 18;

/** Every mark's reach: one radius and 6 px round the body. */
export const GUARD_BOUNDS = bodyBounds(1, 6);

/** Where a ring sits: a body's feet and its radius, px. */
export interface Ring {
  readonly at: Point;
  readonly radius: number;
}

/** A point on the ring round `frame`'s feet at `radius` px, `angle` rad clockwise from the top. */
export function rimAt(frame: Ring, radius: number, angle: number): Point {
  return {
    x: frame.at.x + Math.sin(angle) * radius,
    y: frame.at.y - Math.cos(angle) * radius,
  };
}

/** An arc of the ring round the feet at `radius` px from `from` to `to` rad off the top. */
export function arcOf(frame: Ring, radius: number, from: number, to: number): Point[] {
  const steps = Math.max(2, Math.ceil(((to - from) / (2 * Math.PI)) * 60));
  return Array.from({ length: steps + 1 }, (_, index) =>
    rimAt(frame, radius, from + ((to - from) * index) / steps),
  );
}

/**
 * The Holy help stroke along `points`: a faint wide halo, the light body and
 * a white core, no edge; `flare` 0..1 adds the block's white bloom round it.
 */
export function softLine(
  painter: SignaturePainter,
  points: readonly Point[],
  closed: boolean,
  width: number,
  lit: number,
  flare = 0,
): void {
  if (flare > 0) {
    painter.lineStyle(width * (2.6 + flare * 1.5), HOLY_CORE, 0.22 * flare);
    painter.strokePoints(points, closed);
  }
  painter.lineStyle(width * 2.2, HOLY_LIGHT, 0.22 * lit);
  painter.strokePoints(points, closed);
  painter.lineStyle(width, HOLY_LIGHT, 0.85 * lit);
  painter.strokePoints(points, closed);
  painter.lineStyle(width * 0.36, HOLY_CORE, Math.min(1, (0.9 + 0.1 * flare) * lit));
  painter.strokePoints(points, closed);
}

/** Aura of Faith's mote-gold inner arc under the top rim, `half` rad each way (#5394 reuses it). */
export function faithArc(painter: SignaturePainter, ring: Ring, half: number, lit: number): void {
  painter.lineStyle(FAITH_WIDTH, HOLY_MOTE, 0.8 * lit);
  painter.strokePoints(arcOf(ring, ring.radius - FAITH_IN, -half, half), false);
}

/** The block's white point at the top of the guard and its two short rays, at `alpha`. */
function blockPoint(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const out = frame.radius + GUARD_OUT;
  const at = rimAt(frame, out, 0);
  painter.fillStyle(HOLY_CORE, 0.35 * alpha);
  painter.fillCircle(at.x, at.y, POINT * 1.7);
  painter.fillStyle(HOLY_CORE, 0.95 * alpha);
  painter.fillCircle(at.x, at.y, POINT);
  painter.lineStyle(0.8, HOLY_CORE, 0.8 * alpha);
  for (const lean of [-RAY_LEAN, RAY_LEAN]) {
    painter.lineBetween(
      at.x + Math.sin(lean) * RAY_FROM,
      at.y - Math.cos(lean) * RAY_FROM,
      at.x + Math.sin(lean) * RAY_TO,
      at.y - Math.cos(lean) * RAY_TO,
    );
  }
}

/** What a skill wears: which of the board's marks, fixed per status id. */
interface Guard {
  /** The guard's half-span, rad, or the closed veil; none for a mark that does not block. */
  readonly span?: number | "closed";
  /** Its stroke, px, and how thin it ends, px. */
  readonly width?: number;
  readonly endWidth?: number;
  /** The beat that flares it: a block, or a miss on the veil; none for one that never flares. */
  readonly flaresOn?: GuardBeat["kind"];
  /** The armor band under the guard's span, or under ±67.5° alone. */
  readonly band?: boolean;
  /** Pensive Guardian's three brass beads. */
  readonly beads?: boolean;
  /** The lintel's thickness, px. */
  readonly lintel?: number;
  readonly palms?: boolean;
  readonly stake?: boolean;
  /** Shield of Regeneration's five parked motes. */
  readonly breath?: boolean;
  /** Aura of Faith's mote-gold inner arc and lit lamp. */
  readonly faith?: boolean;
}

/** How a mark stands this frame: drawn in 0..1, lit 0..1, flared 0..1, thinned 0..1 to its end width. */
interface Pose {
  readonly formed: number;
  readonly alpha: number;
  readonly flare: number;
  readonly thin: number;
}

/** How far a mark has drawn itself in: whole under reduced motion, and for a kept one with no start. */
function formedOf(frame: OnBodyFrame): number {
  return frame.reducedMotion || frame.startedAt === null
    ? 1
    : easeOut(clamp01(elapsed(frame) / FORM_SECONDS));
}

/** How lit `guard`'s flare is: from full as its beat lands to gone at 250 ms, held full under reduced motion. */
export function flareOf(guard: Guard, frame: OnBodyFrame): number {
  const beat = frame.guardBeat;
  if (guard.flaresOn === undefined || beat?.kind !== guard.flaresOn) {
    return 0;
  }
  return frame.reducedMotion ? 1 : clamp01(1 - (frame.clock - beat.at) / GUARD_BEAT_SECONDS);
}

/** The guard's arc, the band, the beads and Faith's inner arc and lamp: everything on the rim. */
function paintRim(painter: SignaturePainter, frame: OnBodyFrame, guard: Guard, pose: Pose): void {
  const r = frame.radius;
  const lit = (0.6 + 0.4 * pose.formed) * pose.alpha;
  const base = guard.width ?? GUARD_WIDTH;
  const width = base + ((guard.endWidth ?? 1) - base) * pose.thin;
  const span = guard.span;
  const half = (span === undefined || span === "closed" ? SPAN_WIDE : span) * pose.formed;
  if (guard.band === true) {
    painter.lineStyle(BAND_WIDTH, HOLY_GOLD, 0.7 * lit);
    painter.strokePoints(arcOf(frame, r - BAND_IN, -half, half), false);
  }
  if (span === "closed") {
    // The veil: the ring closing from the top, a faint sheen over the body, one gloss upper left.
    const closing = Math.PI * pose.formed;
    softLine(
      painter,
      arcOf(frame, r + GUARD_OUT, -closing, closing),
      pose.formed >= 1,
      width,
      lit,
      pose.flare,
    );
    painter.fillStyle(HOLY_LIGHT, 0.1 * lit);
    painter.fillPoints(arcOf(frame, r * 0.98, -Math.PI, Math.PI), true);
    painter.lineStyle(1.4, HOLY_CORE, 0.4 * lit);
    painter.strokePoints(arcOf(frame, r * 0.78, -61 * DEGREE, -22 * DEGREE), false);
  } else if (span !== undefined) {
    softLine(painter, arcOf(frame, r + GUARD_OUT, -half, half), false, width, lit, pose.flare);
  }
  if (guard.beads === true) {
    painter.fillStyle(RING_BRASS, 0.95 * lit);
    for (const angle of BEADS) {
      const at = rimAt(frame, r + GUARD_OUT, angle * pose.formed);
      painter.fillCircle(at.x, at.y, BEAD);
    }
  }
  if (guard.faith === true) {
    faithArc(painter, frame, SPAN_FAITH * pose.formed, lit);
    const lamp = { x: frame.at.x - 0.5 * r, y: frame.at.y - 0.5 * r };
    painter.fillStyle(HOLY_LIGHT, 0.35 * lit);
    painter.fillCircle(lamp.x, lamp.y, r * 0.18);
    painter.fillStyle(HOLY_CORE, 0.9 * lit);
    painter.fillCircle(lamp.x, lamp.y, r * 0.09);
  }
  if (guard.breath === true) {
    for (const spot of BREATH) {
      mote(painter, { x: frame.at.x + spot.x * r, y: frame.at.y + spot.y * r }, BREATH_MOTE, lit);
    }
  }
  if (pose.flare > 0 && span !== "closed") {
    blockPoint(painter, frame, pose.flare * pose.alpha);
  }
}

/** The lintel over the head, its two ticks down; half lit as it forms. */
function paintLintel(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  width: number,
  pose: Pose,
): void {
  const lit = (0.5 + 0.5 * pose.formed) * pose.alpha;
  const y = frame.at.y - frame.tall - LINTEL_UP;
  const half = frame.radius * LINTEL_HALF;
  const thick = width * (1 - 0.5 * pose.thin);
  softLine(
    painter,
    [
      { x: frame.at.x - half, y },
      { x: frame.at.x + half, y },
    ],
    false,
    thick,
    lit,
  );
  painter.lineStyle(thick * 0.8, HOLY_LIGHT, 0.85 * lit);
  for (const side of [-1, 1]) {
    painter.lineBetween(frame.at.x + side * half, y, frame.at.x + side * half, y + LINTEL_TICK);
  }
}

/** The palms: two short guards outside the shoulders, a white heart in each; half lit as they form. */
function paintPalms(painter: SignaturePainter, frame: OnBodyFrame, pose: Pose): void {
  const lit = (0.5 + 0.5 * pose.formed) * pose.alpha;
  const out = frame.radius + GUARD_OUT;
  const width = GUARD_WIDTH * (1 - 0.5 * pose.thin);
  for (const side of [-1, 1]) {
    const at = side * PALM_AT;
    softLine(painter, arcOf(frame, out, at - PALM_HALF, at + PALM_HALF), false, width, lit);
    const heart = rimAt(frame, out, at);
    painter.fillStyle(HOLY_CORE, 0.95 * lit);
    painter.fillCircle(heart.x, heart.y, BEAD);
  }
}

/** The stake ring round the feet, four pegs out; half lit as it rises. */
function paintStake(painter: SignaturePainter, frame: OnBodyFrame, pose: Pose): void {
  const lit = (0.5 + 0.5 * pose.formed) * pose.alpha;
  const wide = frame.radius * STAKE_WIDE;
  const deep = frame.radius * STAKE_DEEP;
  const ring = Array.from({ length: 48 }, (_, index) => {
    const angle = (2 * Math.PI * index) / 48;
    return { x: frame.at.x + Math.cos(angle) * wide, y: frame.at.y + Math.sin(angle) * deep };
  });
  painter.lineStyle(3.2, HOLY_LIGHT, 0.2 * lit);
  painter.strokePoints(ring, true);
  painter.lineStyle(1.5, HOLY_LIGHT, 0.8 * lit);
  painter.strokePoints(ring, true);
  painter.lineStyle(0.5, HOLY_CORE, 0.85 * lit);
  painter.strokePoints(ring, true);
  painter.lineStyle(1.4, HOLY_LIGHT, 0.9 * lit);
  for (const [x, y] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ] as const) {
    painter.lineBetween(
      frame.at.x + x * wide,
      frame.at.y + y * deep,
      frame.at.x + x * (wide + STAKE_PEG),
      frame.at.y + y * (deep + STAKE_PEG),
    );
  }
}

/** Everything `guard` wears over the body. */
function paintOver(painter: SignaturePainter, frame: OnBodyFrame, guard: Guard, pose: Pose): void {
  paintRim(painter, frame, guard, pose);
  if (guard.lintel !== undefined) {
    paintLintel(painter, frame, guard.lintel, pose);
  }
  if (guard.palms === true) {
    paintPalms(painter, frame, pose);
  }
}

/** The plain end: the mark thinning and fading over 400 ms; nothing under reduced motion. */
function fade(guard: Guard): OnBodyEnd["paint"] {
  return (painter, frame, t) => {
    if (frame.reducedMotion) {
      return;
    }
    const pose = { formed: 1, alpha: 1 - t, flare: 0, thin: t };
    if (guard.stake === true) {
      paintStake(painter, frame, pose);
    }
    paintOver(painter, frame, guard, pose);
  };
}

/** A worn mark: the cast-in, the wear and its flare, and `end` as it leaves; `null` for a kept one. */
function worn(guard: Guard, end: OnBodyEnd["paint"] | null = fade(guard)): OnBodyArt {
  const pose = (frame: OnBodyFrame): Pose => ({
    formed: formedOf(frame),
    alpha: 1,
    flare: flareOf(guard, frame),
    thin: 0,
  });
  return {
    paintUnder(painter, frame) {
      if (guard.stake === true && holds(frame)) {
        paintStake(painter, frame, pose(frame));
      }
    },
    paintOver(painter, frame) {
      if (holds(frame)) {
        paintOver(painter, frame, guard, pose(frame));
      }
    },
    bounds: GUARD_BOUNDS,
    ...(end === null ? {} : { end: { seconds: END_SECONDS, paint: end } }),
  };
}

// --- The heals: Shield Guardian's splash and Shielding Hands' end ---------------

/** A bloom's size for `healedFor` health, px: 4, and 1 more per 18. */
export function guardBloom(healedFor: number): number {
  return BLOOM_FROM + healedFor / BLOOM_PER;
}

/** The end bloom on each ally the heal reached: grown by 0.3 s, gone at 0.6, stood whole under reduced motion. */
const GUARD_HEAL: ImpactArt = {
  life: () => HEAL_SECONDS,
  paintGround: none,
  paintAir(painter, frame: ImpactFrame) {
    const k = frame.reducedMotion ? 1 : (2 * frame.age) / HEAL_SECONDS;
    for (const hit of frame.hits) {
      if (hit.healed > 0) {
        bloom(
          painter,
          { x: hit.at.x, y: hit.at.y - hit.tall * 0.55 },
          k,
          1,
          guardBloom(hit.healedFor),
        );
      }
    }
  },
  bounds: (x, y, radius) => {
    const reach = radius + BLOOM_FROM * 4;
    return { left: x - reach, top: y - reach * 2, right: x + reach, bottom: y + reach };
  },
};

// --- Shield Guardian's break ------------------------------------------------------

/** Whether a Shield Guardian end lands with its own block: a block standing at the last worn frame. */
export function brokeOn(frame: OnBodyFrame): boolean {
  const beat = frame.guardBeat;
  return beat?.kind === "blocked" && Math.abs(beat.at - frame.clock) < GUARD_BEAT_SECONDS;
}

/** The 75% guard Shield Guardian puts on each ally in earshot. */
const SHIELD_GUARDIAN_GUARD: Guard = { span: SPAN_WIDE, flaresOn: "blocked" };

/**
 * Shield Guardian's end: the break when its own block ended it, the guard lit
 * 250 ms with its point and rays and a ring leaving the blocker; the plain
 * fade otherwise. The beat is read every frame, as it may land after the end.
 */
function shieldGuardianEnd(painter: SignaturePainter, frame: OnBodyFrame, t: number): void {
  if (!brokeOn(frame)) {
    fade(SHIELD_GUARDIAN_GUARD)(painter, frame, t);
    return;
  }
  const seconds = t * END_SECONDS;
  if (seconds < GUARD_BEAT_SECONDS) {
    paintRim(painter, frame, SHIELD_GUARDIAN_GUARD, { formed: 1, alpha: 1, flare: 1, thin: 0 });
  }
  if (!frame.reducedMotion) {
    const out = frame.radius + GUARD_OUT;
    const grown = out + (BREAK_RING - out) * easeOut(t);
    painter.lineStyle(1.5, HOLY_LIGHT, 0.85 * (1 - t));
    painter.strokeCircle(frame.at.x, frame.at.y, grown);
    painter.lineStyle(0.5, HOLY_CORE, 0.85 * (1 - t));
    painter.strokeCircle(frame.at.x, frame.at.y, grown);
  }
}

// --- The twelve ------------------------------------------------------------------

/** A guard skill: the Holy cast, its mark worn, and its heal when it has one. */
function shield(onBody: OnBodyArt, impact?: ImpactArt): SkillSignature {
  return { cast: HOLY_CAST, onBody, ...(impact === undefined ? {} : { impact }) };
}

/** What each of the twelve wears, by skill id. */
export const GUARDS = {
  guardian: { span: SPAN_HALF, flaresOn: "blocked" },
  "pensive-guardian": { span: SPAN_HALF, flaresOn: "blocked", beads: true },
  "shield-of-deflection": { span: SPAN_WIDE, flaresOn: "blocked", band: true },
  aegis: { span: "closed", flaresOn: "missed", endWidth: 0.4 },
  "shield-guardian": SHIELD_GUARDIAN_GUARD,
  "protective-spirit": { lintel: LINTEL_SPIRIT },
  "protective-bond": { lintel: LINTEL_BOND },
  "shield-of-absorption": { span: SPAN_HALF, width: ABSORB_WIDTH },
  "shielding-hands": { palms: true },
  "shield-of-regeneration": { band: true, breath: true },
  "aura-of-stability": { stake: true },
  "aura-of-faith": { span: SPAN_FAITH, faith: true, endWidth: 0.35 },
} as const satisfies Record<string, Guard>;

/** Guardian (#5392): the plainest guard, ±45°; a block flares it. */
export const GUARDIAN = shield(worn(GUARDS.guardian));
/** Pensive Guardian: Guardian's guard with three brass beads. */
export const PENSIVE_GUARDIAN = shield(worn(GUARDS["pensive-guardian"]));
/** Shield of Deflection (elite): the wide guard and the armor band under it. */
export const SHIELD_OF_DEFLECTION = shield(worn(GUARDS["shield-of-deflection"]));
/** Aegis: the veil, flaring on a miss. */
export const AEGIS = shield(worn(GUARDS.aegis));
/** Shield Guardian: the wide guard on each ally; its block breaks it, and the heal blooms on each. */
export const SHIELD_GUARDIAN = shield(worn(SHIELD_GUARDIAN_GUARD, shieldGuardianEnd), GUARD_HEAL);
/** Protective Spirit: the lintel. */
export const PROTECTIVE_SPIRIT = shield(worn(GUARDS["protective-spirit"]));
/** Protective Bond: the thin lintel, kept while the Monk pays; the upkeep mote is the renderer's. */
export const PROTECTIVE_BOND = shield(worn(GUARDS["protective-bond"], null));
/** Shield of Absorption: Guardian's span at 1.5 px; it never blocks, so never flares. */
export const SHIELD_OF_ABSORPTION = shield(worn(GUARDS["shield-of-absorption"]));
/** Shielding Hands: the palms; its end heal blooms on the chest. */
export const SHIELDING_HANDS = shield(worn(GUARDS["shielding-hands"]), GUARD_HEAL);
/** Shield of Regeneration (elite): the armor band alone and five parked motes. */
export const SHIELD_OF_REGENERATION = shield(worn(GUARDS["shield-of-regeneration"]));
/** Aura of Stability: the stake ring on the ground. */
export const AURA_OF_STABILITY = shield(worn(GUARDS["aura-of-stability"]));
/** Aura of Faith (elite): the guard, a mote-gold inner arc and a lit lamp. */
export const AURA_OF_FAITH = shield(worn(GUARDS["aura-of-faith"]));

export const HOLY_GUARD_SIGNATURES: SignatureTable = {
  // Protection Prayers: shields and caps (#5392).
  "monk.guardian": GUARDIAN,
  "monk.pensive-guardian": PENSIVE_GUARDIAN,
  "monk.shield-of-deflection": SHIELD_OF_DEFLECTION,
  "monk.aegis": AEGIS,
  "monk.shield-guardian": SHIELD_GUARDIAN,
  "monk.protective-spirit": PROTECTIVE_SPIRIT,
  "monk.protective-bond": PROTECTIVE_BOND,
  "monk.shield-of-absorption": SHIELD_OF_ABSORPTION,
  "monk.shielding-hands": SHIELDING_HANDS,
  "monk.shield-of-regeneration": SHIELD_OF_REGENERATION,
  "monk.aura-of-stability": AURA_OF_STABILITY,
  "monk.aura-of-faith": AURA_OF_FAITH,
};
