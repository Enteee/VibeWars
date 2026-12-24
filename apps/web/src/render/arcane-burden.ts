/**
 * Illusion Magic, the burden and the mask (#5426, ADR-0070): Mesmer slice 4,
 * board C of #5273, on board A's phantasm (`arcane-illusion.ts`), board B's
 * drag bar and payback (`arcane-misstep.ts`) and the hex board's panes
 * (`arcane-statuses.ts`), drawn from docs/art/5273-arcane-burden-study.md.
 *
 * Two more stands, one ghost per stand. Trailing: at (-1.35 r, 0.15 r) from
 * the body's centre, under it, with a glass chain of three links from its
 * feet to the body's; the four burdens share it, the first worn draws it,
 * and their frosted panes fan at the slot. Over: a thinned, faceless ghost
 * 1.15 r round the body's centre, over it, with a 4.6 u silvered face pane
 * at its head for each mask worn, fanned up and left; Distortion splits it
 * in two a sixth of a radius each way and wears no face.
 *
 * The energy comes home as board B's converging motes at the caster's hand
 * (an Ethereal or Kitah's Burden ending fires its impact with `energy` and
 * no hits), and rises off the trailing ghost's head at the `OnBodyEnd`. A
 * Visage's beat is its impact on the foes that lost energy: the face flares
 * at the bearer and three motes rise off each. Distortion's block is the
 * bearer's `guardBeat`; an unpaid one is its `OnBodyEnd` in the same tick.
 *
 * Everything worn stays inside r+6 over the body but the trailing ghost and
 * its chain. Under reduced motion each beat holds one still.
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
} from "./arcane-illusion.js";
import { castOf, paintBand } from "./arcane-interrupts.js";
import { payback, paybackBounds } from "./arcane-misstep.js";
import {
  END_SECONDS,
  HAND_CAST,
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
} from "./arcane-statuses.js";
import {
  ARCANE_GLASS,
  ARCANE_PANE,
  ARCANE_PINK,
  ARCANE_PLUM,
  along,
  arcaneMotes,
  glassPane,
  mindThread,
  mote,
  seal,
  shard,
  shardDust,
  spark,
  sparkle,
} from "./arcane-vocab.js";
import { ELITE_GOLD } from "./elite-moments.js";
import { GUARD_BEAT_SECONDS } from "./guard-beats.js";
import type { Box } from "./graphics-cull.js";
import { noise } from "./meteor-shower.js";
import { bodyBounds, clamp01, easeOut, holds, none } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/** Where the trailing ghost stands, body radii from the body's centre: behind and a little down. */
export const TRAIL_SIDE = -1.35;
export const TRAIL_DOWN = 0.15;
/** The glass links on the chain from the body's feet to the trailing ghost's. */
export const CHAIN_LINKS = 3;
/** The over-ghost's radius round the body's centre, body radii. */
export const OVER_SIZE = 1.15;
/** The face pane at the over-ghost's head, u across, and its glyph's scale. */
export const FACE_PANE = 4.6;
const FACE_GLYPH = 0.7;
/** A second face fans up and left of the first, u: as the hex board fans a second pane. */
const FAN_LEFT = 2.4;
const FAN_UP = 2.6;
/** How far Illusion of Haste's face leads the body, radii, the way it faces. */
const HASTE_LEAD = 0.2;
/** Distortion's split: each half this many radii off the centre, twice at a block. */
export const SPLIT = 1 / 6;
/** Signet of Illusions' seal at the chest, u across, and its pips' spacing, u. */
export const SEAL_SIZE = 11.2;
export const PIP_GAP = 3.2;
/** How long the ghost takes to step out of the body, s. */
const STEP_OUT_SECONDS = 0.4;
/** How long a worn look's reduced-motion still holds, s: the forming pane's. */
const STILL_SECONDS = 0.3;
/** How long a face or seal takes to form, s, and an elite's gold edge to fade. */
const FORM_SECONDS = 0.4;
const ELITE_SECONDS = 1;
/** An end this long before its `endsAt` was a strip, not the hex running out, s. */
const ENDED_EARLY = 0.5;
/** Motes: an Ethereal or Kitah's Burden's pay, a Visage's drain per foe, Weakness' price, a block's. */
const BURDEN_MOTES = 4;
const VISAGE_MOTES = 3;
const WEAKNESS_MOTES = 6;
const BLOCK_MOTES = 2;
/** Illusionary Weaponry's arc round the caster's hand, px, and the share of the beat it sweeps in. */
const BLOW_RADIUS = 9;
const BLOW_SHARE = 0.3;
/** The Visage's flare round the bearer's hand, px at its widest. */
const FLARE_REACH = 7;

// --- The glyphs ---------------------------------------------------------------

/** The mask every Visage glyph varies, `dx`, `dy` u off the centre: an oval face with two eyes. */
function mask(
  painter: SignaturePainter,
  at: Point,
  scale: number,
  alpha: number,
  dx = 0,
  dy = 0,
): void {
  const points = Array.from({ length: 10 }, (_, index): readonly [number, number] => {
    const angle = (index / 10) * Math.PI * 2;
    return [dx + Math.cos(angle) * 1.3, dy + Math.sin(angle) * 1.6];
  });
  stroke(painter, at, scale, points, alpha, true);
  dot(painter, glyphPoint(at, scale, dx - 0.55, dy - 0.3), 0.3, alpha);
  dot(painter, glyphPoint(at, scale, dx + 0.55, dy - 0.3), 0.3, alpha);
}

/** The figure bent under a load: a head low and forward, a back bowed. */
function bent(painter: SignaturePainter, at: Point, scale: number, alpha: number): void {
  dot(painter, glyphPoint(at, scale, 1, -0.2), 0.55, alpha);
  stroke(
    painter,
    at,
    scale,
    [
      [-1.3, 1.8],
      [-0.9, 0.2],
      [0, -0.6],
      [0.7, 0.4],
      [0.9, 1.8],
    ],
    alpha,
  );
}

/** Imagined Burden: the figure bent under a sack. */
const BURDENED: GlyphInk = (painter, at, scale, alpha) => {
  bent(painter, at, scale, alpha);
  stroke(
    painter,
    at,
    scale,
    [
      [-1.5, -0.4],
      [-1.3, -1.8],
      [0.2, -1.8],
      [0.4, -0.7],
    ],
    alpha,
    true,
  );
};

/** Ethereal Burden: the figure bent, three beads rising off it. */
const BEADED: GlyphInk = (painter, at, scale, alpha) => {
  bent(painter, at, scale, alpha);
  dot(painter, glyphPoint(at, scale, -1.1, -1.1), 0.35, alpha);
  dot(painter, glyphPoint(at, scale, -0.3, -1.8), 0.35, alpha);
  dot(painter, glyphPoint(at, scale, 0.5, -2.3), 0.35, alpha);
};

/** Kitah's Burden: the figure leaning on, dragging a weight on a cord. */
const CORDED: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha, 0.6, -0.2);
  stroke(
    painter,
    at,
    scale,
    [
      [-0.5, 1],
      [-1.5, 1.7],
    ],
    alpha,
  );
  dot(painter, glyphPoint(at, scale, -1.8, 1.8), 0.6, alpha);
};

/** Shared Burden: two small figures under one yoke. */
const YOKED: GlyphInk = (painter, at, scale, alpha) => {
  for (const side of [-1, 1]) {
    dot(painter, glyphPoint(at, scale, side, -0.3), 0.45, alpha);
    stroke(
      painter,
      at,
      scale,
      [
        [side - 0.8, 1.7],
        [side - 0.6, 0.6],
        [side + 0.6, 0.6],
        [side + 0.8, 1.7],
      ],
      alpha,
    );
  }
  stroke(
    painter,
    at,
    scale,
    [
      [-1.9, -1.1],
      [1.9, -1.1],
    ],
    alpha,
  );
};

/** Soothing Images: the figure under a slow wave. */
const WAVED: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha, 0, 0.4);
  stroke(
    painter,
    at,
    scale,
    [
      [-1.8, -1.6],
      [-0.9, -2.1],
      [0, -1.6],
      [0.9, -2.1],
      [1.8, -1.6],
    ],
    alpha,
  );
};

/** Sympathetic Visage: the mask with a tear. */
const TEARFUL: GlyphInk = (painter, at, scale, alpha) => {
  mask(painter, at, scale, alpha);
  stroke(
    painter,
    at,
    scale,
    [
      [0.55, 0.1],
      [0.6, 0.8],
    ],
    alpha,
  );
};

/** Ancestor's Visage: the mask under three strokes. */
const STROKED: GlyphInk = (painter, at, scale, alpha) => {
  mask(painter, at, scale, alpha, 0, 0.4);
  for (const x of [-0.8, 0, 0.8]) {
    stroke(
      painter,
      at,
      scale,
      [
        [x - 0.2, -2.2],
        [x + 0.2, -1.5],
      ],
      alpha,
    );
  }
};

/** Illusion of Haste: the figure leaning forward, speed lines behind. */
const HASTY: GlyphInk = (painter, at, scale, alpha) => {
  dot(painter, glyphPoint(at, scale, 0.9, -1.2), 0.55, alpha);
  stroke(
    painter,
    at,
    scale,
    [
      [-0.5, 1.7],
      [0.2, 0],
      [0.8, -0.5],
    ],
    alpha,
  );
  for (const y of [-0.5, 0.5]) {
    stroke(
      painter,
      at,
      scale,
      [
        [-1.9, y],
        [-0.8, y],
      ],
      alpha,
    );
  }
};

/** Illusion of Weakness: the figure hollow at the chest. */
const HOLLOW: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha);
  stroke(
    painter,
    at,
    scale,
    [
      [0, 0.3],
      [0.45, 0.85],
      [0, 1.4],
      [-0.45, 0.85],
    ],
    alpha,
    true,
  );
};

/** Illusionary Weaponry: an arm raised, the arm's ghost beside it. */
const ARMED: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha, -0.4, 0.2);
  stroke(
    painter,
    at,
    scale,
    [
      [0.6, 0.3],
      [1.3, -1.7],
    ],
    alpha,
  );
  stroke(
    painter,
    at,
    scale,
    [
      [0.7, 0.4],
      [1.9, -1.1],
    ],
    alpha * 0.45,
  );
};

/** Distortion: a ripple through the figure. */
const RIPPLED: GlyphInk = (painter, at, scale, alpha) => {
  figure(painter, at, scale, alpha);
  stroke(
    painter,
    at,
    scale,
    [
      [-0.2, -2],
      [0.3, -1],
      [-0.3, 0],
      [0.3, 1],
      [-0.2, 2],
    ],
    alpha,
  );
};

// --- The stands -----------------------------------------------------------------

/** Where the trailing ghost stands: behind and a little down, under the body. */
export function trailOf(body: Body): Point {
  const centre = centreOf(body);
  return {
    x: centre.x + TRAIL_SIDE * body.radius,
    y: centre.y + TRAIL_DOWN * body.radius,
  };
}

/** The trailing ghost's feet: the body's, moved as the ghost is. */
function trailFeetOf(body: Body): Point {
  const feet = feetOf(body);
  return { x: feet.x + TRAIL_SIDE * body.radius, y: feet.y + TRAIL_DOWN * body.radius };
}

/** The trailing ghost's head, where its energy rises from. */
function trailHeadOf(body: Body): Point {
  const at = trailOf(body);
  return { x: at.x, y: at.y - body.radius * 0.42 };
}

/**
 * The chain from the body's feet to the trailing ghost's: a plum cord laid
 * `laid` 0..1 of the way out, and three glass links on it. `fly` 0..1 throws
 * the links up off the cord as it goes.
 */
function chain(
  painter: SignaturePainter,
  body: Body,
  laid: number,
  alpha: number,
  fly = 0,
  seed = 0,
): void {
  if (laid <= 0 || alpha <= 0) {
    return;
  }
  const from = feetOf(body);
  const to = trailFeetOf(body);
  const end = along(from, to, laid);
  painter.lineStyle(1.4, ARCANE_PLUM, 0.8 * alpha * (1 - fly));
  painter.lineBetween(from.x, from.y, end.x, end.y);
  for (let link = 0; link < CHAIN_LINKS; link += 1) {
    const t = (link + 1) / (CHAIN_LINKS + 1);
    if (t > laid) {
      continue;
    }
    const on = along(from, to, t);
    const at = {
      x: on.x + (noise(seed, 1500 + link) - 0.5) * 6 * fly,
      y: on.y - 5 * fly,
    };
    painter.lineStyle(1.6, ARCANE_PLUM, 0.85 * alpha);
    painter.strokeCircle(at.x, at.y, 1.5);
    painter.lineStyle(0.7, ARCANE_GLASS, 0.95 * alpha);
    painter.strokeCircle(at.x, at.y, 1.5);
  }
}

/**
 * The over-ghost: a thinned plum disc 1.15 r round the body's centre, so the
 * ring shows through, faceless. `split` radii pulls it into two halves, one
 * each way: Distortion's.
 */
function overGhost(painter: SignaturePainter, body: Body, alpha: number, split = 0): void {
  if (alpha <= 0) {
    return;
  }
  const centre = centreOf(body);
  const radius = OVER_SIZE * body.radius;
  for (const side of [-1, 1]) {
    const x = centre.x + side * split * body.radius;
    const half = Array.from({ length: 9 }, (_, index) => {
      const angle = Math.PI / 2 - (side * Math.PI * index) / 8;
      return { x: x + Math.cos(angle) * radius, y: centre.y + Math.sin(angle) * radius };
    });
    painter.fillStyle(ARCANE_PLUM, 0.14 * alpha);
    painter.fillPoints(half, true);
    painter.lineStyle(1.6, ARCANE_PLUM, 0.5 * alpha);
    painter.strokePoints(half, false);
    painter.lineStyle(0.8, ARCANE_PANE, 0.75 * alpha);
    painter.strokePoints(half, false);
  }
}

/** Where the `index`th face hangs at the over-ghost's head: each further one up and left. */
export function faceOf(body: Body, index = 0, lead: Point = { x: 0, y: 0 }): Point {
  const centre = centreOf(body);
  return {
    x: centre.x + lead.x - FAN_LEFT * index,
    y: centre.y - 0.42 * OVER_SIZE * body.radius + lead.y - FAN_UP * index,
  };
}

/** A face pane: the glass square, its silver bar, its glyph, and the elite's gold edge. */
function facePane(
  painter: SignaturePainter,
  at: Point,
  glyph: GlyphInk,
  formed: number,
  alpha: number,
  gold: number,
  seed: number,
): void {
  if (formed <= 0 || alpha <= 0) {
    return;
  }
  const scale = 0.3 + 0.7 * Math.min(formed, 1);
  glassPane(painter, at, FACE_PANE, formed, alpha, seed);
  const across = FACE_PANE * 0.5 * scale;
  const low = at.y + FACE_PANE * 0.5 * scale;
  painter.lineStyle(0.8, ARCANE_GLASS, 0.9 * alpha);
  painter.lineBetween(at.x - across * 0.7, low - 0.6, at.x + across * 0.7, low - 0.6);
  glyph(painter, at, FACE_GLYPH * scale, alpha);
  if (gold > 0) {
    const out = across + 0.8;
    painter.lineStyle(0.8, ELITE_GOLD, 0.9 * gold * alpha);
    painter.strokePoints(
      [
        { x: at.x - out, y: at.y - out },
        { x: at.x + out, y: at.y - out },
        { x: at.x + out, y: at.y + out },
        { x: at.x - out, y: at.y + out },
      ],
      true,
    );
  }
}

/** `count` motes rising off `from` to under r+6 over the body, `k` 0..1 of the way. */
function risingOff(
  painter: SignaturePainter,
  body: Body,
  from: Point,
  count: number,
  k: number,
  alpha: number,
  seed: number,
): void {
  const high = topOf(body) - 4;
  for (let index = 0; index < count; index += 1) {
    const x = from.x + (index - (count - 1) / 2) * 2.4;
    const y = from.y + (high - from.y) * k * (0.6 + 0.4 * noise(seed, 1520 + index));
    mote(painter, { x, y: Math.max(y, high) }, alpha);
  }
}

// --- Who draws what -----------------------------------------------------------

/** The four burdens, by status id: they stand trailing. */
const BURDEN_IDS = ["imagined-burden", "ethereal-burden", "kitahs-burden", "shared-burden"];
/** The masks, by status id: they wear a face over. */
const FACE_IDS = [
  "soothing-images",
  "sympathetic-visage",
  "ancestors-visage",
  "illusion-of-haste",
  "illusion-of-weakness",
  "illusionary-weaponry",
];
/** The frosted panes this board hangs at the slot: they fan among themselves. */
const SLOT_IDS = [...BURDEN_IDS, "soothing-images"];

/** The first of `ids` that `worn` hangs: the one that draws its stand's ghost. */
function ownerOf(worn: readonly string[], ids: readonly string[]): string | undefined {
  return worn.find((id) => ids.includes(id));
}

/** Which ghost over the body `worn` has: Distortion's split one, or the first mask's. */
export function overOwnerOf(worn: readonly string[]): string | undefined {
  return worn.includes("distortion") ? "distortion" : ownerOf(worn, FACE_IDS);
}

/** Which of `worn` draws the trailing ghost and its chain. */
export function trailOwnerOf(worn: readonly string[]): string | undefined {
  return ownerOf(worn, BURDEN_IDS);
}

/** `id`'s place among the `ids` that `worn` hangs: 0 for the first, -1 for none. */
function placeOf(worn: readonly string[], ids: readonly string[], id: string): number {
  return worn.filter((each) => ids.includes(each)).indexOf(id);
}

/** The frame moved to where `id`'s pane fans at the slot: the second frosted pane up and left. */
function fanned(frame: OnBodyFrame, id: string): OnBodyFrame {
  const place = Math.max(0, placeOf(frame.worn, SLOT_IDS, id));
  return place === 0
    ? frame
    : { ...frame, at: { x: frame.at.x - FAN_LEFT * place, y: frame.at.y - FAN_UP * place } };
}

/** Seconds since the status landed, read even under reduced motion: where the cast's still holds. */
function sinceOf(frame: OnBodyFrame): number {
  return frame.startedAt === null ? Number.POSITIVE_INFINITY : frame.clock - frame.startedAt;
}

/** How far out of the body a ghost stands: half way for the still, else stepping out as it lands. */
function ghostOut(frame: OnBodyFrame): number {
  if (frame.reducedMotion) {
    return sinceOf(frame) < STILL_SECONDS ? 0.5 : 1;
  }
  return easeOut(clamp01(sinceOf(frame) / STEP_OUT_SECONDS));
}

/** How formed a face or seal is: a sliver to whole in 400 ms, half for the reduced-motion still. */
function formedOf(frame: OnBodyFrame): number {
  if (frame.reducedMotion) {
    return sinceOf(frame) < STILL_SECONDS ? 0.5 : 1;
  }
  return 0.1 + 0.9 * easeOut(clamp01(sinceOf(frame) / FORM_SECONDS));
}

/** An elite's gold edge: its first second, never under reduced motion. */
function goldOf(frame: OnBodyFrame, elite: boolean): number {
  return elite && !frame.reducedMotion ? 1 - clamp01(sinceOf(frame) / ELITE_SECONDS) : 0;
}

/** Whether it left well before its end: a strip or a trigger, not the time running out. */
function endedEarly(frame: OnBodyFrame): boolean {
  return frame.endsAt !== null && frame.endsAt - frame.clock > ENDED_EARLY;
}

// --- The burdens -----------------------------------------------------------------

/** One burden: its glyph, and what it adds to the trailing ghost and the pane. */
interface Burden {
  readonly glyph: GlyphInk;
  readonly elite?: true;
  /** Shared Burden: the drag bar's pace over a slowed spell. */
  readonly drag?: number;
  /** Ethereal and Kitah's: energy home at any end. */
  readonly pays?: true;
}

const BURDENS = {
  "imagined-burden": { glyph: BURDENED },
  "ethereal-burden": { glyph: BEADED, pays: true },
  "kitahs-burden": { glyph: CORDED, pays: true },
  "shared-burden": { glyph: YOKED, elite: true, drag: 1.33 },
} as const satisfies Record<string, Burden>;
type BurdenId = keyof typeof BURDENS;

/** The hex board's frosted pane for a burden or Soothing Images: silvered, gold-edged if elite. */
function hexOf(glyph: GlyphInk, elite: boolean): Hex {
  return elite
    ? { kind: "frosted", glyph, gold: "elite", silvered: true }
    : { kind: "frosted", glyph, silvered: true };
}

/** A frosted pane at its fanned slot, half formed for the reduced-motion still. */
function slotPane(painter: SignaturePainter, hex: Hex, frame: OnBodyFrame, id: string): void {
  const at = fanned(frame, id);
  const look = wornLook(hex, at);
  const still = frame.reducedMotion && sinceOf(frame) < STILL_SECONDS;
  arcanePane(
    painter,
    slotOf(at, "frosted"),
    "frosted",
    hex.glyph,
    still ? { ...look, formed: 0.5 } : look,
  );
}

/**
 * A pane leaving: dust when it ran out; the hex board's shatter into the
 * head when it left early.
 */
function paneEnd(
  painter: SignaturePainter,
  hex: Hex,
  frame: OnBodyFrame,
  id: string,
  t: number,
): void {
  const at = fanned(frame, id);
  if (!endedEarly(frame)) {
    dissolve(painter, hex, at, t);
    return;
  }
  const slot = slotOf(at, "frosted");
  const look = { ...wornLook(hex, at), formed: 1, gold: 0, cracked: 4 };
  const k = frame.reducedMotion ? 0.6 : easeOut(clamp01(t / 0.6));
  const fade = frame.reducedMotion ? 1 - t : 1 - clamp01((t - 0.6) / 0.4);
  if (frame.reducedMotion || t < 0.2) {
    arcanePane(painter, slot, "frosted", hex.glyph, {
      ...look,
      alpha: frame.reducedMotion ? 1 - t : 1 - t / 0.2,
    });
  }
  inwardShatter(painter, slot, headOf(frame), k, fade, frame.seed);
  shardDust(
    painter,
    feetOf(frame),
    0.6 * frame.radius,
    clamp01((t - 0.3) * 3) * (1 - t),
    frame.seed,
  );
}

/** A burden worn: the trailing ghost and chain under the body, the pane, arc and drag bar over it. */
function burdenWorn(id: BurdenId): OnBodyArt {
  const burden: Burden = BURDENS[id];
  const hex = hexOf(burden.glyph, burden.elite === true);
  return {
    paintUnder(painter, frame) {
      if (holds(frame) && trailOwnerOf(frame.worn) === id) {
        const out = ghostOut(frame);
        chain(painter, frame, out, 1);
        phantasm(painter, frame, 1, out, 0.9, trailOf(frame));
      }
    },
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      slotPane(painter, hex, frame, id);
      if (frame.moving !== undefined) {
        slowedArc(painter, frame);
      }
      if (
        burden.drag !== undefined &&
        frame.castProgress !== null &&
        slowsCast("spells", frame.castType)
      ) {
        dragBar(painter, frame, frame.castProgress, burden.drag);
      }
    },
    // The trailing ghost reaches 2.35 r left of the body's centre: past r+6 by design.
    bounds: bodyBounds(2.5, 8),
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        paneEnd(painter, hex, frame, id, t);
        const fade = frame.reducedMotion ? 0.5 : 1 - t;
        if (trailOwnerOf(frame.worn) === id) {
          // The links fly off the cord, the ghost thins.
          chain(painter, frame, 1, fade, frame.reducedMotion ? 0.5 : easeOut(t), frame.seed);
          phantasm(painter, frame, 1, 1, fade * 0.8, trailOf(frame));
        }
        if (burden.pays === true) {
          const k = frame.reducedMotion ? 0.5 : easeOut(t);
          risingOff(painter, frame, trailHeadOf(frame), BURDEN_MOTES, k, fade, frame.seed);
        }
      },
    },
  };
}

/**
 * A burden's strike. A `marked` hit is the cast: the pane forms, the thread
 * to the first only, Shared Burden's area copies forming without one. The
 * end of an Ethereal or Kitah's Burden is the impact again with `energy`
 * and no hits: four motes converging on the caster's hand.
 */
function burdenStrike(id: BurdenId): ImpactArt {
  const burden: Burden = BURDENS[id];
  const art: ImpactArt = {
    life: strikeLife,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.age >= strikeLife(frame)) {
        return;
      }
      let threaded = false;
      for (const hit of frame.hits) {
        if (hit.marked) {
          forms(painter, frame, hit, "frosted", !threaded);
          threaded = true;
        }
      }
      if (burden.pays === true && frame.energy && frame.caster !== undefined) {
        const t = beatOf(frame);
        const still = frame.reducedMotion;
        payback(
          painter,
          frame.caster,
          still ? 0.5 : easeOut(t),
          still ? 1 : 1 - t,
          frame.seed,
          BURDEN_MOTES,
        );
      }
    },
    bounds: statusBounds,
  };
  return burden.pays === true ? { ...art, energyOnly: true, casterBounds: paybackBounds } : art;
}

function burden(id: BurdenId): SkillSignature {
  return { cast: HAND_CAST, impact: burdenStrike(id), onBody: burdenWorn(id) };
}

// --- The masks -------------------------------------------------------------------

/** One mask: its face's glyph, and what it adds. */
interface Mask {
  readonly glyph: GlyphInk;
  readonly elite?: true;
  /** Soothing Images, the one hex: its frosted pane at the slot too. */
  readonly hex?: true;
  /** Illusion of Haste: the face leads the body. */
  readonly leads?: true;
  /** How it ends: the mask thinning to dust, sliding down to it (Haste), or shattering (Weakness). */
  readonly end: "thin" | "slide" | "shatter";
  /** A Visage: its beat is the foes it drained. */
  readonly visage?: true;
}

const MASKS = {
  "soothing-images": { glyph: WAVED, hex: true, end: "thin" },
  "sympathetic-visage": { glyph: TEARFUL, end: "thin", visage: true },
  "ancestors-visage": { glyph: STROKED, end: "thin", visage: true },
  "illusion-of-haste": { glyph: HASTY, leads: true, end: "slide" },
  "illusion-of-weakness": { glyph: HOLLOW, end: "shatter" },
  "illusionary-weaponry": { glyph: ARMED, elite: true, end: "thin" },
} as const satisfies Record<string, Mask>;
type MaskId = keyof typeof MASKS;

/** Where `id`'s face hangs on this frame's body: fanned by its place, led by Haste. */
function maskFaceOf(mask: Mask, id: string, frame: OnBodyFrame): Point {
  const lead =
    mask.leads === true
      ? {
          x: frame.facing.x * HASTE_LEAD * frame.radius,
          y: frame.facing.y * HASTE_LEAD * frame.radius,
        }
      : undefined;
  return faceOf(frame, Math.max(0, placeOf(frame.worn, FACE_IDS, id)), lead);
}

/** A mask worn: the over-ghost if it owns it, its face, and Soothing Images' pane. */
function maskWorn(id: MaskId): OnBodyArt {
  const look: Mask = MASKS[id];
  const hex = hexOf(look.glyph, false);
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      if (look.hex === true) {
        slotPane(painter, hex, frame, id);
      }
      if (overOwnerOf(frame.worn) === id) {
        overGhost(painter, frame, 0.9 * ghostOut(frame));
      }
      facePane(
        painter,
        maskFaceOf(look, id, frame),
        look.glyph,
        formedOf(frame),
        1,
        goldOf(frame, look.elite === true),
        frame.seed,
      );
    },
    // The over-ghost reaches 1.15 r round the centre, and a face fans up and left of it.
    bounds: bodyBounds(1.8, 8),
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        maskEnd(painter, look, hex, id, frame, t);
      },
    },
  };
}

/**
 * A mask's end. Thin: the face and the ghost thinning, dust at the feet.
 * Slide (Haste): the face sliding down the body to the dust. Shatter
 * (Weakness): board A's dispel round the face; its heal is the impact's.
 */
function maskEnd(
  painter: SignaturePainter,
  look: Mask,
  hex: Hex,
  id: string,
  frame: OnBodyFrame,
  t: number,
): void {
  const still = frame.reducedMotion;
  const fade = still ? 0.5 : 1 - t;
  const face = maskFaceOf(look, id, frame);
  if (look.hex === true) {
    paneEnd(painter, hex, frame, id, t);
  }
  if (overOwnerOf(frame.worn) === id) {
    overGhost(painter, frame, 0.8 * fade);
  }
  const dust = still ? 0.8 * (1 - t) : clamp01((t - 0.3) * 3) * (1 - t);
  if (look.end === "slide") {
    const feet = feetOf(frame);
    const down = still ? 0.5 : easeOut(t);
    facePane(
      painter,
      along(face, { x: face.x, y: feet.y - 3 }, down),
      look.glyph,
      1,
      fade,
      0,
      frame.seed,
    );
    shardDust(
      painter,
      feet,
      0.6 * frame.radius,
      still ? 0.8 * (1 - t) : clamp01(t * 2) * (1 - t),
      frame.seed,
    );
    return;
  }
  if (look.end === "shatter") {
    const k = still ? 0.6 : easeOut(clamp01(t / 0.6));
    if (still || t < 0.2) {
      facePane(painter, face, look.glyph, 1.4, still ? 1 - t : 1 - t / 0.2, 0, frame.seed);
    }
    dispel(painter, frame, 0.35, k, still ? 1 - t : 1 - t, frame.seed, face);
    shardDust(painter, feetOf(frame), 0.6 * frame.radius, dust, frame.seed);
    return;
  }
  facePane(painter, face, look.glyph, 1, fade, 0, frame.seed);
  shardDust(painter, feetOf(frame), 0.6 * frame.radius, dust, frame.seed);
}

/** The face forming where a mask landed: a glint at the face, the thread from the hand to another's. */
function maskForms(painter: SignaturePainter, frame: ImpactFrame, body: Body, self: boolean): void {
  const still = frame.reducedMotion;
  const face = faceOf(body);
  if (!self && frame.caster !== undefined) {
    mindThread(
      painter,
      frame.caster,
      headOf(body),
      still ? 1 : clamp01(frame.age / 0.08),
      still ? 1 : 1 - clamp01((frame.age - 0.15) / 0.1),
      0.7,
    );
  }
  sparkle(painter, face, 2.6, still ? 1 : 1 - beatOf(frame));
}

/** Illusion of Weakness' six Health motes, from the chest into the face, or back with `back`. */
function weaknessMotes(
  painter: SignaturePainter,
  body: Body,
  k: number,
  alpha: number,
  seed: number,
  back: boolean,
): void {
  const chest = { x: body.at.x, y: body.at.y - body.tall * 0.5 };
  const face = faceOf(body);
  const [from, to] = back ? [face, chest] : [chest, face];
  for (let index = 0; index < WEAKNESS_MOTES; index += 1) {
    const lag = (index / WEAKNESS_MOTES) * 0.4;
    const side = (noise(seed, 1540 + index) - 0.5) * 5;
    const at = along(from, to, clamp01((k - lag) / 0.6));
    mote(painter, { x: at.x + side, y: at.y }, alpha);
  }
}

/** Illusionary Weaponry's ghost blow at the hand: glass and lilac steel, the arm's ghost a half-beat behind. */
function ghostBlow(
  painter: SignaturePainter,
  hand: Point,
  toward: Point,
  t: number,
  alpha: number,
) {
  const to = Math.atan2(toward.y - hand.y, toward.x - hand.x);
  const from = to - Math.PI * 0.9;
  const arc = (k: number): Point[] =>
    Array.from({ length: 9 }, (_, index) => {
      const angle = from + ((to - from) * k * index) / 8;
      return {
        x: hand.x + Math.cos(angle) * BLOW_RADIUS,
        y: hand.y + Math.sin(angle) * BLOW_RADIUS,
      };
    });
  const blow = clamp01(t / BLOW_SHARE);
  const ghost = clamp01((t - BLOW_SHARE / 2) / BLOW_SHARE);
  if (ghost > 0) {
    painter.lineStyle(1.6, ARCANE_PANE, 0.45 * alpha);
    painter.strokePoints(arc(ghost), false);
  }
  if (blow > 0) {
    painter.lineStyle(2.4, ARCANE_PANE, 0.55 * alpha);
    painter.strokePoints(arc(blow), false);
    painter.lineStyle(1.1, ARCANE_GLASS, 0.95 * alpha);
    painter.strokePoints(arc(blow), false);
  }
}

/** The Visage's flare at the bearer: a pink ring opening round the face it wears, and a glint. */
function flare(painter: SignaturePainter, at: Point, k: number, alpha: number): void {
  const radius = 2 + (FLARE_REACH - 2) * k;
  painter.lineStyle(1.8, ARCANE_PLUM, 0.4 * alpha);
  painter.strokeCircle(at.x, at.y, radius);
  painter.lineStyle(0.9, ARCANE_PINK, 0.95 * alpha);
  painter.strokeCircle(at.x, at.y, radius);
  sparkle(painter, at, 3, alpha);
}

/** What a strike draws round the caster's hand: the blow's arc, the flare. */
function handBounds(hand: Point): Box {
  const reach = Math.max(BLOW_RADIUS, FLARE_REACH) + 4;
  return {
    left: hand.x - reach,
    top: hand.y - reach,
    right: hand.x + reach,
    bottom: hand.y + reach,
  };
}

/**
 * A mask's strike. A `marked` hit is the cast: the face forms, the thread
 * from the hand to an ally's head. A Visage's beat is an unmarked hit with
 * energy lost: the face flares at the bearer and three motes rise off each
 * foe per Visage. Weakness pays six Health motes into the face on its cast
 * and takes them back on its healed end. Weaponry's blow is a hit with
 * damage: the ghost blow at the hand and the spark at the foe.
 */
function maskStrike(id: MaskId): ImpactArt {
  const look: Mask = MASKS[id];
  return {
    ...(look.visage === true ? { energyLossHits: true } : {}),
    life: strikeLife,
    paintGround: none,
    paintAir(painter, frame) {
      if (frame.age >= strikeLife(frame)) {
        return;
      }
      const t = beatOf(frame);
      const still = frame.reducedMotion;
      const fade = still ? 1 : 1 - t;
      let flared = false;
      for (const hit of frame.hits) {
        const body = bodyOf(frame, hit);
        if (hit.marked) {
          if (look.hex === true) {
            forms(painter, frame, hit, "frosted");
          } else {
            maskForms(painter, frame, body, look.visage !== true);
          }
          if (id === "illusion-of-weakness" && frame.casterPaid > 0) {
            weaknessMotes(painter, body, still ? 0.5 : t, fade, seedOf(frame, hit), false);
          }
        } else if (hit.dead) {
          continue;
        } else if (look.visage === true && hit.energyLost >= 1) {
          if (!flared && frame.caster !== undefined) {
            flare(painter, frame.caster, still ? 1 : easeOut(t), fade);
            flared = true;
          }
          const k = still ? 0.5 : easeOut(t);
          arcaneMotes(
            painter,
            headOf(body),
            VISAGE_MOTES * hit.energyLost,
            k,
            fade,
            seedOf(frame, hit),
          );
        } else if (id === "illusion-of-weakness" && hit.healed >= 1) {
          weaknessMotes(painter, body, still ? 0.5 : t, fade, seedOf(frame, hit), true);
        } else if (id === "illusionary-weaponry" && hit.damage >= 1) {
          if (frame.caster !== undefined) {
            ghostBlow(
              painter,
              frame.caster,
              headOf(body),
              still ? 0.5 : t,
              still ? 1 : 1 - t * 0.6,
            );
          }
          spark(painter, headOf(body), 3 * (1 - 0.4 * t), fade);
        }
      }
    },
    bounds: statusBounds,
    casterBounds: handBounds,
  };
}

function maskSignature(id: MaskId): SkillSignature {
  return { cast: HAND_CAST, impact: maskStrike(id), onBody: maskWorn(id) };
}

// --- Distortion -------------------------------------------------------------------

/** Seconds since the bearer's latest block, while it stands; `undefined` otherwise. */
function blockOf(frame: OnBodyFrame): number | undefined {
  const beat = frame.guardBeat;
  if (beat?.kind !== "blocked") {
    return undefined;
  }
  const since = frame.clock - beat.at;
  return since >= 0 && since < GUARD_BEAT_SECONDS ? since : undefined;
}

/** The split's offset this frame, radii: a sixth, thrown to twice at a block and easing back. */
function splitOf(frame: OnBodyFrame): number {
  const block = blockOf(frame);
  if (block === undefined) {
    return SPLIT;
  }
  return frame.reducedMotion ? 2 * SPLIT : SPLIT * (2 - easeOut(block / GUARD_BEAT_SECONDS));
}

/** The hoop flaring at a block: a glass and pink line over the band. */
function hoopFlare(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  paintBand(painter, frame, 1, alpha, true);
  const head = headOf(frame);
  sparkle(painter, { x: head.x, y: topOf(frame) - 1.5 }, 3, alpha);
}

/**
 * Distortion worn: the stance hoop over the shoulders and the over-ghost
 * split in two. A block throws the halves apart, flares the hoop and sends
 * two motes off the head. Its end, after an unpaid block or the time
 * running out: the halves snap back and thin, the hoop goes, dust.
 */
const DISTORTION_WORN: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    if (!holds(frame)) {
      return;
    }
    const formed = frame.reducedMotion ? 1 : easeOut(clamp01(sinceOf(frame) / FORM_SECONDS));
    paintBand(painter, frame, formed, 1, false);
    if (overOwnerOf(frame.worn) === "distortion") {
      overGhost(painter, frame, 0.9 * ghostOut(frame), splitOf(frame) * formed);
    }
    const block = blockOf(frame);
    if (block !== undefined) {
      const k = frame.reducedMotion ? 0.5 : block / GUARD_BEAT_SECONDS;
      const alpha = frame.reducedMotion ? 1 : 1 - k;
      hoopFlare(painter, frame, alpha);
      risingOff(painter, frame, headOf(frame), BLOCK_MOTES, k, alpha, frame.seed);
    }
  },
  bounds: bodyBounds(1.8, 8),
  end: {
    seconds: END_SECONDS,
    paint(painter, frame, t) {
      const still = frame.reducedMotion;
      const fade = still ? 0.5 : 1 - t;
      paintBand(painter, frame, 1, fade, false);
      if (overOwnerOf(frame.worn) === "distortion") {
        const snap = still ? 0.5 : easeOut(clamp01(t / 0.4));
        overGhost(painter, frame, 0.8 * fade, splitOf(frame) * (1 - snap));
      }
      const dust = still ? 0.8 * (1 - t) : clamp01((t - 0.3) * 3) * (1 - t);
      shardDust(painter, feetOf(frame), 0.6 * frame.radius, dust, frame.seed);
    },
  },
};

/** Distortion's cast on its bearer: the ripple flashing where the face would be, and nothing else. */
const DISTORTION_CAST: ImpactArt = {
  life: strikeLife,
  paintGround: none,
  paintAir(painter, frame) {
    if (frame.age >= strikeLife(frame)) {
      return;
    }
    const alpha = frame.reducedMotion ? 1 : 1 - beatOf(frame);
    for (const hit of frame.hits) {
      if (hit.marked) {
        RIPPLED(painter, faceOf(bodyOf(frame, hit)), FACE_GLYPH * 1.6, alpha);
      }
    }
  },
  bounds: statusBounds,
};

// --- Signet of Illusions -----------------------------------------------------------

/** The seal at the chest, its three pips lit across its lower half. */
function signetAt(
  painter: SignaturePainter,
  body: Body,
  formed: number,
  alpha: number,
  gold: number,
) {
  const chest = { x: body.at.x, y: body.at.y - body.tall * 0.5 };
  const size = SEAL_SIZE * (0.3 + 0.7 * formed);
  seal(painter, chest, size, alpha);
  if (gold > 0) {
    const out = size / 2 + 0.8;
    painter.lineStyle(0.9, ELITE_GOLD, 0.9 * gold * alpha);
    painter.strokePoints(
      [
        { x: chest.x - out, y: chest.y - out },
        { x: chest.x + out, y: chest.y - out },
        { x: chest.x + out, y: chest.y + out },
        { x: chest.x - out, y: chest.y + out },
      ],
      true,
    );
  }
  const scale = size / SEAL_SIZE;
  mask(painter, chest, 0.45 * scale, alpha * formed);
  for (let pip = -1; pip <= 1; pip += 1) {
    const at = { x: chest.x + pip * PIP_GAP * scale, y: chest.y + size * 0.3 };
    painter.fillStyle(ARCANE_PLUM, 0.95 * alpha);
    painter.fillCircle(at.x, at.y, 1.1 * scale);
    painter.fillStyle(ARCANE_GLASS, 0.95 * alpha);
    painter.fillCircle(at.x, at.y, 0.55 * scale);
  }
}

/** Signet of Illusions worn: the seal forming at the chest and holding, three pips lit; dust at its end. */
const SIGNET_WORN: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    if (holds(frame)) {
      signetAt(painter, frame, formedOf(frame), 1, goldOf(frame, true));
    }
  },
  bounds: bodyBounds(1.2, 8),
  end: {
    seconds: END_SECONDS,
    paint(painter, frame, t) {
      const still = frame.reducedMotion;
      signetAt(painter, frame, 1, still ? 0.5 * (1 - t) : 1 - clamp01(t / 0.5), 0);
      const k = still ? 0.6 : easeOut(t);
      const chest = { x: frame.at.x, y: frame.at.y - frame.tall * 0.5 };
      for (let index = 0; index < 4; index += 1) {
        const angle = Math.PI * (0.25 + 0.5 * index);
        const at = along(chest, feetOf(frame), k * (0.5 + 0.5 * noise(frame.seed, 1560 + index)));
        shard(
          painter,
          { x: at.x + Math.cos(angle) * 3, y: at.y },
          angle,
          2,
          (still ? 1 : 1 - t) * 0.9,
        );
      }
      const dust = still ? 0.8 * (1 - t) : clamp01((t - 0.3) * 3) * (1 - t);
      shardDust(painter, feetOf(frame), 0.6 * frame.radius, dust, frame.seed);
    },
  },
};

// --- The twelve ------------------------------------------------------------------

/** Imagined Burden (#5426): frosted, the sack; the trailing ghost and chain, the slowed arc. */
export const IMAGINED_BURDEN = burden("imagined-burden");
/** Ethereal Burden (#5426): frosted, the beads; at any end the chain breaks and four motes come home. */
export const ETHEREAL_BURDEN = burden("ethereal-burden");
/** Kitah's Burden (#5426): frosted, the weight on its cord; as Ethereal Burden, beside it. */
export const KITAHS_BURDEN = burden("kitahs-burden");
/** Shared Burden (#5426, elite): frosted, the yoke; a pane and ghost on every foe, the drag bar at 1.33. */
export const SHARED_BURDEN = burden("shared-burden");
/** Soothing Images (#5426): the one hex over, the pane at the slot and the wave on its face. */
export const SOOTHING_IMAGES = maskSignature("soothing-images");
/** Sympathetic Visage (#5426): the mask with a tear; the face flares and each drained foe sheds motes. */
export const SYMPATHETIC_VISAGE = maskSignature("sympathetic-visage");
/** Ancestor's Visage (#5426): the mask under strokes; as Sympathetic, its face fanned up and left. */
export const ANCESTORS_VISAGE = maskSignature("ancestors-visage");
/** Illusion of Haste (#5426): the face leading the body; it slides down to dust as it ends. */
export const ILLUSION_OF_HASTE = maskSignature("illusion-of-haste");
/** Illusion of Weakness (#5426): hollow; Health motes into the face, the shatter, the motes back. */
export const ILLUSION_OF_WEAKNESS = maskSignature("illusion-of-weakness");
/** Illusionary Weaponry (#5426, elite): the raised arm; the ghost blow at the hand on each hit. */
export const ILLUSIONARY_WEAPONRY = maskSignature("illusionary-weaponry");
/** Distortion (#5426): the stance hoop and the split image; the block throws it apart. */
export const DISTORTION: SkillSignature = {
  cast: HAND_CAST,
  impact: DISTORTION_CAST,
  onBody: DISTORTION_WORN,
};
/** Signet of Illusions (#5426, elite): the seal at the chest with three lit pips, to dust at its end. */
export const SIGNET_OF_ILLUSIONS: SkillSignature = { cast: castOf("seal"), onBody: SIGNET_WORN };

export const ARCANE_BURDEN_SIGNATURES: SignatureTable = {
  // Illusion Magic: the images the foe strikes (#5425).
  "mesmer.imagined-burden": IMAGINED_BURDEN,
  "mesmer.ethereal-burden": ETHEREAL_BURDEN,
  "mesmer.kitahs-burden": KITAHS_BURDEN,
  "mesmer.shared-burden": SHARED_BURDEN,
  "mesmer.soothing-images": SOOTHING_IMAGES,
  "mesmer.sympathetic-visage": SYMPATHETIC_VISAGE,
  "mesmer.ancestors-visage": ANCESTORS_VISAGE,
  "mesmer.illusion-of-haste": ILLUSION_OF_HASTE,
  "mesmer.illusion-of-weakness": ILLUSION_OF_WEAKNESS,
  "mesmer.illusionary-weaponry": ILLUSIONARY_WEAPONRY,
  "mesmer.distortion": DISTORTION,
  "mesmer.signet-of-illusions": SIGNET_OF_ILLUSIONS,
};
