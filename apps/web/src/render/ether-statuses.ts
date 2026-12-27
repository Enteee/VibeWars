/**
 * Energy Storage's worn looks (#5386, ADR-0070), the Ether family of #5273
 * (docs/art/5273-ether-storage-study.md). Every worn Ether enchantment is the
 * **sash**, a ribbon from the shoulder to the hip inside r+6, and one body
 * wears one sash however many it carries: the first sash status in the order
 * the scene paints them draws the ribbon, its step and its hem, 3.4 px with
 * Energy Boon on, else 2.2, and each sash status paints only its own feature
 * on top: Renewal's strung beads, Master's cross, Attunement's travelling
 * light, white for Elemental Attunement and tinted for the four elements'
 * (#6121), Prodigy's falling column. A sash ends by fading over 400 ms, or
 * lifts off the chest when a skill of its bearer's own released it. The
 * **glyph** lies under the feet on the feet ellipse, two rings and six marks,
 * or for the five of the second board (#6111,
 * docs/art/5273-ether-glyphs-study.md) rings of their own structure;
 * the **prism** folds up round the body. A conjure (#6124) is the **tie**, the
 * ribbon knotted at the weapon hand with its element in the hem, which flares
 * on each blow the conjure adds to and fades at its end.
 *
 * Between spells the sash is still: its beat is an impact (ether-signatures.ts).
 * Every look is pure. Under reduced motion the glyph does not turn,
 * Attunement's light sits at the shoulder, Prodigy's beads hang, the prism is
 * still, a tie's flare is one held ring, and the ends are gone at once, but for
 * a spent glyph's still front arc and a released sash's still, half off the
 * chest.
 */

import { findStatusDefinition } from "@vibewars/game-core";
import {
  BROAD_SASH_WIDTH,
  bead,
  beadsIn,
  centreOf,
  COLUMN_RISE,
  columnBead,
  columnFoot,
  ETHER_AIR,
  ETHER_CORE,
  ETHER_DEEP,
  ETHER_EARTH,
  ETHER_FIRE,
  ETHER_HARM,
  ETHER_HEM,
  ETHER_PUDDLE,
  ETHER_SILVER,
  ETHER_WATER,
  ETHER_WATER_CORE,
  feetArc,
  feetRing,
  feetScale,
  GLYPH_INNER,
  GLYPH_OUTER,
  groundRing,
  onFeet,
  ribbon,
  SASH_WIDTH,
  sashLine,
  type EtherBody,
} from "./ether-vocab.js";
import type { Box } from "./graphics-cull.js";
import { weaponHand } from "./holy-cleanse.js";
import { bodyBounds, clamp01, easeOut, elapsed, holds, TURN } from "./signature-kit.js";
import type {
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
} from "./skill-signatures.js";

/** The sash statuses, in the order the scene paints a body's looks: its sorted ids. */
export const SASH_IDS = [
  "air-attunement",
  "aura-of-restoration",
  "earth-attunement",
  "elemental-attunement",
  "energy-boon",
  "ether-prodigy",
  "ether-renewal",
  "fire-attunement",
  "master-of-magic",
  "water-attunement",
] as const;
export type SashId = (typeof SASH_IDS)[number];

/** The conjures' statuses: worn at the weapon hand, no part of the sash. */
export const TIE_IDS = ["conjure-flame", "conjure-frost", "conjure-lightning"] as const;
export type TieId = (typeof TIE_IDS)[number];

/** How long a mark takes to form, s. */
const FORM_SECONDS = 0.4;
/** How long the glyph takes to draw itself in, s; its marks come after this share of it. */
const GLYPH_DRAW_SECONDS = 0.6;
const GLYPH_MARKS_FROM = 0.3;
/** The glyph's quiet clock: a sixth of a turn in 8 s. */
const GLYPH_TURN_SECONDS = 8;
/** The glyph's end: it thins to this and fades over 400 ms. */
const GLYPH_THIN = 0.35;
export const GLYPH_END_SECONDS = 0.4;
/** A glyph mark's size, px. */
const MARK = 1.9;
/** The glyph's outer ring's width, px, and Concentration's sealed band's. */
const GLYPH_RING = 1.3;
export const SEALED_BAND = 2.4;
/** Sacrifice's notch: 50 degrees of the outer ring, laid open toward the viewer. */
const FRONT = TURN / 4;
export const NOTCH = (50 / 360) * TURN;
/** Renewal's two inner rings, of the feet ellipse. */
const TRIPLE_MIDDLE = 0.82;
const TRIPLE_INNER = 0.56;
/** Elemental Power's ticks, from the outer ring in to this: always ten, no charge is on the wire. */
export const TICKS = 10;
const TICK_INNER = 0.62;
/** The pick-up: the front arc's reach, px, from and to over 250 ms, and where it holds still. */
const ARC_FROM = 8;
const ARC_TO = 22;
const ARC_STILL = 16;
export const ARC_SECONDS = 0.25;

/** Renewal's strung beads: at most this many drawn, each this size, px. */
export const STRUNG_MOST = 8;
const STRUNG_BEAD = 1.7;
/** Attunement's light: a fifth of the sash, shoulder to hip and back in 4 s. */
const LIGHT_LENGTH = 0.2;
const LIGHT_SECONDS = 4;
/** An attunement's light: its tint, and a core line where the tint is darker than the ribbon. */
interface LightTint {
  readonly tint: number;
  readonly core?: number;
}
const LIGHT_TINTS: Partial<Record<SashId, LightTint>> = {
  "air-attunement": { tint: ETHER_AIR },
  "earth-attunement": { tint: ETHER_EARTH },
  "fire-attunement": { tint: ETHER_FIRE },
  "water-attunement": { tint: ETHER_WATER, core: ETHER_WATER_CORE },
};
/** The tinted light's flare on its beat: this much wider, over 300 ms. */
export const FLARE_SECONDS = 0.3;
const FLARE_WIDER = 0.6;
/** Prodigy's column: six beads always falling, a 1.5 s loop. */
export const PRODIGY_BEADS = 6;
const PRODIGY_LOOP = 1.5;
/** Prodigy's end and the prism's end, s. */
export const ETHER_END_SECONDS = 0.6;
/** Every other sash's end, s, and how far a released one lifts off the chest, px, moving and still. */
export const SASH_END_SECONDS = 0.4;
export const SASH_LIFT = 6;
const LIFT_STILL = 3;

/** The tie (#6124): its knot and its tails' length, px, and how far aside each tail hangs. */
export const TIE_KNOT = 2.8;
export const TIE_TAIL = 10;
const TAILS_ASIDE = [3.6, -1.4] as const;
const TAIL_STEPS = 6;
/** The element, in the hem alone, laid on strong under tails and knot: the one place a conjure shows it. */
const TIE_HEMS: Readonly<Record<TieId, number>> = {
  "conjure-flame": ETHER_FIRE,
  "conjure-frost": ETHER_WATER,
  "conjure-lightning": ETHER_AIR,
};
const TAIL_HEM = { wide: 2.1, alpha: 0.7 };
const KNOT_HEM = { wide: 1.7, alpha: 0.6 };
/** The tie's flare on its blow: the knot this much wider, the ring off the hand from and to, px, and where it holds still. */
const KNOT_WIDER = 0.5;
const TIE_RING_FROM = 2;
const TIE_RING_TO = 6;
const TIE_RING_STILL = 4;

/** The prism: six facets at r+3.5; it folds up in 200 ms out of a 20 px ring. */
const PRISM_OUT = 3.5;
const PRISM_FOLD_SECONDS = 0.2;
const SNAP_RING = 20;
export const PRISM_BEADS = 6;

/** Every worn mark's reach: one radius and 6 px round the body. */
const WORN_BOUNDS = bodyBounds(1, 6);
/** The glyph's: the feet ellipse's outer ring and its hem. */
const GLYPH_BOUNDS = bodyBounds(1.4, 4);

// --- The sash --------------------------------------------------------------------

/** The sash statuses the body wears, `own` among them, in paint order. */
function sashesOn(frame: OnBodyFrame, own: SashId): SashId[] {
  return SASH_IDS.filter((id) => id === own || frame.worn.includes(id));
}

/** The status that draws the body's one ribbon: the first sash status painted. */
export function sashOwner(frame: OnBodyFrame, own: SashId): SashId {
  return sashesOn(frame, own)[0] ?? own;
}

/** The ribbon's width: Energy Boon's broad sash with it on, the plain one without. */
export function sashWidth(frame: OnBodyFrame, own: SashId): number {
  return sashesOn(frame, own).includes("energy-boon") ? BROAD_SASH_WIDTH : SASH_WIDTH;
}

/** Ether Renewal's strung beads: one per enchantment worn, Renewal counted, at most 8. */
export function strungBeads(frame: OnBodyFrame): number {
  const enchantments = new Set(
    [...frame.worn, "ether-renewal"].filter(
      (id) => findStatusDefinition(id)?.category === "enchantment",
    ),
  );
  return Math.min(STRUNG_MOST, enchantments.size);
}

/** How far a mark has formed: whole under reduced motion and for a kept one with no start. */
function formedOf(frame: OnBodyFrame, seconds = FORM_SECONDS): number {
  return frame.reducedMotion || frame.startedAt === null
    ? 1
    : easeOut(clamp01(elapsed(frame) / seconds));
}

/** Where Attunement's light runs, 0..1 along the sash: there and back in 4 s, at the shoulder held. */
export function lightAt(frame: OnBodyFrame): number {
  const phase = (elapsed(frame) / LIGHT_SECONDS) % 1;
  return (1 - LIGHT_LENGTH) * (1 - Math.abs(1 - 2 * phase));
}

/** How far an attunement's light or a tie still flares, 1..0 over 300 ms from its beat; held whole under reduced motion. */
function flareOf(frame: OnBodyFrame): number {
  const since = frame.firedAt === null ? Infinity : frame.clock - frame.firedAt;
  if (since < 0 || since >= FLARE_SECONDS) {
    return 0;
  }
  return frame.reducedMotion ? 1 : 1 - (since / FLARE_SECONDS) ** 2;
}

/** An elemental attunement's feature: the travelling light in its tint, wide and bright on its beat. */
function paintTintedLight(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  own: SashId,
  { tint, core }: LightTint,
  lit: number,
): void {
  const from = lightAt(frame);
  const light = sashLine(frame, from, from + LIGHT_LENGTH);
  const flare = flareOf(frame);
  const width = sashWidth(frame, own) * (1 + FLARE_WIDER * flare);
  painter.lineStyle(width * 1.7, tint, (0.55 + 0.35 * flare) * lit);
  painter.strokePoints(light, false);
  painter.lineStyle(width * 1.15, tint, 0.95 * lit);
  painter.strokePoints(light, false);
  if (core !== undefined) {
    painter.lineStyle(width * 0.45, core, 0.95 * lit);
    painter.strokePoints(light, false);
  }
}

/** Renewal's feature: `count` beads strung along the sash. */
function paintStrung(painter: SignaturePainter, body: EtherBody, count: number, lit: number): void {
  for (let index = 0; index < count; index += 1) {
    const along = (index + 1) / (count + 1);
    const [at] = sashLine(body, along, along);
    if (at !== undefined) {
      bead(painter, at, STRUNG_BEAD, lit);
    }
  }
}

/** Prodigy's feature: six beads always falling into the head, hanging at rest under reduced motion. */
function paintColumn(painter: SignaturePainter, frame: OnBodyFrame, lit: number): void {
  const foot = columnFoot(frame);
  for (let index = 0; index < PRODIGY_BEADS; index += 1) {
    if (frame.reducedMotion) {
      bead(painter, columnBead(foot, index, PRODIGY_BEADS, 0.15, frame.seed), 1.3, 0.8 * lit);
      continue;
    }
    const drop = (elapsed(frame) / PRODIGY_LOOP + index / PRODIGY_BEADS) % 1;
    bead(
      painter,
      columnBead(foot, index, PRODIGY_BEADS, drop, frame.seed),
      1.3,
      lit * Math.sin(drop * Math.PI),
    );
  }
}

/** What `own` alone paints on the body's one ribbon; Aura and Boon nothing. */
function paintFeature(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  own: SashId,
  lit: number,
): void {
  const tinted = LIGHT_TINTS[own];
  if (tinted !== undefined) {
    paintTintedLight(painter, frame, own, tinted, lit);
  } else if (own === "master-of-magic") {
    ribbon(painter, sashLine(frame, 0, 1, true), sashWidth(frame, own), 0.85 * lit);
  } else if (own === "ether-renewal") {
    paintStrung(painter, frame, strungBeads(frame), lit);
  } else if (own === "elemental-attunement") {
    const from = lightAt(frame);
    painter.lineStyle(sashWidth(frame, own) * 1.05, ETHER_CORE, 0.95 * lit);
    painter.strokePoints(sashLine(frame, from, from + LIGHT_LENGTH), false);
  } else if (own === "ether-prodigy") {
    paintColumn(painter, frame, lit);
  }
}

/** The sash's look for `own`: the ribbon when it owns it, then its own feature. */
function paintSash(painter: SignaturePainter, frame: OnBodyFrame, own: SashId, lit: number): void {
  if (sashOwner(frame, own) === own) {
    ribbon(painter, sashLine(frame), sashWidth(frame, own), lit);
  }
  paintFeature(painter, frame, own, lit);
}

/** Prodigy's column reaches over the head, under the cast bar and the name. */
function prodigyBounds(x: number, y: number, tall: number, radius: number): Box {
  const box = WORN_BOUNDS(x, y, tall, radius);
  return { ...box, top: Math.min(box.top, y - tall - COLUMN_RISE - 3) };
}

/**
 * Ether Prodigy's end: the sash comes undone, its two halves falling
 * red-hemmed from the chest to the feet, a silver puddle spreading there.
 */
const prodigyEnd: OnBodyEnd["paint"] = (painter, frame, t) => {
  if (frame.reducedMotion) {
    return;
  }
  const fall = (frame.at.y - centreOf(frame).y) * t * t;
  const fade = 1 - t * 0.6;
  for (const [side, from, to] of [
    [-1, 0, 0.5],
    [1, 0.5, 1],
  ] as const) {
    const half = sashLine(frame, from, to).map((p) => ({
      x: p.x + side * frame.radius * 0.15 * t,
      y: p.y + fall,
    }));
    ribbon(painter, half, SASH_WIDTH, fade, ETHER_HARM);
  }
  const spread = easeOut(t);
  painter.fillStyle(ETHER_PUDDLE, 0.55 * fade);
  painter.fillPoints(feetRing(frame, 0.7 * spread), true);
};

/**
 * Every other sash's end: its own feature fades over 400 ms, and the ribbon
 * with it when it was the only sash worn, by the `worn` of its last frame;
 * else the live owner draws the ribbon on. Released by a skill of the body's
 * own (Second Wind), all go together: the sash lifts off the chest as it
 * fades, its ribbon drawn by the first of them but Prodigy, whose red fall
 * plays instead of its lift. A still, half off, under reduced motion.
 */
function sashEnd(own: SashId): OnBodyEnd["paint"] {
  return (painter, frame, t) => {
    const released = frame.releasedBy !== null;
    if (t >= 1 || (frame.reducedMotion && !released)) {
      return;
    }
    const lit = frame.reducedMotion ? 1 : 1 - t;
    const lift = frame.reducedMotion ? LIFT_STILL : SASH_LIFT * easeOut(t);
    const body = released ? { ...frame, at: { x: frame.at.x, y: frame.at.y - lift } } : frame;
    const sashes = sashesOn(frame, own);
    const drawsRibbon = released
      ? sashes.find((id) => id !== "ether-prodigy") === own
      : sashes.length === 1;
    if (drawsRibbon) {
      ribbon(painter, sashLine(body), sashWidth(frame, own), lit);
    }
    paintFeature(painter, body, own, lit);
  };
}

/** One sash status's worn look. */
function sash(own: SashId): OnBodyArt {
  return {
    paintUnder() {
      // The sash is worn on the chest; nothing lies at the feet.
    },
    paintOver(painter, frame) {
      if (holds(frame)) {
        paintSash(painter, frame, own, formedOf(frame));
      }
    },
    bounds: own === "ether-prodigy" ? prodigyBounds : WORN_BOUNDS,
    end:
      own === "ether-prodigy"
        ? { seconds: ETHER_END_SECONDS, paint: prodigyEnd }
        : { seconds: SASH_END_SECONDS, paint: sashEnd(own) },
  };
}

export const AURA_SASH = sash("aura-of-restoration");
export const RENEWAL_SASH = sash("ether-renewal");
export const MASTER_SASH = sash("master-of-magic");
export const ATTUNEMENT_SASH = sash("elemental-attunement");
export const BOON_SASH = sash("energy-boon");
export const PRODIGY_SASH = sash("ether-prodigy");
export const FIRE_SASH = sash("fire-attunement");
export const WATER_SASH = sash("water-attunement");
export const AIR_SASH = sash("air-attunement");
export const EARTH_SASH = sash("earth-attunement");

// --- The tie ---------------------------------------------------------------------

/** The knot at the weapon hand and its two tails, `grown` 0..1 of their length, the knot `wider` by a share. */
function paintTied(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  own: TieId,
  grown: number,
  lit: number,
  wider = 0,
): void {
  const hand = weaponHand(frame);
  const hem = TIE_HEMS[own];
  const tails = TAILS_ASIDE.map((aside) =>
    Array.from({ length: TAIL_STEPS + 1 }, (_, index) => {
      const along = index / TAIL_STEPS;
      return {
        x: hand.x + aside * along * (2 - along),
        y: hand.y + TIE_TAIL * grown * along,
      };
    }),
  );
  painter.lineStyle(SASH_WIDTH * TAIL_HEM.wide, hem, TAIL_HEM.alpha * lit);
  for (const tail of tails) {
    painter.strokePoints(tail, false);
  }
  for (const tail of tails) {
    ribbon(painter, tail, SASH_WIDTH, lit, hem);
  }
  // The hem keeps its size in a flare, so the flare's ring runs out past it.
  painter.fillStyle(hem, KNOT_HEM.alpha * lit);
  painter.fillCircle(hand.x, hand.y, TIE_KNOT * KNOT_HEM.wide);
  bead(painter, hand, TIE_KNOT * (1 + wider), lit, hem);
}

/** The tie's flare for 300 ms from its blow: the knot white, a ring in the element's tint running off the hand. */
function paintTieFlare(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  own: TieId,
  flare: number,
): void {
  const hand = weaponHand(frame);
  painter.fillStyle(ETHER_CORE, 0.95 * flare);
  painter.fillCircle(hand.x, hand.y, TIE_KNOT * (1 + KNOT_WIDER * flare));
  // `flareOf` falls with the square of the time since the blow: its root runs evenly.
  const run = Math.sqrt(1 - flare);
  const reach = frame.reducedMotion
    ? TIE_RING_STILL
    : TIE_RING_FROM + (TIE_RING_TO - TIE_RING_FROM) * run;
  painter.lineStyle(1.4, TIE_HEMS[own], 0.95 * flare);
  painter.strokeCircle(hand.x, hand.y, reach);
}

/** A conjure's worn look: it says nothing of the weapon, so on a wrong one it never flares. */
function tie(own: TieId): OnBodyArt {
  return {
    paintUnder() {
      // The tie hangs at the hand; nothing lies at the feet.
    },
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const flare = flareOf(frame);
      const formed = formedOf(frame);
      paintTied(painter, frame, own, formed, formed, KNOT_WIDER * flare);
      if (flare > 0) {
        paintTieFlare(painter, frame, own, flare);
      }
    },
    bounds: WORN_BOUNDS,
    // It runs out or is stripped, never picked up: the plain fade, whatever ended it.
    end: {
      seconds: SASH_END_SECONDS,
      paint(painter, frame, t) {
        if (!frame.reducedMotion) {
          paintTied(painter, frame, own, 1, 1 - t);
        }
      },
    },
  };
}

export const FLAME_TIE = tie("conjure-flame");
export const FROST_TIE = tie("conjure-frost");
export const LIGHTNING_TIE = tie("conjure-lightning");

// --- The glyph -------------------------------------------------------------------

/** Storage's three glyphs' marks: hollow rings (Lesser Energy), full beads (Energy), inward drops (Restoration). */
export type GlyphMark = "hollow" | "bead" | "drop";
/**
 * The other five glyphs are told apart by their rings' structure, which reads
 * at game zoom where a mark does not (#6111): a thick closed band
 * (Concentration), a notch (Sacrifice), three rings (Renewal), a filled floor
 * (Essence), a cog of ten ticks (Elemental Power).
 */
export type GlyphStructure = "sealed" | "notched" | "triple" | "poured" | "ticked";
export type GlyphKind = GlyphMark | GlyphStructure;

function isMark(kind: GlyphKind): kind is GlyphMark {
  return kind === "hollow" || kind === "bead" || kind === "drop";
}

function paintMark(
  painter: SignaturePainter,
  body: EtherBody,
  kind: GlyphMark,
  angle: number,
  grown: number,
  alpha: number,
): void {
  const at = onFeet(body, angle, GLYPH_OUTER * grown);
  if (kind === "hollow") {
    painter.fillStyle(ETHER_DEEP, 0.35 * alpha);
    painter.fillCircle(at.x, at.y, MARK);
    painter.lineStyle(0.8, ETHER_SILVER, 0.95 * alpha);
    painter.strokeCircle(at.x, at.y, MARK);
  } else if (kind === "bead") {
    bead(painter, at, MARK, alpha);
  } else {
    const inner = onFeet(body, angle, GLYPH_INNER * grown);
    const dx = inner.x - at.x;
    const dy = inner.y - at.y;
    const length = Math.hypot(dx, dy) || 1;
    const ux = dx / length;
    const uy = dy / length;
    const tip = { x: at.x + ux * 4.2, y: at.y + uy * 4.2 };
    const side = { x: -uy * 1.6, y: ux * 1.6 };
    painter.fillStyle(ETHER_HEM, 0.4 * alpha);
    painter.fillTriangle(at.x + side.x, at.y + side.y, at.x - side.x, at.y - side.y, tip.x, tip.y);
    painter.fillStyle(ETHER_SILVER, 0.95 * alpha);
    painter.fillTriangle(
      at.x + side.x * 0.3,
      at.y + side.y * 0.3,
      at.x - side.x * 0.3,
      at.y - side.y * 0.3,
      tip.x,
      tip.y,
    );
    painter.fillStyle(ETHER_CORE, 0.9 * alpha);
    painter.fillCircle(at.x, at.y, 0.7);
  }
}

/** The glyph's thin inner ring, at 0.74 of the feet ellipse. */
function paintInnerRing(
  painter: SignaturePainter,
  body: EtherBody,
  grown: number,
  alpha: number,
): void {
  painter.lineStyle(0.9, ETHER_HEM, 0.55 * alpha);
  painter.strokePoints(feetRing(body, GLYPH_INNER * grown), true);
  painter.lineStyle(0.5, ETHER_SILVER, 0.8 * alpha);
  painter.strokePoints(feetRing(body, GLYPH_INNER * grown), true);
}

/** Essence's floor: a grey puddle out to the outer ring, a silver one inside the inner. */
function paintPuddle(
  painter: SignaturePainter,
  body: EtherBody,
  grown: number,
  alpha: number,
): void {
  painter.fillStyle(ETHER_PUDDLE, 0.5 * alpha);
  painter.fillPoints(feetRing(body, GLYPH_OUTER * grown), true);
  painter.fillStyle(ETHER_SILVER, 0.3 * alpha);
  painter.fillPoints(feetRing(body, GLYPH_INNER * grown), true);
}

/** Elemental Power's cog: ten strokes from the outer ring in. */
function paintTicks(
  painter: SignaturePainter,
  body: EtherBody,
  spin: number,
  grown: number,
  alpha: number,
): void {
  for (let index = 0; index < TICKS; index += 1) {
    const angle = spin + (index / TICKS) * TURN;
    const from = onFeet(body, angle, GLYPH_OUTER * grown);
    const to = onFeet(body, angle, TICK_INNER * grown);
    painter.lineStyle(1.8, ETHER_DEEP, 0.5 * alpha);
    painter.lineBetween(from.x, from.y, to.x, to.y);
    painter.lineStyle(1, ETHER_SILVER, 0.95 * alpha);
    painter.lineBetween(from.x, from.y, to.x, to.y);
  }
}

/** Sacrifice's outer ring, open at the front, and once the rings are drawn a bead on either end. */
function paintNotched(
  painter: SignaturePainter,
  body: EtherBody,
  spin: number,
  grown: number,
  alpha: number,
): void {
  const from = FRONT + spin + NOTCH / 2;
  const to = FRONT + spin - NOTCH / 2 + TURN;
  const outer = GLYPH_OUTER * grown;
  groundRing(painter, feetArc(body, outer, from, to), GLYPH_RING, alpha, false);
  if (grown >= GLYPH_MARKS_FROM) {
    bead(painter, onFeet(body, from, outer), MARK, alpha);
    bead(painter, onFeet(body, to, outer), MARK, alpha);
  }
}

/** A structured glyph: its rings, and once they are drawn what stands on or inside them. */
function paintStructure(
  painter: SignaturePainter,
  body: EtherBody,
  kind: GlyphStructure,
  spin: number,
  grown: number,
  alpha: number,
): void {
  const drawn = grown >= GLYPH_MARKS_FROM;
  const outer = feetRing(body, GLYPH_OUTER * grown);
  if (kind === "triple") {
    groundRing(painter, outer, GLYPH_RING, alpha);
    groundRing(painter, feetRing(body, TRIPLE_MIDDLE * grown), 1, alpha);
    if (drawn) {
      groundRing(painter, feetRing(body, TRIPLE_INNER * grown), 0.8, 0.9 * alpha);
    }
    return;
  }
  if (kind === "poured" && drawn) {
    paintPuddle(painter, body, grown, alpha);
  }
  if (kind === "notched") {
    paintNotched(painter, body, spin, grown, alpha);
  } else {
    groundRing(painter, outer, kind === "sealed" ? SEALED_BAND : GLYPH_RING, alpha);
  }
  paintInnerRing(painter, body, grown, alpha);
  if (kind === "ticked" && drawn) {
    paintTicks(painter, body, spin, grown, alpha);
  }
}

/**
 * The glyph on the feet ellipse: the outer ring at 1.08 of it and the inner at
 * 0.74, grown in by `grown`, its six marks once the rings are drawn, turned by
 * `spin`; or the rings of its structure.
 */
export function paintGlyph(
  painter: SignaturePainter,
  body: EtherBody,
  kind: GlyphKind,
  spin: number,
  grown: number,
  alpha: number,
): void {
  if (!isMark(kind)) {
    paintStructure(painter, body, kind, spin, grown, alpha);
    return;
  }
  groundRing(painter, feetRing(body, GLYPH_OUTER * grown), GLYPH_RING, alpha);
  paintInnerRing(painter, body, grown, alpha);
  if (grown < GLYPH_MARKS_FROM) {
    return;
  }
  for (let index = 0; index < 6; index += 1) {
    paintMark(painter, body, kind, spin + (index / 6) * TURN, grown, alpha);
  }
}

/** The glyph's turn: a sixth in 8 s on the status clock, none under reduced motion. */
export function glyphSpin(frame: OnBodyFrame): number {
  return (elapsed(frame) / GLYPH_TURN_SECONDS) * (TURN / 6);
}

/**
 * The front half of a ring on the feet ellipse, `reach` px to either side: an
 * end paints over the body, and this half never crosses the legs.
 */
function frontArc(painter: SignaturePainter, body: EtherBody, reach: number, alpha: number): void {
  groundRing(painter, feetArc(body, feetScale(body, reach), 0, TURN / 2), GLYPH_RING, alpha, false);
}

/** A glyph picked up, `seconds` into its end: the front arc runs out from the feet in 250 ms. */
function paintPickUp(painter: SignaturePainter, frame: OnBodyFrame, seconds: number): void {
  const k = seconds / ARC_SECONDS;
  if (k >= 1) {
    return;
  }
  if (frame.reducedMotion) {
    frontArc(painter, frame, ARC_STILL, 1);
  } else {
    frontArc(painter, frame, ARC_FROM + (ARC_TO - ARC_FROM) * k, 1 - k * 0.6);
  }
}

/**
 * A glyph of `kind`, drawn in over 0.6 s; its end thins it and fades it over
 * 400 ms. One of the five structures flashes the front arc too when a skill
 * spent it, whichever skill: Elemental Power's is its tenth spell.
 */
export function glyph(kind: GlyphKind): OnBodyArt {
  return {
    paintUnder(painter, frame) {
      if (holds(frame)) {
        const grown = frame.reducedMotion ? 1 : formedOf(frame, GLYPH_DRAW_SECONDS);
        paintGlyph(painter, frame, kind, glyphSpin(frame), grown, 1);
      }
    },
    paintOver() {
      // The glyph is laid on the ground; nothing stands on the body.
    },
    bounds: GLYPH_BOUNDS,
    end: {
      seconds: GLYPH_END_SECONDS,
      paint(painter, frame, t) {
        if (!frame.reducedMotion) {
          paintGlyph(painter, frame, kind, glyphSpin(frame), 1, GLYPH_THIN * (1 - t));
        }
        if (!isMark(kind) && frame.spentBy !== null) {
          paintPickUp(painter, frame, t * GLYPH_END_SECONDS);
        }
      },
    },
  };
}

// --- The prism -------------------------------------------------------------------

/** The prism's six corners round `centre`, `reach` px out. */
function prismCorners(centre: Point, reach: number, fold: number): Point[] {
  return Array.from({ length: 6 }, (_, index) => {
    const angle = -Math.PI / 2 + (index / 6) * TURN;
    return {
      x: centre.x + Math.cos(angle) * reach,
      y: centre.y + Math.sin(angle) * reach * fold,
    };
  });
}

/** The prism round `centre`: six facets `reach` out, a white point at each corner, a tenth silver inside. */
function paintPrism(
  painter: SignaturePainter,
  centre: Point,
  reach: number,
  fold: number,
  alpha: number,
): void {
  const corners = prismCorners(centre, reach, fold);
  painter.fillStyle(ETHER_SILVER, 0.1 * alpha);
  painter.fillPoints(corners, true);
  painter.lineStyle(2.2, ETHER_HEM, 0.3 * alpha);
  painter.strokePoints(corners, true);
  painter.lineStyle(1.5, ETHER_DEEP, 0.5 * alpha);
  painter.strokePoints(corners, true);
  painter.lineStyle(1, ETHER_SILVER, 0.95 * alpha);
  painter.strokePoints(corners, true);
  painter.fillStyle(ETHER_CORE, 0.95 * alpha);
  for (const corner of corners) {
    painter.fillCircle(corner.x, corner.y, 0.8);
  }
}

/** How far the prism stands out from the centre: r+3.5. */
function prismReach(frame: OnBodyFrame): number {
  return frame.radius + PRISM_OUT;
}

/**
 * Ether Prism's end: the facets lift toward the head and shrink, then become
 * six beads falling in, the Energy it gives.
 */
const prismEnd: OnBodyEnd["paint"] = (painter, frame, t) => {
  if (frame.reducedMotion) {
    return;
  }
  const lift = clamp01(t * 2);
  const centre = centreOf(frame);
  const foot = columnFoot(frame);
  if (lift < 1) {
    const at = { x: centre.x, y: centre.y + (foot.y - centre.y) * lift };
    paintPrism(painter, at, prismReach(frame) * (1 - 0.8 * lift), 1, 1 - lift * 0.5);
  }
  if (t > 0.5) {
    beadsIn(painter, foot, PRISM_BEADS, (t - 0.5) * 2, 1, frame.seed);
  }
};

/** Ether Prism: the snap's ring and the facets folding up in 200 ms, then still. */
export const PRISM: OnBodyArt = {
  paintUnder() {
    // The prism stands round the body; nothing lies at the feet.
  },
  paintOver(painter, frame) {
    if (!holds(frame)) {
      return;
    }
    const centre = centreOf(frame);
    const fold = formedOf(frame, PRISM_FOLD_SECONDS);
    if (fold < 1) {
      const ring = Math.min(SNAP_RING, frame.radius + 6) * (0.5 + 0.5 * fold);
      painter.lineStyle(1.2, ETHER_SILVER, 0.8 * (1 - fold));
      painter.strokeCircle(centre.x, centre.y, ring);
    }
    paintPrism(painter, centre, prismReach(frame), fold, 1);
  },
  bounds(x, y, tall, radius) {
    const box = WORN_BOUNDS(x, y, tall, radius);
    return { ...box, top: Math.min(box.top, y - tall - COLUMN_RISE - 3) };
  },
  end: { seconds: ETHER_END_SECONDS, paint: prismEnd },
};
