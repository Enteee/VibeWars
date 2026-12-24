/**
 * Illusion Magic, the images that feed (#5421, ADR-0070): Mesmer slice 4,
 * board A of #5273, the third of the Arcane family, on the hex board's panes
 * (`arcane-statuses.ts`), drawn from docs/art/5273-arcane-illusion-study.md.
 *
 * The phantasm is the mark: a ghost of the body's outline, plum under lilac
 * with a glass-pale face, standing up and behind the body at (-0.75 r,
 * -0.5 r). It is the body's, not the hex's: however many images a body
 * wears, only the frontmost Illusion pane in the hex fan draws the ghost
 * and its feed, square motes rising from the head into it, one count per
 * hex. Each hex still hangs its pane at the slot, silvered (a mirror shows
 * what is not there), frosted but for Recurring Insecurity's whole one.
 *
 * Two ends. A plain image's pane dissolves to the feet and its ghost thins.
 * The three with an `ends` trigger (Phantom Pain, Shrinking Armor, Illusion
 * of Pain) step in instead: the trigger is logged under the hex's own id, so
 * its `impact` fires again at the end on a hit that is not `marked`, and the
 * ghost steps into the body with a pink ring widening. Their `OnBodyEnd` is
 * empty, or the step-in would play twice (#5385). On a corpse it draws
 * nothing: the image died with the body.
 *
 * Nothing reaches past r+6 over the body but the ghost, whose far edge
 * crosses the band by design. Under reduced motion each beat holds one
 * still: no mote climbs, no ring travels.
 */

import { isSpell, type SkillType } from "@vibewars/game-core";

import {
  END_SECONDS,
  FAN,
  HAND_CAST,
  PANE_TALL,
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
import {
  ARCANE_GLASS,
  ARCANE_PANE,
  ARCANE_PINK,
  ARCANE_PLUM,
  along,
  glassPane,
  mindThread,
  mote,
  shard,
  shardDust,
  shatterFlash,
  spark,
  sparkle,
} from "./arcane-vocab.js";
import { noise } from "./meteor-shower.js";
import {
  bodyBounds,
  clamp01,
  easeOut,
  elapsed,
  holds,
  none,
  STILL_FLASH,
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

/** Where the phantasm stands, body radii from the body's centre: up and behind. */
const STAND_SIDE = -0.75;
const STAND_UP = -0.5;
/** How long the ghost takes to step out of the body, s. */
const STEP_OUT_SECONDS = 0.4;
/** How long one mote takes from the head into the ghost, s. */
const FEED_SECONDS = 1.6;
/** How long a strike's beat plays, the forming or the step-in, s. */
const BEAT_SECONDS = 0.5;
/** The pulse: its ring runs r to r+6 in this long, s. */
const PULSE_SECONDS = 0.3;
/** How far past r the pulse's ring and the closing ring reach, px. */
const PULSE_REACH = 6;
/** How far past r the step-in's ring widens, px. */
const STEP_RING = 4;
/** How long a worn look's reduced-motion still holds, s: the forming pane's and a reapply's. */
const STILL_SECONDS = 0.3;
/** Recurring Insecurity's reapply: the shatter, then the pane forming again, s. */
const RENEW_BREAK = 0.25;
const RENEW_FORM = 0.4;
/** An end this long before its `endsAt` was a strip, not the hex running out, s. */
const STRIPPED_EARLY = 0.5;
/** A heal this large closes the ring at its boldest: Illusion of Pain's own is about it. */
const HEAL_FULL = 100;
/** The slowed arc's sweep, s, and its half-span either side of the facing, rad. */
const ARC_SECONDS = 1.2;
const ARC_SPAN = 1.1;
/** The drag bar's height over the body's top, px: under r+6. */
const DRAG_UP = 4.5;
/** Accumulated Pain's strike pane round the head, px across. */
const STRIKE_PANE = 12;

// --- The glyphs ---------------------------------------------------------------

/** A glyph stroke through `points` u from the pane's centre: plum under glass. */
export function stroke(
  painter: SignaturePainter,
  at: Point,
  scale: number,
  points: readonly (readonly [number, number])[],
  alpha: number,
  closed = false,
): void {
  const path = points.map(([x, y]) => glyphPoint(at, scale, x, y));
  painter.lineStyle(1.1, ARCANE_PLUM, 0.9 * alpha);
  painter.strokePoints(path, closed);
  painter.lineStyle(0.45, ARCANE_GLASS, 0.9 * alpha);
  painter.strokePoints(path, closed);
}

/** A glyph's dot, `radius` u: plum round a glass core. */
export function dot(painter: SignaturePainter, at: Point, radius: number, alpha: number): void {
  painter.fillStyle(ARCANE_PLUM, 0.9 * alpha);
  painter.fillCircle(at.x, at.y, radius);
  painter.fillStyle(ARCANE_GLASS, 0.9 * alpha);
  painter.fillCircle(at.x, at.y, radius * 0.5);
}

/** The little figure every Illusion glyph varies, `dx`, `dy` u off the centre: a head and shoulders. */
export function figure(
  painter: SignaturePainter,
  at: Point,
  scale: number,
  alpha: number,
  dx = 0,
  dy = 0,
): void {
  const centre = glyphPoint(at, scale, dx, dy);
  dot(painter, glyphPoint(centre, scale, 0, -1.4), 0.55, alpha);
  stroke(
    painter,
    centre,
    scale,
    [
      [-1.3, 1.6],
      [-1.1, 0.1],
      [0, -0.4],
      [1.1, 0.1],
      [1.3, 1.6],
    ],
    alpha,
  );
}

/** The phantasm alone. */
const LONE: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha);
};

/** The nightmare: the figure under a jagged crown, the dream over the dreamer. */
const CROWNED: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha, 0, 0.5);
  stroke(
    painter,
    at,
    scale,
    [
      [-1.3, -1.3],
      [-0.7, -2.2],
      [0, -1.4],
      [0.7, -2.2],
      [1.3, -1.3],
    ],
    alpha,
  );
};

/** Phantom Pain: the figure with the Deep Wound's notch cut in its side. */
const GAPPED: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha);
  stroke(
    painter,
    at,
    scale,
    [
      [1.6, -0.2],
      [0.6, 0.6],
      [1.6, 1.4],
    ],
    alpha,
  );
};

/** Shrinking Armor: two chevrons closing on the figure's head. */
const FRAMED: GlyphInk = (painter, at, scale, alpha) => {
  dot(painter, glyphPoint(at, scale, 0, -0.2), 0.55, alpha);
  stroke(
    painter,
    at,
    scale,
    [
      [-1.6, -1.2],
      [0, -2.2],
      [1.6, -1.2],
    ],
    alpha,
  );
  stroke(
    painter,
    at,
    scale,
    [
      [-1.6, 2.2],
      [0, 1.2],
      [1.6, 2.2],
    ],
    alpha,
  );
};

/** Crippling Anguish: the figure with a link under its legs. */
const HOBBLED: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha, 0, -0.6);
  stroke(
    painter,
    at,
    scale,
    [
      [-0.9, 1.6],
      [-0.9, 2.4],
      [0.9, 2.4],
      [0.9, 1.6],
    ],
    alpha,
    true,
  );
};

/** Migraine: a zigzag through the head. */
const ACHING: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha, 0, 0.4);
  stroke(
    painter,
    at,
    scale,
    [
      [-1.8, -1.2],
      [-0.9, -1.8],
      [0, -1],
      [0.9, -1.8],
      [1.8, -1.2],
    ],
    alpha,
  );
};

/** Images of Remorse: two figures, the image pale and a step behind. */
const REGRETFUL: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale * 0.8, alpha * 0.6, -0.9, -0.75);
  figure(painter, at, scale * 0.8, alpha, 0.75, 0.75);
};

/** Illusion of Pain: the figure over a pulse. */
const PULSING: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha, 0, -0.7);
  stroke(
    painter,
    at,
    scale,
    [
      [-1.8, 2],
      [-0.8, 2],
      [-0.4, 1.1],
      [0.2, 2.6],
      [0.6, 2],
      [1.8, 2],
    ],
    alpha,
  );
};

/** Recurring Insecurity: the figure inside a loop that comes round again. */
const RINGED: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale * 0.7, alpha);
  const loop = Array.from({ length: 11 }, (_, index) => {
    const angle = -Math.PI * 0.3 + (index / 10) * Math.PI * 1.56;
    return [Math.cos(angle) * 2.4, Math.sin(angle) * 2.4] as const;
  });
  stroke(painter, at, scale, loop, alpha);
  const [x, y] = loop[loop.length - 1] ?? [0, 0];
  stroke(
    painter,
    at,
    scale,
    [
      [x - 0.9, y - 0.2],
      [x, y],
      [x + 0.2, y - 0.9],
    ],
    alpha,
  );
};

/** Accumulated Pain: the notch, a wedge cut from a bar, and two hairlines for the two hexes. */
const NOTCHED: GlyphInk = (painter, at, scale, alpha) => {
  stroke(
    painter,
    at,
    scale,
    [
      [-0.2, -1.6],
      [-1.2, 0],
      [-0.2, 1.6],
    ],
    alpha,
  );
  stroke(
    painter,
    at,
    scale,
    [
      [0.8, -1.2],
      [0.8, 1.2],
    ],
    alpha,
  );
  stroke(
    painter,
    at,
    scale,
    [
      [1.6, -1.2],
      [1.6, 1.2],
    ],
    alpha,
  );
};

// --- The phantasm ---------------------------------------------------------------

/** The body's centre, where the ghost steps out of and back into. */
export function centreOf(body: Body): Point {
  return { x: body.at.x, y: topOf(body) + body.radius };
}

/** Where the ghost stands when it has stepped out: up and behind. */
export function standOf(body: Body): Point {
  const centre = centreOf(body);
  return {
    x: centre.x + STAND_SIDE * body.radius,
    y: centre.y + STAND_UP * body.radius,
  };
}

/**
 * The phantasm: a ghost of the body's outline, `size` of it, `out` of the
 * way from the body's centre to its `stand`, behind unless told (#5425
 * stands it ahead). Plum disc, plum and lilac rings, and the glass-pale face
 * in the hood of it.
 */
export function phantasm(
  painter: SignaturePainter,
  body: Body,
  size: number,
  out: number,
  alpha: number,
  stand = standOf(body),
): void {
  if (alpha <= 0) {
    return;
  }
  const on = clamp01(out);
  const at = along(centreOf(body), stand, on);
  const radius = body.radius * size * (0.3 + 0.7 * on);
  painter.fillStyle(ARCANE_PLUM, 0.4 * alpha);
  painter.fillCircle(at.x, at.y, radius);
  painter.lineStyle(2, ARCANE_PLUM, 0.63 * alpha);
  painter.strokeCircle(at.x, at.y, radius);
  painter.lineStyle(1, ARCANE_PANE, 0.85 * alpha);
  painter.strokeCircle(at.x, at.y, radius);
  painter.lineStyle(0.5, ARCANE_PANE, 0.27 * alpha);
  painter.strokeCircle(at.x, at.y, radius * 0.7);
  const face = { x: at.x, y: at.y - radius * 0.42 };
  painter.fillStyle(ARCANE_GLASS, 0.77 * alpha);
  painter.fillCircle(face.x, face.y, 0.24 * radius);
  painter.fillStyle(ARCANE_PANE, 0.72 * alpha);
  painter.fillCircle(face.x, face.y, 0.15 * radius);
}

/**
 * The feed: `count` square motes on the line from the head into the ghost,
 * each `climb` further up it, a turn being the whole way. Under reduced
 * motion they stand at fixed stations, one a pip.
 */
function feed(
  painter: SignaturePainter,
  body: Body,
  count: number,
  climb: number,
  seed: number,
): void {
  const from = headOf(body);
  const to = standOf(body);
  const long = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const across = { x: -(to.y - from.y) / long, y: (to.x - from.x) / long };
  for (let index = 0; index < count; index += 1) {
    const t = ((index + 0.5) / count + climb) % 1;
    const side = (noise(seed, 700 + index) - 0.5) * 4;
    const at = along(from, to, t);
    mote(painter, { x: at.x + across.x * side, y: at.y + across.y * side }, 0.95 - 0.35 * t);
  }
}

/**
 * The step-in, `k` 0..1: the ghost walks from its stand into the body,
 * shrinking and fading, and a pink ring widens from the ghost's centre to
 * r+4 round the body. The wound or the heal it leaves is someone else's cue.
 */
function stepIn(
  painter: SignaturePainter,
  body: Body,
  size: number,
  k: number,
  alpha: number,
): void {
  const centre = centreOf(body);
  const at = along(standOf(body), centre, k);
  const radius = body.radius * size * (1 - 0.35 * k);
  const ghost = alpha * (1 - 0.6 * k);
  painter.fillStyle(ARCANE_PLUM, 0.3 * ghost);
  painter.fillCircle(at.x, at.y, radius);
  painter.lineStyle(1.6, ARCANE_PLUM, 0.55 * ghost);
  painter.strokeCircle(at.x, at.y, radius);
  painter.lineStyle(0.8, ARCANE_PANE, 0.8 * ghost);
  painter.strokeCircle(at.x, at.y, radius);
  const ring = (body.radius + STEP_RING) * k;
  if (ring > 0.5) {
    painter.lineStyle(1.8, ARCANE_PLUM, 0.4 * alpha);
    painter.strokeCircle(at.x, at.y, ring);
    painter.lineStyle(0.9, ARCANE_PINK, 0.9 * alpha);
    painter.strokeCircle(at.x, at.y, ring);
  }
}

/** Illusion of Pain's heal: a glass-white ring closing from r+6 onto the body, `k` 0..1, bolder for more. */
function closingRing(
  painter: SignaturePainter,
  body: Body,
  healedFor: number,
  k: number,
  alpha: number,
): void {
  const centre = centreOf(body);
  const radius = body.radius + PULSE_REACH * (1 - k);
  painter.lineStyle(0.8 + 1.2 * clamp01(healedFor / HEAL_FULL), ARCANE_GLASS, 0.95 * alpha);
  painter.strokeCircle(centre.x, centre.y, radius);
}

/** Illusion of Pain's second: the pink ring leaving the body r to r+6, `k` 0..1, and the spark at the head. */
function pulse(painter: SignaturePainter, body: Body, k: number, alpha: number): void {
  const centre = centreOf(body);
  const radius = body.radius + PULSE_REACH * k;
  const fade = alpha * (1 - 0.6 * k);
  painter.lineStyle(1.8, ARCANE_PLUM, 0.4 * fade);
  painter.strokeCircle(centre.x, centre.y, radius);
  painter.lineStyle(0.9, ARCANE_PINK, 0.95 * fade);
  painter.strokeCircle(centre.x, centre.y, radius);
  spark(painter, headOf(body), 2.2 * (1 - 0.5 * k), fade);
}

/** The dispel: the ghost breaking into shards flying off its `stand`, `k` 0..1. It was never there. */
export function dispel(
  painter: SignaturePainter,
  body: Body,
  size: number,
  k: number,
  alpha: number,
  seed: number,
  stand = standOf(body),
): void {
  const at = stand;
  const out = body.radius * size * (0.6 + 0.5 * k);
  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2 + noise(seed, 740 + index) * 0.4;
    shard(
      painter,
      { x: at.x + Math.cos(angle) * out, y: at.y + Math.sin(angle) * out * 0.7 },
      angle,
      2.2,
      alpha * (1 - k),
    );
  }
}

/**
 * Crippling Anguish's slowed arc: a lagging progress arc at the feet toward
 * where the body faces, filling at half pace. Only drawn while it moves.
 */
export function slowedArc(painter: SignaturePainter, frame: OnBodyFrame): void {
  const way = Math.atan2(frame.facing.y, frame.facing.x);
  const across = frame.radius + 3;
  const deep = 0.45;
  const arc = (from: number, to: number): Point[] =>
    Array.from({ length: 9 }, (_, index) => {
      const angle = way + from + ((to - from) * index) / 8;
      return {
        x: frame.at.x + Math.cos(angle) * across,
        y: frame.at.y + Math.sin(angle) * across * deep,
      };
    });
  const fill = frame.reducedMotion ? 0.5 : (elapsed(frame) % ARC_SECONDS) / ARC_SECONDS;
  painter.lineStyle(2.2, ARCANE_PLUM, 0.55);
  painter.strokePoints(arc(-ARC_SPAN, ARC_SPAN), false);
  if (fill > 0.02) {
    painter.lineStyle(1.2, ARCANE_PANE, 0.95);
    painter.strokePoints(arc(-ARC_SPAN, -ARC_SPAN + 2 * ARC_SPAN * fill), false);
  }
}

/**
 * Which casts a slowing hex drags, as game-core slows them
 * (`effectiveActivationSeconds`): `spells` only, or every cast but an
 * attack's or a pet's attack.
 */
export type Slows = "spells" | "non-attack";

/** Whether a hex that slows `slows` drags a cast of `castType`; none while not casting. */
export function slowsCast(slows: Slows, castType: SkillType | null): boolean {
  if (castType === null) {
    return false;
  }
  return slows === "spells"
    ? isSpell(castType)
    : castType !== "attack" && castType !== "pet-attack";
}

/**
 * Migraine's drag bar: while the body casts, a lilac bar over it where the
 * cast would be by now, `pace` times the slowed bar (twice for Migraine),
 * capped full. None otherwise.
 */
export function dragBar(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  castProgress: number,
  pace = 2,
): void {
  const fill = Math.min(1, pace * castProgress);
  const y = topOf(frame) - DRAG_UP;
  const left = frame.at.x - frame.radius;
  const right = frame.at.x + frame.radius;
  painter.lineStyle(2.4, ARCANE_PLUM, 0.7);
  painter.lineBetween(left, y, right, y);
  if (fill > 0) {
    painter.lineStyle(1.4, ARCANE_PANE, 0.95);
    painter.lineBetween(left, y, left + (right - left) * fill, y);
  }
}

// --- The images ------------------------------------------------------------------

/** One image: its pane, its feed, its ghost and how it ends. */
interface Image {
  readonly kind: PaneKind;
  readonly glyph: GlyphInk;
  /** Motes on the feed, one a pip of degeneration (the status's, not a wire field). */
  readonly motes: number;
  /** The ghost against the body: Shrinking Armor's is a shade smaller. */
  readonly size: number;
  readonly elite?: true;
  /** Its `ends` trigger steps the ghost in, from its impact; its `OnBodyEnd` is empty. */
  readonly stepsIn?: true;
  /** Images of Remorse's spark on the cast's damage. */
  readonly remorse?: true;
  /** Illusion of Pain's pulse each second, and its heal at the end. */
  readonly pains?: true;
  /** What shows its slow: Anguish's arc, Migraine's drag bar. */
  readonly cue?: "arc" | "drag";
  /** Recurring Insecurity's silent reapply re-forms it. */
  readonly recurs?: true;
}

/** The ten by status id, which is the skill's own id without its profession. */
const IMAGES = {
  "conjure-phantasm": { kind: "frosted", glyph: LONE, motes: 5, size: 1 },
  "conjure-nightmare": { kind: "frosted", glyph: CROWNED, motes: 8, size: 1 },
  "phantom-pain": { kind: "frosted", glyph: GAPPED, motes: 3, size: 1, stepsIn: true },
  "shrinking-armor": { kind: "frosted", glyph: FRAMED, motes: 3, size: 0.8, stepsIn: true },
  "crippling-anguish": {
    kind: "frosted",
    glyph: HOBBLED,
    motes: 5,
    size: 1,
    elite: true,
    cue: "arc",
  },
  migraine: { kind: "frosted", glyph: ACHING, motes: 7, size: 1, elite: true, cue: "drag" },
  "images-of-remorse": { kind: "frosted", glyph: REGRETFUL, motes: 3, size: 1, remorse: true },
  "illusion-of-pain": {
    kind: "frosted",
    glyph: PULSING,
    motes: 9,
    size: 1,
    stepsIn: true,
    pains: true,
  },
  "recurring-insecurity": {
    kind: "whole",
    glyph: RINGED,
    motes: 5,
    size: 1,
    elite: true,
    recurs: true,
  },
} as const satisfies Record<string, Image>;
type ImageId = keyof typeof IMAGES;

const BY_STATUS: ReadonlyMap<string, Image> = new Map(Object.entries(IMAGES));

/** The motes on each image's feed, by status id. */
export const FEED_MOTES: Readonly<Record<ImageId, number>> = Object.fromEntries(
  Object.entries(IMAGES).map(([id, image]) => [id, image.motes]),
) as Record<ImageId, number>;

/**
 * The frontmost Illusion pane `worn` hangs: the hex fan's order (whole,
 * cocked, frosted), and among one kind the first worn. Only it draws the
 * ghost and the feed.
 */
export function frontImageOf(worn: readonly string[]): string | undefined {
  let front: string | undefined;
  let rank = Number.POSITIVE_INFINITY;
  for (const id of worn) {
    const image = BY_STATUS.get(id);
    if (image !== undefined && FAN[image.kind] < rank) {
      front = id;
      rank = FAN[image.kind];
    }
  }
  return front;
}

/** The hex board's pane for an image: silvered, gold-edged for its first second if elite. */
function hexOf(image: Image): Hex {
  return image.elite === true
    ? { kind: image.kind, glyph: image.glyph, gold: "elite", silvered: true }
    : { kind: image.kind, glyph: image.glyph, silvered: true };
}

/** Seconds since the image landed, read even under reduced motion: where the cast's still holds. */
function sinceOf(frame: OnBodyFrame): number {
  return frame.startedAt === null ? Number.POSITIVE_INFINITY : frame.clock - frame.startedAt;
}

/** Seconds since Recurring Insecurity's reapply, while its beat plays; `undefined` otherwise. */
function renewalOf(image: Image, frame: OnBodyFrame): number | undefined {
  if (image.recurs !== true || frame.renewedAt === null) {
    return undefined;
  }
  const since = frame.clock - frame.renewedAt;
  const beat = frame.reducedMotion ? STILL_SECONDS : RENEW_BREAK + RENEW_FORM;
  return since >= 0 && since < beat ? since : undefined;
}

/** How far out of the body the ghost stands: stepping out as the image lands, or as it is reapplied. */
function ghostOut(image: Image, frame: OnBodyFrame): number {
  const renewal = renewalOf(image, frame);
  if (frame.reducedMotion) {
    return renewal !== undefined || sinceOf(frame) < STILL_SECONDS ? 0.5 : 1;
  }
  if (renewal !== undefined) {
    return easeOut(clamp01((renewal - RENEW_BREAK) / STEP_OUT_SECONDS));
  }
  return easeOut(clamp01(sinceOf(frame) / STEP_OUT_SECONDS));
}

/** The pane at the slot this frame: forming, worn, or shattering and forming again on a reapply. */
function paintPane(painter: SignaturePainter, image: Image, frame: OnBodyFrame): void {
  const hex = hexOf(image);
  const slot = slotOf(frame, image.kind);
  const look = wornLook(hex, frame);
  const renewal = renewalOf(image, frame);
  if (renewal !== undefined) {
    if (frame.reducedMotion) {
      arcanePane(painter, slot, image.kind, image.glyph, { ...look, formed: 0.5, cracked: 4 });
      inwardShatter(painter, slot, headOf(frame), 0.6, 1, frame.seed);
      return;
    }
    if (renewal < RENEW_BREAK) {
      const k = renewal / RENEW_BREAK;
      arcanePane(painter, slot, image.kind, image.glyph, {
        ...look,
        formed: 1,
        cracked: 4,
        alpha: 1 - k,
      });
      inwardShatter(painter, slot, headOf(frame), easeOut(k), 1 - k * 0.5, frame.seed);
      return;
    }
    const formed = 0.1 + 0.9 * easeOut(clamp01((renewal - RENEW_BREAK) / RENEW_FORM));
    arcanePane(painter, slot, image.kind, image.glyph, { ...look, formed });
    return;
  }
  const still = frame.reducedMotion && sinceOf(frame) < STILL_SECONDS;
  arcanePane(painter, slot, image.kind, image.glyph, still ? { ...look, formed: 0.5 } : look);
}

/** A plain image's end: dust and the ghost thinning, or the shatter and the dispel when it was stripped. */
function plainEnd(
  painter: SignaturePainter,
  image: Image,
  id: string,
  frame: OnBodyFrame,
  t: number,
): void {
  const front = frontImageOf(frame.worn) === id;
  const stripped = frame.endsAt !== null && frame.endsAt - frame.clock > STRIPPED_EARLY;
  if (!stripped) {
    dissolve(painter, hexOf(image), frame, t);
    if (front) {
      phantasm(painter, frame, image.size, 1, (frame.reducedMotion ? 0.5 : 1 - t) * 0.8);
    }
    return;
  }
  const slot = slotOf(frame, image.kind);
  const look = { ...wornLook(hexOf(image), frame), formed: 1, gold: 0, cracked: 4 };
  const k = frame.reducedMotion ? 0.6 : easeOut(clamp01(t / 0.6));
  const fade = frame.reducedMotion ? 1 - t : 1 - clamp01((t - 0.6) / 0.4);
  if (frame.reducedMotion || t < 0.2) {
    arcanePane(painter, slot, image.kind, image.glyph, {
      ...look,
      alpha: frame.reducedMotion ? 1 - t : 1 - t / 0.2,
    });
  }
  inwardShatter(painter, slot, headOf(frame), k, fade, frame.seed);
  if (front) {
    dispel(painter, frame, image.size, k, fade, frame.seed);
  }
  shardDust(
    painter,
    feetOf(frame),
    0.6 * frame.radius,
    clamp01((t - 0.3) * 3) * (1 - t),
    frame.seed,
  );
}

/** An image worn on one body: the ghost under it, the pane, the feed and its cue over it, and its end. */
function worn(id: ImageId): OnBodyArt {
  const image: Image = IMAGES[id];
  return {
    paintUnder(painter, frame) {
      if (holds(frame) && frontImageOf(frame.worn) === id) {
        phantasm(painter, frame, image.size, ghostOut(image, frame), 0.9);
      }
    },
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      paintPane(painter, image, frame);
      if (frontImageOf(frame.worn) === id) {
        const climb = frame.reducedMotion ? 0 : elapsed(frame) / FEED_SECONDS;
        feed(painter, frame, image.motes, climb, frame.seed);
      }
      if (image.cue === "arc" && frame.moving !== undefined) {
        slowedArc(painter, frame);
      }
      if (
        image.cue === "drag" &&
        frame.castProgress !== null &&
        slowsCast("non-attack", frame.castType)
      ) {
        dragBar(painter, frame, frame.castProgress);
      }
    },
    // The ghost stands up to 1.75 r left of the body's centre.
    bounds: bodyBounds(1.8, 8),
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        // A step-in image's end is its trigger's impact: drawing it here too would play it twice.
        if (image.stepsIn !== true) {
          plainEnd(painter, image, id, frame, t);
        }
      },
    },
  };
}

// --- The strikes -----------------------------------------------------------------

/** How long a strike plays: the still flash under reduced motion. */
export function strikeLife(frame: ImpactFrame): number {
  return frame.reducedMotion ? STILL_FLASH : BEAT_SECONDS;
}

/** How far through its beat a strike is, 0..1: held at half under reduced motion. */
export function beatOf(frame: ImpactFrame, seconds = BEAT_SECONDS): number {
  return frame.reducedMotion ? 0.5 : clamp01(frame.age / seconds);
}

/**
 * The cast landing on `hit`: the thread from the hand to the slot and the
 * glint where the pane forms. Without `thread`, the glint alone: an area's
 * copy on a foe beside the target (#5425).
 */
export function forms(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  kind: PaneKind,
  thread = true,
): void {
  const still = frame.reducedMotion;
  const slot = slotOf(bodyOf(frame, hit), kind);
  if (thread && frame.caster !== undefined) {
    mindThread(
      painter,
      frame.caster,
      slot,
      still ? 1 : clamp01(frame.age / 0.08),
      still ? 1 : 1 - clamp01((frame.age - 0.15) / 0.1),
      0.7,
    );
  }
  sparkle(painter, slot, 2.6, still ? 1 : 1 - beatOf(frame));
}

/**
 * An image's strike. A `marked` hit is the cast: the pane forms (the worn
 * look steps the ghost out), with Remorse's spark on its damage and, for an
 * Illusion of Pain recast, the old one's heal closing in the same beat. An
 * unmarked hit is a trigger: Illusion of Pain's pulse on damage, and the
 * step-in at a step-in image's end, never on a corpse.
 */
function strike(image: Image): ImpactArt {
  return {
    life: strikeLife,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.age >= strikeLife(frame)) {
        return;
      }
      const t = beatOf(frame);
      const fade = frame.reducedMotion ? 1 : 1 - t;
      for (const hit of frame.hits) {
        const body = bodyOf(frame, hit);
        if (hit.marked) {
          forms(painter, frame, hit, image.kind);
          if (image.remorse === true && hit.damage >= 1) {
            spark(painter, headOf(body), 3, fade);
          }
          if (image.pains === true && hit.healed >= 1) {
            closingRing(painter, body, hit.healedFor, t, fade);
          }
        } else if (image.pains === true && hit.damage >= 1) {
          const k = beatOf(frame, PULSE_SECONDS);
          if (frame.reducedMotion || frame.age < PULSE_SECONDS) {
            pulse(painter, body, k, 1);
          }
        } else if (image.stepsIn === true && !hit.dead && hit.damage < 1) {
          stepIn(painter, body, image.size, frame.reducedMotion ? 0.5 : easeOut(t), fade);
          if (image.pains === true && hit.healed >= 1) {
            closingRing(painter, body, hit.healedFor, t, fade);
          }
        }
      }
    },
    bounds: statusBounds,
  };
}

/**
 * Accumulated Pain's strike: the hex board's strike pane forms round the
 * head with the notch, unsilvered, and shatters into it in one beat; the
 * spark is the damage. The Deep Wound is `body-conditions.ts`'s cue.
 */
const ACCUMULATED: ImpactArt = {
  life: strikeLife,
  paintGround: none,
  paintAir(painter, frame) {
    if (frame.age >= strikeLife(frame)) {
      return;
    }
    const t = beatOf(frame);
    const fade = frame.reducedMotion ? 1 : 1 - t;
    for (const hit of frame.hits) {
      const body = bodyOf(frame, hit);
      const head = headOf(body);
      const seed = seedOf(frame, hit);
      const formed = frame.reducedMotion ? 1 : clamp01(t / 0.3);
      const paneAlpha = frame.reducedMotion ? 1 : 1 - clamp01((t - 0.3) / 0.2);
      // Cracked from the moment it is whole: it never holds.
      glassPane(painter, head, STRIKE_PANE, formed >= 1 ? 1.4 : formed, paneAlpha, seed, false);
      NOTCHED(painter, head, (STRIKE_PANE / 5.2) * (0.3 + 0.7 * formed), paneAlpha);
      const k = frame.reducedMotion ? 0.6 : easeOut(clamp01((t - 0.3) / 0.5));
      if (k > 0) {
        if (k < 0.3) {
          shatterFlash(painter, head, PANE_TALL, 1 - k / 0.3);
        }
        for (const [x, y] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ] as const) {
          const corner = { x: head.x + x * STRIKE_PANE * 0.5, y: head.y + y * STRIKE_PANE * 0.5 };
          const at = along(corner, head, 0.15 + 0.7 * k);
          shard(painter, at, Math.atan2(head.y - corner.y, head.x - corner.x), 2.4, fade);
        }
      }
      if (hit.damage >= 1) {
        spark(painter, head, 3, fade);
      }
    }
  },
  bounds: statusBounds,
};

// --- The ten ---------------------------------------------------------------------

/** An image's signature: the hand's glyph ring, its strike and its look worn. */
function illusion(id: ImageId): SkillSignature {
  return { cast: HAND_CAST, impact: strike(IMAGES[id]), onBody: worn(id) };
}

/** Conjure Phantasm (#5421): frosted, the lone figure, five motes; ends in dust. */
export const CONJURE_PHANTASM = illusion("conjure-phantasm");
/** Conjure Nightmare (#5421): frosted, the crowned figure, eight motes, the densest feed. */
export const CONJURE_NIGHTMARE = illusion("conjure-nightmare");
/** Phantom Pain (#5421): frosted, the gapped figure, three motes; steps in at its end, wounding. */
export const PHANTOM_PAIN = illusion("phantom-pain");
/** Shrinking Armor (#5421): frosted, the framed figure, the ghost at 0.8; steps in, cracking armour. */
export const SHRINKING_ARMOR = illusion("shrinking-armor");
/** Crippling Anguish (#5421, elite): gold-edged, five motes, the slowed arc while it moves. */
export const CRIPPLING_ANGUISH = illusion("crippling-anguish");
/** Migraine (#5421, elite): gold-edged, seven motes, the drag bar while it casts. */
export const MIGRAINE = illusion("migraine");
/** Images of Remorse (#5421): two figures, three motes; the spark when it lands on a swing. */
export const IMAGES_OF_REMORSE = illusion("images-of-remorse");
/** Illusion of Pain (#5421): nine motes, a pulse each second; steps in at its end with the heal. */
export const ILLUSION_OF_PAIN = illusion("illusion-of-pain");
/** Recurring Insecurity (#5421, elite): the board's one whole pane; shatters and re-forms on a reapply. */
export const RECURRING_INSECURITY = illusion("recurring-insecurity");

/** Accumulated Pain (#5421): a spell, the strike pane with the notch shattering round the head. */
export const ACCUMULATED_PAIN: SkillSignature = { cast: HAND_CAST, impact: ACCUMULATED };

export const ARCANE_ILLUSION_SIGNATURES: SignatureTable = {
  // Illusion Magic: the images that feed (#5421).
  "mesmer.conjure-phantasm": CONJURE_PHANTASM,
  "mesmer.conjure-nightmare": CONJURE_NIGHTMARE,
  "mesmer.phantom-pain": PHANTOM_PAIN,
  "mesmer.shrinking-armor": SHRINKING_ARMOR,
  "mesmer.crippling-anguish": CRIPPLING_ANGUISH,
  "mesmer.migraine": MIGRAINE,
  "mesmer.images-of-remorse": IMAGES_OF_REMORSE,
  "mesmer.accumulated-pain": ACCUMULATED_PAIN,
  "mesmer.illusion-of-pain": ILLUSION_OF_PAIN,
  "mesmer.recurring-insecurity": RECURRING_INSECURITY,
};
