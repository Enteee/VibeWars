/**
 * Illusion Magic, the images the foe strikes (#5425, ADR-0070): Mesmer slice
 * 4, board B of #5273, on board A's phantasm (`arcane-illusion.ts`) and the
 * hex board's panes (`arcane-statuses.ts`), drawn from
 * docs/art/5273-arcane-misstep-study.md.
 *
 * The ghost stands ahead: at (0.7 r, 0.25 r) from the body's centre, one
 * body radius, over the body, between the foe and whatever it swings at.
 * Nothing feeds it. One ghost ahead per body, however many of these hexes
 * it wears: the frontmost pane in the fan draws it, as board A's frontmost
 * image draws the one behind, so a body can wear one of each.
 *
 * The misstep is the hex's own `impact` on an unmarked hit with damage (the
 * trigger is logged under the hex's id): the steel arc at the hand, the
 * ghost breaking into the dispel's shards, the pink spark at the bearer's
 * head, and the snap when the swing was cancelled. A cocked pane's shatter
 * is its `OnBodyEnd`, told from running out by how early it left. A hex that
 * stays flinches instead: a few shards off the ghost's edge, and it stands.
 *
 * Nothing reaches past r+6 over the body but the ghost. Under reduced motion
 * each beat holds one still: nothing grows and nothing falls.
 */

import {
  beatOf,
  centreOf,
  dispel,
  dot,
  dragBar,
  figure,
  forms,
  phantasm,
  slowedArc,
  slowsCast,
  strikeLife,
  stroke,
  type Slows,
} from "./arcane-illusion.js";
import { castOf } from "./arcane-interrupts.js";
import {
  END_SECONDS,
  FAN,
  HAND_CAST,
  PANE_TALL,
  STEEL,
  arcanePane,
  bodyOf,
  dissolve,
  feetOf,
  glyphPoint,
  headOf,
  inwardShatter,
  seedOf,
  slotOf,
  statusBounds,
  topOf,
  wornLook,
  type Body,
  type GlyphInk,
  type Hex,
  type PaneKind,
} from "./arcane-statuses.js";
import { snapOn } from "./arcane-strikes.js";
import {
  ARCANE_PINK,
  ARCANE_PLUM,
  glassPane,
  mindThread,
  mote,
  shard,
  shardDust,
  shatterFlash,
  spark,
} from "./arcane-vocab.js";
import { ENCHANTMENT_COLOUR, ENCHANT_RING_OFFSET } from "./body-rings.js";
import { noise } from "./meteor-shower.js";
import { bodyBounds, clamp01, easeOut, holds, none } from "./signature-kit.js";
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
import type { Box } from "./graphics-cull.js";

/** Where the ghost stands, body radii from the body's centre: ahead and a little down. */
const AHEAD_SIDE = 0.7;
const AHEAD_DOWN = 0.25;
/** How long the ghost takes to step out of the body, s. */
const STEP_OUT_SECONDS = 0.4;
/** How long a worn look's reduced-motion still holds, s: the forming pane's. */
const STILL_SECONDS = 0.3;
/** An end this long before its `endsAt` was a trigger or a strip, not the hex running out, s. */
const ENDED_EARLY = 0.5;
/** The flinch's shards stay within this many radii of the ghost's centre. */
const FLINCH_REACH = 0.9;
/** How long Calculated Risk's backfire plays on its bearer after the swing, s. */
export const BACKFIRE_SECONDS = 0.4;
/** The steel arc's radius round the body's centre, radii, and the share of the beat it sweeps in. */
const SWING_RADIUS = 1.1;
const SWING_SHARE = 0.3;
/** Signet of Clumsiness' strike pane round the head, px across. */
const STRIKE_PANE = 16;
/** Arcane Conundrum's payback: six motes, from this far round the caster's hand, px. */
const PAYBACK_MOTES = 6;
const PAYBACK_REACH = 14;
/** How far the brass ring's pieces fly as Air of Disenchantment breaks it, px. */
const BREAK_FLY = 2;

// --- The glyphs ---------------------------------------------------------------

/** Clumsiness: the figure stumbling, leaning off one foot. */
const STUMBLING: GlyphInk = (painter, at, scale, alpha) => {
  dot(painter, glyphPoint(at, scale, 0.6, -1.6), 0.55, alpha);
  stroke(
    painter,
    at,
    scale,
    [
      [-1.2, 1.8],
      [-0.4, 0.2],
      [0.5, -0.6],
      [1.4, 0.2],
    ],
    alpha,
  );
  stroke(
    painter,
    at,
    scale,
    [
      [-0.4, 0.2],
      [0.6, 1.2],
      [1.5, 1.6],
    ],
    alpha,
  );
};

/** Ineptitude: the figure with its eyes barred. */
const BARRED: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha, 0, 0.4);
  stroke(
    painter,
    at,
    scale,
    [
      [-1.4, -1.0],
      [1.4, -1.0],
    ],
    alpha,
  );
};

/** Signet of Clumsiness: the signet's own, the stumbling figure in a seal's square. */
const SEALED: GlyphInk = (painter, at, scale, alpha) => {
  stroke(
    painter,
    at,
    scale,
    [
      [-1.8, -1.8],
      [1.8, -1.8],
      [1.8, 1.8],
      [-1.8, 1.8],
    ],
    alpha,
    true,
  );
  STUMBLING(painter, at, scale * 0.6, alpha);
};

/** Wandering Eye: the figure looking away, its eye off to one side. */
const AWAY: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha, -0.4, 0.3);
  stroke(
    painter,
    at,
    scale,
    [
      [0.1, -1.1],
      [1.3, -1.6],
    ],
    alpha,
  );
  dot(painter, glyphPoint(at, scale, 1.5, -1.7), 0.35, alpha);
};

/** Frustration: the figure stopped at the mouth. */
const STOPPED: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha, -0.3, 0.3);
  stroke(
    painter,
    at,
    scale,
    [
      [0.7, -1.6],
      [0.7, -0.6],
    ],
    alpha,
  );
  stroke(
    painter,
    at,
    scale,
    [
      [0.4, -1.1],
      [1.5, -1.1],
    ],
    alpha,
  );
};

/** Fragility: the figure cracked across the chest. */
const CRACKED: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha);
  stroke(
    painter,
    at,
    scale,
    [
      [-1.4, 0.4],
      [-0.5, 1.0],
      [0.2, 0.4],
      [1.0, 1.1],
      [1.5, 0.7],
    ],
    alpha,
  );
};

/** Arcane Conundrum: a knot for a head on the figure's shoulders. */
const KNOTTED: GlyphInk = (painter, at, scale, alpha) => {
  stroke(
    painter,
    at,
    scale,
    [
      [-0.8, -1.2],
      [0.6, -2.0],
      [0.8, -0.9],
      [-0.6, -1.9],
    ],
    alpha,
    true,
  );
  stroke(
    painter,
    at,
    scale,
    [
      [-1.3, 1.8],
      [-1.1, 0.3],
      [0, -0.2],
      [1.1, 0.3],
      [1.3, 1.8],
    ],
    alpha,
  );
};

/** Confusing Images: two figures out of register. */
const DOUBLED: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha * 0.55, 0.6, -0.3);
  figure(painter, at, scale, alpha, -0.4, 0.3);
};

/** Fevered Dreams: heat lines off the figure's head. */
const FEVERED: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha, 0, 0.6);
  for (const x of [-0.9, 0, 0.9]) {
    stroke(
      painter,
      at,
      scale,
      [
        [x, -1.6],
        [x + 0.3, -1.9],
        [x, -2.2],
      ],
      alpha,
    );
  }
};

/** Sum of All Fears: the figure hunched under three weights. */
const WEIGHED: GlyphInk = (painter, at, scale, alpha) => {
  dot(painter, glyphPoint(at, scale, 0, -0.1), 0.55, alpha);
  stroke(
    painter,
    at,
    scale,
    [
      [-1.4, 1.8],
      [-1.2, 0.9],
      [0, 0.5],
      [1.2, 0.9],
      [1.4, 1.8],
    ],
    alpha,
  );
  for (const x of [-1, 0, 1]) {
    dot(painter, glyphPoint(at, scale, x, -1.5), 0.4, alpha);
  }
};

/** Calculated Risk: a spark in the figure's chest. */
const RISKED: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha);
  stroke(
    painter,
    at,
    scale,
    [
      [0, 0.4],
      [0, 1.4],
    ],
    alpha,
  );
  stroke(
    painter,
    at,
    scale,
    [
      [-0.5, 0.9],
      [0.5, 0.9],
    ],
    alpha,
  );
};

/** Air of Disenchantment: the figure under a broken ring. */
const UNRINGED: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha, 0, 0.6);
  stroke(
    painter,
    at,
    scale,
    [
      [-1.5, -1.3],
      [-1.0, -2.0],
      [-0.3, -2.2],
    ],
    alpha,
  );
  stroke(
    painter,
    at,
    scale,
    [
      [0.4, -2.2],
      [1.1, -1.9],
      [1.5, -1.3],
    ],
    alpha,
  );
};

// --- The ghost ahead ------------------------------------------------------------

/** Where the ghost stands ahead: right of the body and a little down, over it. */
export function aheadOf(body: Body): Point {
  const centre = centreOf(body);
  return {
    x: centre.x + AHEAD_SIDE * body.radius,
    y: centre.y + AHEAD_DOWN * body.radius,
  };
}

/**
 * The flinch, `k` 0..1: `count` shards off the ghost's edge, drifting out
 * but staying within 0.9 r of its centre. The ghost stands.
 */
function flinch(
  painter: SignaturePainter,
  body: Body,
  count: number,
  k: number,
  alpha: number,
  seed: number,
): void {
  const at = aheadOf(body);
  const length = count > 3 ? 2.4 : 1.8;
  const out = Math.min(body.radius * (0.55 + 0.3 * k), FLINCH_REACH * body.radius - length);
  for (let index = 0; index < count; index += 1) {
    const angle = -Math.PI * 0.7 + (index / count) * Math.PI * 1.4 + noise(seed, 760 + index) * 0.3;
    shard(
      painter,
      { x: at.x + Math.cos(angle) * out, y: at.y + Math.sin(angle) * out * 0.7 },
      angle,
      length,
      alpha * (1 - 0.7 * k),
    );
  }
}

/** The swing's steel arc, from up behind the body round through the ghost ahead, `k` swept. */
function swing(painter: SignaturePainter, body: Body, k: number, alpha: number): void {
  if (k <= 0 || alpha <= 0) {
    return;
  }
  const centre = centreOf(body);
  const ahead = aheadOf(body);
  const to = Math.atan2(ahead.y - centre.y, ahead.x - centre.x);
  const from = -Math.PI * 0.8;
  const radius = SWING_RADIUS * body.radius;
  const arc = Array.from({ length: 9 }, (_, index) => {
    const angle = from + ((to - from) * k * index) / 8;
    return { x: centre.x + Math.cos(angle) * radius, y: centre.y + Math.sin(angle) * radius };
  });
  painter.lineStyle(2.2, ARCANE_PLUM, 0.35 * alpha);
  painter.strokePoints(arc, false);
  painter.lineStyle(1.2, STEEL, 0.9 * alpha);
  painter.strokePoints(arc, false);
}

/** Air of Disenchantment's break: the brass ring at the feet in four pieces flying apart, `k` 0..1. */
function brassBreak(painter: SignaturePainter, body: Body, k: number, alpha: number): void {
  const radius = body.radius + ENCHANT_RING_OFFSET;
  for (let piece = 0; piece < 4; piece += 1) {
    const mid = (piece / 4) * Math.PI * 2 + Math.PI / 4;
    const fly = BREAK_FLY * k;
    const arc = Array.from({ length: 5 }, (_, index) => {
      const angle = mid - 0.55 + (1.1 * index) / 4;
      return {
        x: body.at.x + Math.cos(mid) * fly + Math.cos(angle) * radius,
        y: body.at.y + Math.sin(mid) * fly + Math.sin(angle) * radius,
      };
    });
    painter.lineStyle(1.5, ENCHANTMENT_COLOUR, alpha);
    painter.strokePoints(arc, false);
  }
}

/** Fevered Dreams' gain arriving at a foe's chest: a pink ring closing onto it, `k` 0..1. */
function gain(painter: SignaturePainter, body: Body, k: number, alpha: number): void {
  const chest = { x: body.at.x, y: body.at.y - body.tall * 0.5 };
  const radius = 1.5 + 4.5 * (1 - k);
  painter.lineStyle(1.8, ARCANE_PLUM, 0.45 * alpha);
  painter.strokeCircle(chest.x, chest.y, radius);
  painter.lineStyle(0.9, ARCANE_PINK, 0.95 * alpha);
  painter.strokeCircle(chest.x, chest.y, radius);
  painter.fillStyle(ARCANE_PINK, 0.9 * alpha);
  painter.fillCircle(chest.x, chest.y, 1.1);
}

/**
 * Arcane Conundrum's payback: `count` motes, six unless told (#5426 pays
 * four), converging on the caster's hand from all round, `k` 0..1.
 */
export function payback(
  painter: SignaturePainter,
  hand: Point,
  k: number,
  alpha: number,
  seed: number,
  count = PAYBACK_MOTES,
): void {
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2 + noise(seed, 780 + index) * 0.5;
    const out = PAYBACK_REACH * (1 - k);
    mote(painter, { x: hand.x + Math.cos(angle) * out, y: hand.y + Math.sin(angle) * out }, alpha);
  }
}

/** The payback's box round the caster's hand: its motes' reach. */
export function paybackBounds(hand: Point): Box {
  const reach = PAYBACK_REACH + 4;
  return {
    left: hand.x - reach,
    top: hand.y - reach,
    right: hand.x + reach,
    bottom: hand.y + reach,
  };
}

// --- The hexes -----------------------------------------------------------------

/** One hex the foe strikes: its pane, and what its trigger and its wearing draw. */
interface Misstep {
  readonly kind: PaneKind;
  readonly glyph: GlyphInk;
  readonly elite?: true;
  /** What its trigger's damage draws on the bearer: the misstep through the ghost, or the flinch. */
  readonly beat?: "misstep" | "flinch";
  /** The pink spark at the bearer's head on that beat, px. */
  readonly spark?: number;
  /** Wandering Eye: a plain spark on every other foe its trigger hurt. */
  readonly splash?: true;
  /** The drag bar: its pace over the slowed cast bar, and the casts it slows. */
  readonly drag?: { readonly pace: number; readonly slows: Slows };
  /** Sum of All Fears: the slowed arc while it moves. */
  readonly arc?: true;
  /** Calculated Risk: the hard flinch on its bearer's backfire. */
  readonly backfire?: true;
  /** Arcane Conundrum: motes to the caster when a copy ends, and off the head. */
  readonly pays?: true;
  /** Fevered Dreams: the gain at each foe the spread reached. */
  readonly spreads?: true;
  /** Air of Disenchantment: the brass ring breaking where the cast stripped one. */
  readonly breaks?: true;
}

/** The eleven by status id, which is the skill's own id without its profession. */
const MISSTEPS = {
  clumsiness: { kind: "cocked", glyph: STUMBLING, beat: "misstep", spark: 3 },
  ineptitude: { kind: "cocked", glyph: BARRED, elite: true, beat: "misstep", spark: 4.2 },
  "wandering-eye": { kind: "cocked", glyph: AWAY, beat: "misstep", spark: 3, splash: true },
  frustration: {
    kind: "whole",
    glyph: STOPPED,
    beat: "flinch",
    spark: 2.4,
    drag: { pace: 1.5, slows: "spells" },
  },
  fragility: { kind: "whole", glyph: CRACKED, beat: "flinch", spark: 1.6 },
  "arcane-conundrum": {
    kind: "frosted",
    glyph: KNOTTED,
    drag: { pace: 2, slows: "spells" },
    pays: true,
  },
  "confusing-images": { kind: "frosted", glyph: DOUBLED, drag: { pace: 2, slows: "non-attack" } },
  "fevered-dreams": { kind: "whole", glyph: FEVERED, elite: true, spreads: true },
  "sum-of-all-fears": {
    kind: "frosted",
    glyph: WEIGHED,
    drag: { pace: 1.33, slows: "spells" },
    arc: true,
  },
  "calculated-risk": { kind: "whole", glyph: RISKED, backfire: true },
  "air-of-disenchantment": { kind: "frosted", glyph: UNRINGED, elite: true, breaks: true },
} as const satisfies Record<string, Misstep>;
type MisstepId = keyof typeof MISSTEPS;

const BY_STATUS: ReadonlyMap<string, Misstep> = new Map(Object.entries(MISSTEPS));

/** The drag bar's pace for each hex that has one, by status id. */
export const DRAG_PACE: Readonly<Partial<Record<MisstepId, number>>> = Object.fromEntries(
  Object.entries(MISSTEPS).flatMap(([id, misstep]: [string, Misstep]) =>
    misstep.drag === undefined ? [] : [[id, misstep.drag.pace]],
  ),
);

/**
 * The frontmost of these panes `worn` hangs: the hex fan's order (whole,
 * cocked, frosted), and among one kind the first worn. Only it draws the
 * ghost ahead.
 */
export function frontMisstepOf(worn: readonly string[]): string | undefined {
  let front: string | undefined;
  let rank = Number.POSITIVE_INFINITY;
  for (const id of worn) {
    const misstep = BY_STATUS.get(id);
    if (misstep !== undefined && FAN[misstep.kind] < rank) {
      front = id;
      rank = FAN[misstep.kind];
    }
  }
  return front;
}

/** The hex board's pane for one of these: silvered, gold-edged for its first second if elite. */
function hexOf(misstep: Misstep): Hex {
  return misstep.elite === true
    ? { kind: misstep.kind, glyph: misstep.glyph, gold: "elite", silvered: true }
    : { kind: misstep.kind, glyph: misstep.glyph, silvered: true };
}

/** Seconds since the hex landed, read even under reduced motion: where the cast's still holds. */
function sinceOf(frame: OnBodyFrame): number {
  return frame.startedAt === null ? Number.POSITIVE_INFINITY : frame.clock - frame.startedAt;
}

/** How far out of the body the ghost stands: half way for the still, else stepping out as it lands. */
function ghostOut(frame: OnBodyFrame): number {
  if (frame.reducedMotion) {
    return sinceOf(frame) < STILL_SECONDS ? 0.5 : 1;
  }
  return easeOut(clamp01(sinceOf(frame) / STEP_OUT_SECONDS));
}

/** Calculated Risk's backfire on its bearer, while its 400 ms play: the hard flinch and the big spark. */
function backfired(painter: SignaturePainter, frame: OnBodyFrame): void {
  if (frame.backfiredAt === null) {
    return;
  }
  const since = frame.clock - frame.backfiredAt;
  if (since < 0 || since >= BACKFIRE_SECONDS) {
    return;
  }
  const k = frame.reducedMotion ? 0.5 : since / BACKFIRE_SECONDS;
  const fade = frame.reducedMotion ? 1 : 1 - k;
  flinch(painter, frame, 5, k, fade, frame.seed);
  spark(painter, headOf(frame), 4 * (1 - 0.4 * k), fade);
}

/** Arcane Conundrum's six motes rising off the head as a copy ends, `t` 0..1, under r+6. */
function risingMotes(painter: SignaturePainter, frame: OnBodyFrame, t: number): void {
  const head = headOf(frame);
  const high = topOf(frame) - 4;
  const rise = frame.reducedMotion ? 0.5 : easeOut(t);
  for (let index = 0; index < PAYBACK_MOTES; index += 1) {
    const x = head.x + (index - (PAYBACK_MOTES - 1) / 2) * 2.4;
    const y = head.y + (high - head.y) * rise * (0.6 + 0.4 * noise(frame.seed, 790 + index));
    mote(painter, { x, y }, 1 - t);
  }
}

/**
 * Its end: dust and the ghost thinning when it ran out; when it left early
 * (triggered or stripped), the pane shatters into the head, and the ghost
 * goes to the dispel's shards unless a cocked pane's trigger already broke it.
 */
function paintEnd(
  painter: SignaturePainter,
  misstep: Misstep,
  id: string,
  frame: OnBodyFrame,
  t: number,
): void {
  const front = frontMisstepOf(frame.worn) === id;
  const early = frame.endsAt !== null && frame.endsAt - frame.clock > ENDED_EARLY;
  if (misstep.pays === true) {
    risingMotes(painter, frame, t);
  }
  if (!early) {
    dissolve(painter, hexOf(misstep), frame, t);
    if (front) {
      const alpha = (frame.reducedMotion ? 0.5 : 1 - t) * 0.8;
      phantasm(painter, frame, 1, 1, alpha, aheadOf(frame));
    }
    return;
  }
  const slot = slotOf(frame, misstep.kind);
  const look = { ...wornLook(hexOf(misstep), frame), formed: 1, gold: 0, cracked: 4 };
  const k = frame.reducedMotion ? 0.6 : easeOut(clamp01(t / 0.6));
  const fade = frame.reducedMotion ? 1 - t : 1 - clamp01((t - 0.6) / 0.4);
  if (frame.reducedMotion || t < 0.2) {
    arcanePane(painter, slot, misstep.kind, misstep.glyph, {
      ...look,
      alpha: frame.reducedMotion ? 1 - t : 1 - t / 0.2,
    });
  }
  inwardShatter(painter, slot, headOf(frame), k, fade, frame.seed);
  if (front && misstep.kind !== "cocked") {
    dispel(painter, frame, 1, k, fade, frame.seed, aheadOf(frame));
  }
  shardDust(
    painter,
    feetOf(frame),
    0.6 * frame.radius,
    clamp01((t - 0.3) * 3) * (1 - t),
    frame.seed,
  );
}

/** A hex worn on one body: the ghost ahead and the pane over it, its cue, and its end. */
function worn(id: MisstepId): OnBodyArt {
  const misstep: Misstep = MISSTEPS[id];
  const hex = hexOf(misstep);
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      if (frontMisstepOf(frame.worn) === id) {
        phantasm(painter, frame, 1, ghostOut(frame), 0.9, aheadOf(frame));
      }
      const look = wornLook(hex, frame);
      const still = frame.reducedMotion && sinceOf(frame) < STILL_SECONDS;
      const slot = slotOf(frame, misstep.kind);
      arcanePane(
        painter,
        slot,
        misstep.kind,
        misstep.glyph,
        still ? { ...look, formed: 0.5 } : look,
      );
      if (
        misstep.drag !== undefined &&
        frame.castProgress !== null &&
        slowsCast(misstep.drag.slows, frame.castType)
      ) {
        dragBar(painter, frame, frame.castProgress, misstep.drag.pace);
      }
      if (misstep.arc === true && frame.moving !== undefined) {
        slowedArc(painter, frame);
      }
      if (misstep.backfire === true) {
        backfired(painter, frame);
      }
    },
    // The ghost stands up to 1.7 r right of the body's centre.
    bounds: bodyBounds(1.8, 8),
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        paintEnd(painter, misstep, id, frame, t);
      },
    },
  };
}

// --- The strikes -----------------------------------------------------------------

/** The misstep on its bearer: the arc through the ghost, the ghost in shards, the spark, the snap. */
function missteps(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  size: number,
  t: number,
): void {
  const body = bodyOf(frame, hit);
  const still = frame.reducedMotion;
  const fade = still ? 1 : 1 - t;
  swing(painter, body, still ? 1 : clamp01(t / SWING_SHARE), still ? 0.5 : 1 - t);
  dispel(painter, body, 1, still ? 0.6 : easeOut(t), fade, seedOf(frame, hit), aheadOf(body));
  spark(painter, headOf(body), size * (1 - 0.4 * t), fade);
  if (hit.interrupted) {
    snapOn(painter, frame, hit);
  }
}

/**
 * A hex's strike. A `marked` hit is the cast: the pane forms, a thread from
 * the hand to the first only, the area's copies forming without one; Air
 * of Disenchantment's brass breaks where it stripped. An unmarked hit is a
 * trigger: the misstep or the flinch on damage, Fevered Dreams' gain on a
 * spread. Arcane Conundrum's end pays the caster six motes, hits or none.
 */
function strike(misstep: Misstep): ImpactArt {
  const art: ImpactArt = {
    life: strikeLife,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.age >= strikeLife(frame)) {
        return;
      }
      const t = beatOf(frame);
      const still = frame.reducedMotion;
      const fade = still ? 1 : 1 - t;
      let threaded = false;
      let struck = false;
      for (const hit of frame.hits) {
        const body = bodyOf(frame, hit);
        if (hit.marked) {
          forms(painter, frame, hit, misstep.kind, !threaded);
          threaded = true;
          if (misstep.breaks === true && hit.removed >= 1) {
            brassBreak(painter, body, still ? 0.5 : easeOut(t), fade);
          }
        } else if (hit.dead) {
          continue;
        } else if (misstep.beat === "misstep" && hit.damage >= 1) {
          if (!struck) {
            missteps(painter, frame, hit, misstep.spark ?? 3, t);
            struck = true;
          } else if (misstep.splash === true) {
            spark(painter, headOf(body), 2.4 * (1 - 0.4 * t), fade);
          }
        } else if (misstep.beat === "flinch" && hit.damage >= 1) {
          flinch(painter, body, 3, still ? 0.5 : t, fade, seedOf(frame, hit));
          spark(painter, headOf(body), (misstep.spark ?? 2) * (1 - 0.4 * t), fade);
        } else if (misstep.spreads === true) {
          gain(painter, body, still ? 0.5 : easeOut(t), fade);
        }
      }
      if (misstep.pays === true && frame.energy && frame.caster !== undefined) {
        payback(painter, frame.caster, still ? 0.5 : easeOut(t), fade, frame.seed);
      }
    },
    bounds: statusBounds,
  };
  return misstep.pays === true ? { ...art, energyOnly: true, casterBounds: paybackBounds } : art;
}

/**
 * Signet of Clumsiness' strike: the thread from the hand to the first head,
 * and at every foe it names the strike pane forming at the head, unsilvered
 * and with no ghost, gone with the spark on damage; the snap where it cut
 * a swing short, dust where it knocked one down. Nothing at a corpse.
 */
const SIGNET: ImpactArt = {
  life: strikeLife,
  paintGround(painter, frame) {
    if (frame.age >= strikeLife(frame)) {
      return;
    }
    for (const hit of frame.hits) {
      if (hit.knocked && !hit.dead) {
        const dust = frame.reducedMotion ? 0.8 : 1 - beatOf(frame);
        shardDust(painter, feetOf(bodyOf(frame, hit)), 10, dust, seedOf(frame, hit));
      }
    }
  },
  paintAir(painter, frame) {
    if (frame.age >= strikeLife(frame)) {
      return;
    }
    const t = beatOf(frame);
    const still = frame.reducedMotion;
    const fade = still ? 1 : 1 - t;
    const living = frame.hits.filter((hit) => !hit.dead);
    const first = living[0];
    if (first !== undefined && frame.caster !== undefined) {
      const reach = still ? 1 : clamp01(frame.age / 0.08);
      const alpha = still ? 1 : 1 - clamp01((frame.age - 0.15) / 0.1);
      mindThread(painter, frame.caster, headOf(bodyOf(frame, first)), reach, alpha);
    }
    for (const hit of living) {
      const head = headOf(bodyOf(frame, hit));
      const seed = seedOf(frame, hit);
      const formed = still ? 1 : clamp01(t / 0.3);
      const gone = hit.damage >= 1 && !still ? clamp01((t - 0.3) / 0.2) : 0;
      glassPane(painter, head, STRIKE_PANE, formed, 1 - gone, seed, false);
      SEALED(painter, head, (STRIKE_PANE / 5.2) * 0.6 * (0.3 + 0.7 * formed), 1 - gone);
      if (hit.damage >= 1) {
        if (!still && gone > 0 && gone < 0.5) {
          shatterFlash(painter, head, PANE_TALL, 1 - gone * 2);
        }
        spark(painter, head, 3, fade);
      }
      if (hit.interrupted) {
        snapOn(painter, frame, hit);
      }
    }
  },
  bounds: statusBounds,
};

// --- The twelve ------------------------------------------------------------------

/** A hex's signature: the hand's glyph ring, its strike and its look worn. */
function misstep(id: MisstepId): SkillSignature {
  return { cast: HAND_CAST, impact: strike(MISSTEPS[id]), onBody: worn(id) };
}

/** Clumsiness (#5425): cocked, the stumbling figure; the misstep with the snap, ends in shards. */
export const CLUMSINESS = misstep("clumsiness");
/** Ineptitude (#5425, elite): cocked, eyes barred; the misstep with no snap, the biggest spark. */
export const INEPTITUDE = misstep("ineptitude");
/** Wandering Eye (#5425): cocked, looking away; the misstep and a spark on every foe it splashed. */
export const WANDERING_EYE = misstep("wandering-eye");
/** Frustration (#5425): whole, stopped at the mouth; the drag bar at 1.5, the flinch when cut short. */
export const FRUSTRATION = misstep("frustration");
/** Fragility (#5425): whole, cracked; the flinch and the smallest spark on each condition's turn. */
export const FRAGILITY = misstep("fragility");
/** Arcane Conundrum (#5425): frosted, the knot; the drag bar at 2, motes to the caster at each end. */
export const ARCANE_CONUNDRUM = misstep("arcane-conundrum");
/** Confusing Images (#5425): frosted, two figures; the drag bar at 2 on all but attacks. */
export const CONFUSING_IMAGES = misstep("confusing-images");
/** Fevered Dreams (#5425, elite): whole, heat lines; the pink gain at each foe a condition spread to. */
export const FEVERED_DREAMS = misstep("fevered-dreams");
/** Sum of All Fears (#5425): frosted, three weights; the slowed arc and the drag bar at 1.33. */
export const SUM_OF_ALL_FEARS = misstep("sum-of-all-fears");
/** Calculated Risk (#5425): whole, the spark in the chest; the hard flinch when its bearer backfires. */
export const CALCULATED_RISK = misstep("calculated-risk");
/** Air of Disenchantment (#5425, elite): frosted, the broken ring; the brass breaks as it lands. */
export const AIR_OF_DISENCHANTMENT = misstep("air-of-disenchantment");

/** Signet of Clumsiness (#5425): a seal in the hand, the strike pane at each head it names. */
export const SIGNET_OF_CLUMSINESS: SkillSignature = { cast: castOf("seal"), impact: SIGNET };

export const ARCANE_MISSTEP_SIGNATURES: SignatureTable = {
  // Illusion Magic: the images the foe strikes (#5425).
  "mesmer.clumsiness": CLUMSINESS,
  "mesmer.ineptitude": INEPTITUDE,
  "mesmer.wandering-eye": WANDERING_EYE,
  "mesmer.frustration": FRUSTRATION,
  "mesmer.fragility": FRAGILITY,
  "mesmer.arcane-conundrum": ARCANE_CONUNDRUM,
  "mesmer.confusing-images": CONFUSING_IMAGES,
  "mesmer.fevered-dreams": FEVERED_DREAMS,
  "mesmer.sum-of-all-fears": SUM_OF_ALL_FEARS,
  "mesmer.calculated-risk": CALCULATED_RISK,
  "mesmer.air-of-disenchantment": AIR_OF_DISENCHANTMENT,
  "mesmer.signet-of-clumsiness": SIGNET_OF_CLUMSINESS,
};
