/**
 * The no-attribute skills, mischief with what is already on bodies (#5486,
 * ADR-0070), Mesmer slice 6B of #5273. The study is #5470
 * (`docs/art/5273-arcane-mischief-study.md`). Nothing here is the Mesmer's
 * own: conditions move between foes, enchantments and hexes come off, a web
 * closes, two heads go dark. Nothing is paid back.
 *
 * A condition on the move is the bead: a disc in `body-conditions`' own cue
 * colour inside the family's plum rim, one glass glint, riding a thread head
 * to head and gone before the thread fades. Epidemic's spread rides beads
 * OUT from its target to the adjacent foes; Hypochondria's gather rides each
 * giver's own IN. Every strip is the steals board's discharge: the ring
 * cracks and drops to dust, nothing rides back. Lyssa's Balance carries a
 * level beam that never tips; Signet of Disenchantment throws the Mesmer's
 * own motes down to dust at its feet; Expel Hexes lifts up to two panes.
 * Web of Disruption is a webbed pane whose end shatters toward the hand
 * that was cut; Signet of Midnight is a seal gone night and two heads
 * darkening in one frame.
 *
 * Who the target is comes from `targeted`, never from hit order. Every pay
 * draws only on real data. Nothing hangs at the charm row and nothing
 * reaches r+8 over a body. Under reduced motion each beat holds one frame:
 * beads at the receiving head, ring or pane out and the dust at the feet,
 * the darken a cut to night, the beam standing still.
 */

import { AREA_ADJACENT, AREA_IN_THE_AREA } from "@vibewars/game-core";
import {
  DRAIN_LIFE,
  HAND_CAST,
  casterOf,
  drainBounds,
  fadeOf,
  rideOf,
  sagged,
  siphonThread,
  threadOf,
} from "./arcane-drains.js";
import { castOf } from "./arcane-interrupts.js";
import { discharge, paneLift } from "./arcane-steals.js";
import {
  RING_BRASS,
  bodyOf,
  feetOf,
  glyphPoint,
  headOf,
  hexWorn,
  inwardShatter,
  seedOf,
  slotOf,
  statusBounds,
  type Body,
  type GlyphInk,
} from "./arcane-statuses.js";
import { handOf, ringPointOf, snapOn } from "./arcane-strikes.js";
import {
  ARCANE_GLASS,
  ARCANE_PANE,
  ARCANE_PINK,
  ARCANE_PLUM,
  ARCANE_VIOLET,
  mindThread,
  mote,
  shardDust,
} from "./arcane-vocab.js";
import { cueColourOf } from "./body-conditions.js";
import { ELITE_GOLD } from "./elite-moments.js";
import type { Box } from "./graphics-cull.js";
import { noise } from "./meteor-shower.js";
import { capped, clamp01, easeOut, none } from "./signature-kit.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { ellipse } from "./water-strikes.js";

/** The bead: its plum rim, its colour inside, and the glint's offset and size, px. */
const BEAD_RIM = 2.3;
const BEAD_CORE = 1.6;
const BEAD_GLINT_AT = 0.6;
const BEAD_GLINT = 0.45;
/** The most beads one thread carries: more ride as these. */
const BEADS = 4;
/** How far apart beads sit at the receiving head under reduced motion, px. */
const BEAD_PITCH = 3;
/** The flat ring under a spread's or a gather's target: how deep, and how long it grows, s. */
const GROUND_DEEP = 0.4;
const GROUND_GROW = 0.25;
/** Lyssa's beam: half its length, how far its pans hang, and their size, px. */
const BEAM_HALF = 4.2;
const PAN_DROP = 1.8;
const PAN = 1.3;
/** How long the beam rides the thread, and how long it fades at the ring, s. */
const BEAM_RIDE = 0.3;
const BEAM_FADE = 0.2;
/** The spend: how many motes fall, their spacing across the head, and how long they fall, s. */
const SPEND_MOTES = 5;
const SPEND_PITCH = 2.6;
const SPEND_FALL = 0.5;
/** The webbed end: how long the shards fly to the hand, and fade there, s. */
const WEB_FLY = 0.3;
const WEB_FADE = 0.2;
/** The web's glyph: its spokes' length in glyph units, and its two arcs, shares of it. */
const WEB_SPOKE = 2.6;
const WEB_ARCS = [0.45, 0.85] as const;
/** Midnight's night, and the weary rim round it. */
const NIGHT = 0x17131c;
const NIGHT_EDGE = 0x7d7d99;
/** The night seal's size at the hand, px, as the interrupts board's seal. */
const SEAL_SIZE = 9;
/** The darken: how far it reaches past the head's middle toward r+8, px, and how long it blooms and fades, s. */
const DARKEN = 6;
const DARKEN_BLOOM = 0.3;
const DARKEN_FADE = 0.3;

// --- The shapes -------------------------------------------------------------------

/** A square `size` px round `at`, turned `turn` rad: a seal's sheet, or a diamond at a quarter. */
function square(at: Point, size: number, turn = 0): Point[] {
  const half = size / 2;
  return [0, 1, 2, 3].map((corner) => {
    const angle = turn + Math.PI / 4 + (corner * Math.PI) / 2;
    return {
      x: at.x + Math.cos(angle) * half * Math.SQRT2,
      y: at.y + Math.sin(angle) * half * Math.SQRT2,
    };
  });
}

/**
 * The bead of `statusId` at `at`: a disc in its cue colour inside a plum
 * rim with a glass glint. A status with no cue is the plum rim alone.
 */
function bead(painter: SignaturePainter, at: Point, statusId: string, alpha: number): void {
  painter.fillStyle(ARCANE_PLUM, 0.85 * alpha);
  painter.fillCircle(at.x, at.y, BEAD_RIM);
  const colour = cueColourOf(statusId);
  if (colour !== undefined) {
    painter.fillStyle(colour, 0.95 * alpha);
    painter.fillCircle(at.x, at.y, BEAD_CORE);
  }
  painter.fillStyle(ARCANE_GLASS, 0.9 * alpha);
  painter.fillCircle(at.x - BEAD_GLINT_AT, at.y - BEAD_GLINT_AT, BEAD_GLINT);
}

/**
 * The beads of `ids` riding from `from` to `to`, at most four, one after
 * another and gone as each arrives; under reduced motion they sit side by
 * side at `to` for the frame.
 */
function beads(
  painter: SignaturePainter,
  frame: ImpactFrame,
  from: Point,
  to: Point,
  ids: readonly string[],
): void {
  const riding = ids.slice(0, BEADS);
  const fade = fadeOf(frame);
  riding.forEach((statusId, index) => {
    if (frame.reducedMotion) {
      const x = to.x + (index - (riding.length - 1) / 2) * BEAD_PITCH;
      bead(painter, { x, y: to.y }, statusId, 1);
      return;
    }
    const t = rideOf(frame, index, riding.length);
    if (t > 0 && t < 1) {
      bead(painter, sagged(from, to, t), statusId, fade);
    }
  });
}

/** The family's thread from the caster's hand to `to`; nothing once the caster has gone. */
function handThread(painter: SignaturePainter, frame: ImpactFrame, to: Point): void {
  const hand = frame.caster;
  if (hand === undefined) {
    return;
  }
  const { reach, alpha } = threadOf(frame);
  siphonThread(painter, hand, to, reach, alpha);
}

/** A thread of thought head to head, the Mesmer at neither end. */
function headThread(painter: SignaturePainter, frame: ImpactFrame, from: Point, to: Point): void {
  const { reach, alpha } = threadOf(frame);
  mindThread(painter, from, to, reach, alpha);
}

/** The flat ring `radius` across under `centre`, growing once and gone with the strike. */
function groundRing(
  painter: SignaturePainter,
  frame: ImpactFrame,
  centre: Point,
  radius: number,
): void {
  const k = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / GROUND_GROW));
  const ring = ellipse(centre, radius * (0.5 + 0.5 * k), GROUND_DEEP);
  const fade = fadeOf(frame);
  painter.lineStyle(1.6, ARCANE_PLUM, 0.4 * fade);
  painter.strokePoints(ring, true);
  painter.lineStyle(0.6, ARCANE_VIOLET, 0.7 * fade);
  painter.strokePoints(ring, true);
}

/** The body the skill was used on: `targeted`, never a guess from hit order. */
function targetOf(frame: ImpactFrame): ImpactHit | undefined {
  return frame.hits.find((hit) => hit.targeted);
}

// --- The moves --------------------------------------------------------------------

/** The foes Epidemic copied onto: every hit given something that is not the target. */
function spreadOf(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => !hit.targeted && hit.applied.length >= 1);
}

/** The foes Hypochondria took from, when the target was given anything; none otherwise. */
function giversOf(frame: ImpactFrame, target: ImpactHit): ImpactHit[] {
  return target.applied.length === 0
    ? []
    : frame.hits.filter((hit) => !hit.targeted && hit.removed >= 1);
}

/**
 * Epidemic: the thread to the target's head; from there a short thread to
 * each foe it copied onto, that foe's `applied` riding out as beads.
 */
function spread(painter: SignaturePainter, frame: ImpactFrame): void {
  const target = targetOf(frame);
  if (target === undefined) {
    return;
  }
  const from = headOf(bodyOf(frame, target));
  handThread(painter, frame, from);
  for (const foe of spreadOf(frame)) {
    const to = headOf(bodyOf(frame, foe));
    headThread(painter, frame, from, to);
    beads(painter, frame, from, to, foe.applied);
  }
}

/** Epidemic's adjacent ring under its target, only when it spread. */
function spreadGround(painter: SignaturePainter, frame: ImpactFrame): void {
  const target = targetOf(frame);
  if (target !== undefined && spreadOf(frame).length >= 1) {
    groundRing(painter, frame, target.at, AREA_ADJACENT);
  }
}

/**
 * Hypochondria: the thread to the target's head; when it was given
 * anything, a thread from each giver's head to it, that giver's own
 * `removedIds` riding in. The cues going out are `body-conditions`'.
 */
function gather(painter: SignaturePainter, frame: ImpactFrame): void {
  const target = targetOf(frame);
  if (target === undefined) {
    return;
  }
  const to = headOf(bodyOf(frame, target));
  handThread(painter, frame, to);
  for (const giver of giversOf(frame, target)) {
    const from = headOf(bodyOf(frame, giver));
    headThread(painter, frame, from, to);
    beads(painter, frame, from, to, giver.removedIds);
  }
}

/** Hypochondria's in-the-area ring under its target, only when anything arrived. */
function gatherGround(painter: SignaturePainter, frame: ImpactFrame): void {
  const target = targetOf(frame);
  if (target !== undefined && target.applied.length >= 1) {
    groundRing(painter, frame, target.at, AREA_IN_THE_AREA);
  }
}

// --- The strips -------------------------------------------------------------------

/** The point of `hit`'s ring nearest the hand, lit: where a strip's thread ends. */
function litPoint(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): Point {
  const hand = frame.caster ?? { x: hit.at.x, y: hit.at.y + 1 };
  const lit = ringPointOf(hit, 0, hand);
  const fade = fadeOf(frame);
  painter.fillStyle(RING_BRASS, 0.5 * fade);
  painter.fillCircle(lit.x, lit.y, 2.6);
  painter.fillStyle(ARCANE_GLASS, 0.95 * fade);
  painter.fillCircle(lit.x, lit.y, 1.1);
  return lit;
}

/**
 * A strip on the target: the discharge when it lost an enchantment, its
 * thread from the hand; else the thread to the lit ring point and nothing
 * breaks.
 */
function strip(painter: SignaturePainter, frame: ImpactFrame, target: ImpactHit): void {
  if (target.removedEnchantments >= 1) {
    discharge(painter, frame, target, true);
    return;
  }
  handThread(painter, frame, litPoint(painter, frame, target));
}

/**
 * Lyssa's beam on `at`: a level glass beam over plum, a post at its middle
 * and two tiny pink pans hanging level. It never tips.
 */
function balance(painter: SignaturePainter, at: Point, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  for (const [width, colour, share] of [
    [1.4, ARCANE_PLUM, 0.9],
    [0.6, ARCANE_GLASS, 0.95],
  ] as const) {
    painter.lineStyle(width, colour, share * alpha);
    painter.lineBetween(at.x - BEAM_HALF, at.y, at.x + BEAM_HALF, at.y);
  }
  painter.lineStyle(0.8, ARCANE_PLUM, 0.9 * alpha);
  painter.lineBetween(at.x, at.y - 1.2, at.x, at.y + 0.6);
  for (const side of [-1, 1]) {
    const x = at.x + side * BEAM_HALF * 0.8;
    painter.lineStyle(0.5, ARCANE_PLUM, 0.8 * alpha);
    painter.lineBetween(x, at.y, x, at.y + PAN_DROP);
    painter.lineStyle(0.6, ARCANE_PINK, 0.9 * alpha);
    painter.strokePoints(ellipse({ x, y: at.y + PAN_DROP }, PAN, 0.42), true);
  }
}

/** The beam riding the hand's thread to the target's ring, fading where they meet; still mid-thread under reduced motion. */
function beam(painter: SignaturePainter, frame: ImpactFrame, target: ImpactHit): void {
  const hand = frame.caster;
  if (hand === undefined) {
    return;
  }
  const to = ringPointOf(target, 0, hand);
  if (frame.reducedMotion) {
    balance(painter, sagged(hand, to, 0.5), 1);
    return;
  }
  const t = easeOut(clamp01(frame.age / BEAM_RIDE));
  const alpha = fadeOf(frame) * (1 - clamp01((frame.age - BEAM_RIDE) / BEAM_FADE));
  balance(painter, sagged(hand, to, t), alpha);
}

/**
 * The spend on the Mesmer: five of its own motes dropping straight off its
 * head to dust at its feet. Nothing travels. Under reduced motion the
 * motes are gone and the dust is there.
 */
function spend(painter: SignaturePainter, frame: ImpactFrame, body: Body): void {
  const head = headOf(body);
  const feet = feetOf(body);
  const fade = fadeOf(frame);
  const k = frame.reducedMotion ? 1 : clamp01(frame.age / SPEND_FALL);
  if (!frame.reducedMotion) {
    for (let index = 0; index < SPEND_MOTES; index += 1) {
      const t = clamp01(k * 1.3 - index * 0.08);
      if (t >= 1) {
        continue;
      }
      const sway = (noise(frame.seed, 980 + index) - 0.5) * 1.2;
      const x = head.x + (index - (SPEND_MOTES - 1) / 2) * SPEND_PITCH + sway;
      const y = head.y + (feet.y - head.y) * t * t;
      mote(painter, { x, y }, fade * (1 - 0.4 * t));
    }
  }
  if (k > 0.8) {
    shardDust(painter, feet, 1.1 * body.radius, fade * clamp01((k - 0.8) * 5), frame.seed);
  }
}

// --- The web ----------------------------------------------------------------------

/** Web of Disruption's glyph: six pink spokes and two arcs across them. */
const WEB: GlyphInk = (painter, middle, scale, alpha) => {
  const spokes = Array.from({ length: 6 }, (_, index) => ((index + 0.5) / 6) * Math.PI * 2);
  painter.lineStyle(0.5 * scale, ARCANE_PINK, 0.9 * alpha);
  for (const angle of spokes) {
    const tip = glyphPoint(
      middle,
      scale,
      Math.cos(angle) * WEB_SPOKE,
      Math.sin(angle) * WEB_SPOKE * 1.3,
    );
    painter.lineBetween(middle.x, middle.y, tip.x, tip.y);
  }
  painter.lineStyle(0.45 * scale, ARCANE_PINK, 0.85 * alpha);
  for (const share of WEB_ARCS) {
    painter.strokePoints(
      spokes.map((angle) =>
        glyphPoint(
          middle,
          scale,
          Math.cos(angle) * WEB_SPOKE * share,
          Math.sin(angle) * WEB_SPOKE * 1.3 * share,
        ),
      ),
      true,
    );
  }
};

/**
 * Web of Disruption's two frames, told apart by `marked`: the cast frame's
 * thread to the slot and the snap on a cut cast; the webbed end's pane
 * shattering toward the hand it cut, the snap there, no thread.
 */
function web(painter: SignaturePainter, frame: ImpactFrame): void {
  for (const hit of frame.hits) {
    if (hit.marked) {
      handThread(painter, frame, slotOf(bodyOf(frame, hit), "whole"));
      if (hit.interrupted) {
        snapOn(painter, frame, hit);
      }
    } else if (hit.interrupted) {
      if (!frame.reducedMotion) {
        inwardShatter(
          painter,
          slotOf(bodyOf(frame, hit), "whole"),
          handOf(frame, hit),
          easeOut(clamp01(frame.age / WEB_FLY)),
          1 - clamp01((frame.age - WEB_FLY) / WEB_FADE),
          seedOf(frame, hit),
        );
      }
      snapOn(painter, frame, hit);
    }
  }
}

// --- Midnight ---------------------------------------------------------------------

/** Signet of Midnight's seal at the hand: the seal going from glass to night over the cast, a gold rim, a dim glint. */
const NIGHT_SEAL: CastArt = {
  paintGround: none,
  paintAir(painter, frame) {
    if (frame.beat.phase !== "casting") {
      return;
    }
    const night = frame.reducedMotion ? 1 : frame.beat.progress;
    const at = frame.hand;
    painter.fillStyle(ELITE_GOLD, 0.9);
    painter.fillPoints(square(at, SEAL_SIZE), true);
    painter.fillStyle(ARCANE_PLUM, 0.95);
    painter.fillPoints(square(at, SEAL_SIZE * 0.84), true);
    painter.fillStyle(ARCANE_PANE, 0.9 * (1 - night));
    painter.fillPoints(square(at, SEAL_SIZE * 0.7), true);
    painter.fillStyle(NIGHT, 0.95 * night);
    painter.fillPoints(square(at, SEAL_SIZE * 0.7), true);
    painter.fillStyle(NIGHT_EDGE, 0.9);
    painter.fillPoints(square(at, SEAL_SIZE * 0.25 * Math.SQRT2, Math.PI / 4), true);
    painter.fillStyle(ARCANE_GLASS, 0.6);
    painter.fillCircle(at.x - SEAL_SIZE * 0.18, at.y - SEAL_SIZE * 0.18, 0.8);
  },
};

/**
 * The darken over `body`'s head: a night disc blooming with a weary rim,
 * then fading; under reduced motion a cut to night.
 */
function darken(painter: SignaturePainter, frame: ImpactFrame, body: Body): void {
  const head = headOf(body);
  const k = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / DARKEN_BLOOM));
  const alpha = frame.reducedMotion
    ? 1
    : fadeOf(frame) * (1 - clamp01((frame.age - DARKEN_BLOOM) / DARKEN_FADE));
  if (alpha <= 0) {
    return;
  }
  const full = 0.45 * Math.min(body.radius, body.tall) + DARKEN;
  const radius = full * (0.35 + 0.65 * k);
  painter.fillStyle(NIGHT, 0.85 * alpha);
  painter.fillCircle(head.x, head.y, radius);
  painter.lineStyle(1, NIGHT_EDGE, 0.8 * alpha);
  painter.strokePoints(ellipse(head, radius, 1), true);
}

/** The touch: a short dark thread from the hand to `to`, night under a weary rim. */
function touch(painter: SignaturePainter, frame: ImpactFrame, to: Point): void {
  const hand = frame.caster;
  if (hand === undefined) {
    return;
  }
  const { reach, alpha } = threadOf(frame);
  const end = sagged(hand, to, reach);
  painter.lineStyle(2.2, NIGHT_EDGE, 0.6 * alpha);
  painter.lineBetween(hand.x, hand.y, end.x, end.y);
  painter.lineStyle(1.1, NIGHT, 0.95 * alpha);
  painter.lineBetween(hand.x, hand.y, end.x, end.y);
}

/**
 * Signet of Midnight: on the target whose `applied` has Blind, the touch
 * and the darken over its head; the same darken over the Mesmer's when it
 * was blinded too (`casterApplied`).
 */
function midnight(painter: SignaturePainter, frame: ImpactFrame): void {
  const target = targetOf(frame);
  if (target?.applied.includes("blind") === true) {
    const body = bodyOf(frame, target);
    touch(painter, frame, headOf(body));
    darken(painter, frame, body);
  }
  const caster = casterOf(frame);
  if (caster !== undefined && frame.casterApplied.includes("blind")) {
    darken(painter, frame, caster);
  }
}

// --- The eight --------------------------------------------------------------------

/** A move's box: `frame.at` is the first body it touched, and its threads reach twice `area` past it. */
function areaBounds(area: number): (x: number, y: number, radius: number) => Box {
  return (x, y, radius) => {
    const reach = Math.max(radius, 2 * area) + 30;
    return { left: x - reach, top: y - reach - 50, right: x + reach, bottom: y + reach };
  };
}

/** One strike of this board: what it paints over and under the bodies, and the hooks it asks for. */
function mischief(
  paint: (painter: SignaturePainter, frame: ImpactFrame) => void,
  hooks: Partial<
    Pick<ImpactArt, "emptyTarget" | "removalHits" | "hitBounds" | "bounds" | "paintGround">
  > = {},
): ImpactArt {
  const ground = hooks.paintGround;
  return {
    life: () => DRAIN_LIFE,
    bounds: statusBounds,
    casterBounds: drainBounds,
    ...hooks,
    paintGround(painter, frame) {
      if (ground !== undefined && frame.age < DRAIN_LIFE) {
        ground(painter, frame);
      }
    },
    paintAir(painter, frame) {
      if (frame.age < DRAIN_LIFE) {
        paint(painter, frame);
      }
    },
  };
}

const EPIDEMIC_HIT = mischief(spread, {
  paintGround: spreadGround,
  bounds: areaBounds(AREA_ADJACENT),
  emptyTarget: true,
});

const HYPOCHONDRIA_HIT = mischief(gather, {
  paintGround: gatherGround,
  bounds: areaBounds(AREA_IN_THE_AREA),
  emptyTarget: true,
  removalHits: true,
});

/** Mirror: the strip on the target, and the discharge on every far foe that lost the same, no thread. */
const MIRROR_HIT = mischief(
  (painter, frame) => {
    for (const hit of frame.hits) {
      if (hit.targeted) {
        strip(painter, frame, hit);
      } else if (hit.removedEnchantments >= 1) {
        discharge(painter, frame, hit, false);
      }
    }
  },
  { emptyTarget: true, removalHits: true, hitBounds: (at) => statusBounds(at.x, at.y, 0) },
);

/** Lyssa's Balance: the beam riding the thread on every cast, the strip only when one came off. */
const LYSSAS_BALANCE_HIT = mischief(
  (painter, frame) => {
    const target = targetOf(frame);
    if (target !== undefined) {
      strip(painter, frame, target);
      beam(painter, frame, target);
    }
  },
  { emptyTarget: true },
);

/** Signet of Disenchantment: the strip on the target, and the spend when the Mesmer lost its Energy. */
const SIGNET_OF_DISENCHANTMENT_HIT = mischief(
  (painter, frame) => {
    const target = targetOf(frame);
    if (target !== undefined) {
      strip(painter, frame, target);
    }
    const caster = casterOf(frame);
    if (frame.casterLost && caster !== undefined) {
      spend(painter, frame, caster);
    }
  },
  { emptyTarget: true },
);

/**
 * Expel Hexes: up to two panes lifting off each body that lost a hex, the
 * caster's own included; a thread from the hand only to the target.
 */
const EXPEL_HEXES_HIT = mischief(
  (painter, frame) => {
    for (const hit of frame.hits) {
      if (hit.targeted) {
        handThread(painter, frame, slotOf(bodyOf(frame, hit), "whole"));
      }
      if (hit.removedHexes >= 1) {
        paneLift(painter, frame, hit, Math.min(hit.removedHexes, 2));
      }
    }
  },
  { emptyTarget: true, removalHits: true },
);

const WEB_HIT = mischief(web, { emptyTarget: true });

const MIDNIGHT_HIT = mischief(midnight);

/** Epidemic (#5486): the spread, beads out from the target to its adjacent foes. */
export const EPIDEMIC: SkillSignature = capped({ cast: HAND_CAST, impact: EPIDEMIC_HIT });
/** Hypochondria (#5486): the gather, each giver's beads in to the target. */
export const HYPOCHONDRIA: SkillSignature = capped({ cast: HAND_CAST, impact: HYPOCHONDRIA_HIT });
/** Mirror of Disenchantment (#5486): the discharge on the target and on every foe that lost the same. */
export const MIRROR_OF_DISENCHANTMENT: SkillSignature = capped({
  cast: HAND_CAST,
  impact: MIRROR_HIT,
});
/** Lyssa's Balance (#5486): the level beam riding the thread, the discharge when one came off. */
export const LYSSAS_BALANCE: SkillSignature = capped({
  cast: HAND_CAST,
  impact: LYSSAS_BALANCE_HIT,
});
/** Signet of Disenchantment (#5486): the seal, the discharge, and the Mesmer's own motes thrown down. */
export const SIGNET_OF_DISENCHANTMENT: SkillSignature = capped({
  cast: castOf("seal"),
  impact: SIGNET_OF_DISENCHANTMENT_HIT,
});
/** Expel Hexes (#5486, elite): the mend, up to two panes lifting off the slot. */
export const EXPEL_HEXES: SkillSignature = capped({ cast: HAND_CAST, impact: EXPEL_HEXES_HIT });
/** Web of Disruption (#5486): the webbed pane, and its end shattering toward the hand it cut. */
export const WEB_OF_DISRUPTION: SkillSignature = capped({
  cast: HAND_CAST,
  impact: WEB_HIT,
  onBody: hexWorn({ kind: "whole", glyph: WEB }),
});
/** Signet of Midnight (#5486, elite): the seal gone night, the touch, and two heads darkening. */
export const SIGNET_OF_MIDNIGHT: SkillSignature = capped({
  cast: NIGHT_SEAL,
  impact: MIDNIGHT_HIT,
});

export const ARCANE_MISCHIEF_SIGNATURES: SignatureTable = {
  // The no-attribute skills, mischief with what is already on bodies (#5486).
  "mesmer.epidemic": EPIDEMIC,
  "mesmer.hypochondria": HYPOCHONDRIA,
  "mesmer.mirror-of-disenchantment": MIRROR_OF_DISENCHANTMENT,
  "mesmer.lyssas-balance": LYSSAS_BALANCE,
  "mesmer.signet-of-disenchantment": SIGNET_OF_DISENCHANTMENT,
  "mesmer.expel-hexes": EXPEL_HEXES,
  "mesmer.web-of-disruption": WEB_OF_DISRUPTION,
  "mesmer.signet-of-midnight": SIGNET_OF_MIDNIGHT,
};
