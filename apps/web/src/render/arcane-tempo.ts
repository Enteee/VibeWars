/**
 * Fast Casting, the tempo charms, the shock and the copies (#5476,
 * ADR-0070), Mesmer slice 6A of #5273. The study is #5469
 * (`docs/art/5273-arcane-tempo-study.md`). Most of time never reaches the
 * frame: the speed, the recharge and the copies are the owner's bar's. What
 * is left is the status, so one charm point carries every self-buff: the
 * hoop's top, where 5C's lozenge hangs. The two stances draw the hoop under
 * their charm; the other six hang alone.
 *
 * The eight charms are eight silhouettes: the dial, the seal dial, the quick
 * seal, the rebound, the keystone, the echo charm, Arcane Echo's with a mote,
 * and the crown. The dial's hand is the status's time, never a speed. Several
 * charms share the top: a stance's at the centre, the others round it in
 * `worn` order, scaled to stay inside the body's width.
 *
 * The end comes from the snapshot and fades. Three charms light pink first
 * when a use spent them (`spentBy`): Posture, Echo, and Arcane Echo only for
 * a spell. Keystone cut short scatters its pips. The two hexes wear the hex
 * board's pane with a tempo glyph. The pays draw only on real data: the
 * shock on a `knocked` target, the burst on `damage`, the refund on
 * `energyGained`. Mote counts are the art's, never an amount. Nothing
 * reaches r+8 over a body, and under reduced motion each beat holds still.
 */

import { AREA_ADJACENT, findStatusDefinition, getSkill, isSpell } from "@vibewars/game-core";
import { gainOf, threadOf } from "./arcane-drains.js";
import {
  BAND_END,
  BAND_FORM,
  BROKEN_EARLY,
  CHARM_SIZE,
  castOf,
  charmRowOf,
  interrupting,
  paintBand,
  type Extra,
} from "./arcane-interrupts.js";
import { handOf, snapOn } from "./arcane-strikes.js";
import {
  bodyOf,
  feetOf,
  glyphPoint,
  HAND_CAST,
  headOf,
  hexWorn,
  statusBounds,
  type Body,
  type GlyphInk,
} from "./arcane-statuses.js";
import {
  ARCANE_GLASS,
  ARCANE_MOTE,
  ARCANE_PANE,
  ARCANE_PINK,
  ARCANE_PLUM,
  ARCANE_VIOLET,
  along,
  mindThread,
  mote,
  seal,
  sparkle,
} from "./arcane-vocab.js";
import { ELITE_GOLD } from "./elite-moments.js";
import { noise } from "./meteor-shower.js";
import {
  bodyBounds,
  capped,
  clamp01,
  easeOut,
  elapsed,
  holds,
  none,
  spent,
} from "./signature-kit.js";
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

/** The charm: its middle over the charm row, and the slot pitch in a row, u, at its first cut. */
const CHARM_UP = 2.6;
const CHARM_PITCH = 6.4;
/** Half a charm's width, u: what the row keeps inside the body. */
const CHARM_HALF = 2.8;
/** How much of r a row of charms may span either side of the body: three keep their size (#5479). */
const ROW_SPAN = 1.6;
/** The dial: its face and its hand, u. */
const DIAL = 2.4;
const HAND_LONG = 1.9;
/** A lit charm's pink flash round its middle, u, and how much of the end it lasts. */
const FLASH = 3.6;
const FLASH_SHARE = 0.45;
/** How much of the band's form the hoop takes; the charm comes after. */
const HOOP_SHARE = 0.7;
const CHARM_FROM = 0.55;
/** The keystone's pips: five on an arc this far over its middle, u. */
const PIPS = 5;
const PIP_ARC = 3;
/** Keystone cut short: its pips scattered as motes, and how far, u. */
const SCATTER = 3;
const SCATTER_OUT = 6;

/** How long the shock, the burst and the refund play, s. */
const STRIKE_LIFE = 0.6;
/** The shock's ring: its travel out to the adjacent reach, s; the plum echo's share of it. */
const SHOCK_TRAVEL = 0.4;
const ECHO_SHARE = 0.7;
/** The burst's gold ring: its growth, s, and its reach in radii. */
const BURST_GROW = 0.3;
const BURST_REACH = 1.2;
/** How long a cut-nothing flash shows at the hand, s. */
const MISS_FLASH = 0.1;
/** The refund's motes: the art's two. */
const REFUND = 2;
/** The feet ellipse: as deep as it is wide, times this. */
const DEEP = 0.8;

/** What hangs at the charm point: the eight's only difference. */
type Charm =
  "dial" | "seal-dial" | "quick-seal" | "rebound" | "keystone" | "echo" | "arcane-echo" | "crown";

/** How a charm is drawn this frame: its scale, faded, flashed pink, the dial's hand. */
interface CharmLook {
  readonly scale: number;
  readonly alpha: number;
  readonly lit: number;
  /** The hand's angle from straight up, rad. */
  readonly hand: number;
}

/** The six charms that hang alone, as their statuses sort: they share the row by this order. */
const LONE_STATUSES: ReadonlySet<string> = new Set([
  "arcane-echo",
  "echo",
  "keystone-signet",
  "persistence-of-memory",
  "symbolic-celerity",
  "symbols-of-inspiration",
]);

/** Whether `statusId` is a Mesmer stance: its hoop's charm (5C's lozenge, or ours) takes the centre. */
function isHoopStance(statusId: string): boolean {
  return (
    findStatusDefinition(statusId)?.category === "stance" &&
    getSkill(`mesmer.${statusId}`) !== undefined
  );
}

// --- The places -------------------------------------------------------------------

/**
 * Where `frame`'s charm hangs, and its scale: a stance's on the charm row;
 * a lone charm takes its index among the lone ones in `worn`, sorted, so it
 * never reshuffles, slot 0 the centre unless a stance holds it, then right
 * and left in turn. The row is scaled to stay inside the body's width.
 */
function charmAt(frame: OnBodyFrame, stance: boolean): { middle: Point; scale: number } {
  const top = charmRowOf(frame);
  const lone = frame.worn.filter((id) => LONE_STATUSES.has(id));
  const ids = (lone.includes(frame.statusId) ? lone : [...lone, frame.statusId]).sort();
  const centred = frame.worn.some(isHoopStance) || stance;
  const slots = ids.length + (centred ? 1 : 0);
  const reach = Math.ceil((slots - 1) / 2) * CHARM_PITCH + CHARM_HALF;
  const scale = Math.min(CHARM_SIZE, (ROW_SPAN * frame.radius) / reach);
  const slot = stance ? 0 : ids.indexOf(frame.statusId) + (centred ? 1 : 0);
  // 0 the centre, 1 right, 2 left, 3 further right...
  const offset = slot === 0 ? 0 : (slot % 2 === 1 ? 1 : -1) * Math.ceil(slot / 2);
  return {
    middle: { x: top.x + offset * CHARM_PITCH * scale, y: top.y - CHARM_UP * scale },
    scale,
  };
}

/** The point `x`, `y` u from `middle` at `scale`. */
function at(middle: Point, scale: number, x: number, y: number): Point {
  return { x: middle.x + x * scale, y: middle.y + y * scale };
}

/** An upright rectangle `wide` by `tall` round `middle`. */
function rect(middle: Point, wide: number, tall: number): Point[] {
  return [
    { x: middle.x - wide / 2, y: middle.y - tall / 2 },
    { x: middle.x + wide / 2, y: middle.y - tall / 2 },
    { x: middle.x + wide / 2, y: middle.y + tall / 2 },
    { x: middle.x - wide / 2, y: middle.y + tall / 2 },
  ];
}

/** A ring laid flat on the ground round `centre`, `across` wide each side. */
function groundRing(centre: Point, across: number): Point[] {
  return Array.from({ length: 33 }, (_, index) => {
    const angle = (index / 32) * 2 * Math.PI;
    return {
      x: centre.x + Math.cos(angle) * across,
      y: centre.y + Math.sin(angle) * across * DEEP,
    };
  });
}

// --- The charms -------------------------------------------------------------------

/** A glass ring of `radius` u on plum round `middle`: the dial's and the rebound's face. */
function face(painter: SignaturePainter, middle: Point, radius: number, alpha: number): void {
  painter.fillStyle(ARCANE_PLUM, 0.85 * alpha);
  painter.fillCircle(middle.x, middle.y, radius);
  painter.fillStyle(ARCANE_PANE, 0.55 * alpha);
  painter.fillCircle(middle.x, middle.y, radius * 0.72);
  painter.lineStyle(0.5 * (radius / DIAL), ARCANE_GLASS, 0.95 * alpha);
  painter.strokeCircle(middle.x, middle.y, radius * 0.82);
}

/** The dial's pink hand from `middle`, `look.hand` round from straight up. */
function hand(painter: SignaturePainter, middle: Point, look: CharmLook): void {
  const tip = {
    x: middle.x + Math.sin(look.hand) * HAND_LONG * look.scale,
    y: middle.y - Math.cos(look.hand) * HAND_LONG * look.scale,
  };
  painter.lineStyle(0.6 * look.scale, ARCANE_PINK, 0.95 * look.alpha);
  painter.lineBetween(middle.x, middle.y, tip.x, tip.y);
  painter.fillStyle(ARCANE_GLASS, 0.95 * look.alpha);
  painter.fillCircle(middle.x, middle.y, 0.4 * look.scale);
}

/** A small pane round `middle`, `wide` by `tall` u: plum edge, glass inside. */
function pane(
  painter: SignaturePainter,
  middle: Point,
  scale: number,
  alpha: number,
  edge = ARCANE_PLUM,
): void {
  painter.fillStyle(edge, 0.9 * alpha);
  painter.fillPoints(rect(middle, 3.6 * scale, 4.4 * scale), true);
  painter.fillStyle(ARCANE_PANE, 0.9 * alpha);
  painter.fillPoints(rect(middle, 2.7 * scale, 3.5 * scale), true);
  painter.fillStyle(ARCANE_GLASS, 0.8 * alpha);
  painter.fillPoints(rect(middle, 1.4 * scale, 2 * scale), true);
}

/** The keystone: a gold seal and its five pips in an arc over it. */
function keystone(painter: SignaturePainter, middle: Point, look: CharmLook, pips: boolean): void {
  const { scale, alpha } = look;
  painter.fillStyle(ARCANE_PLUM, 0.9 * alpha);
  painter.fillPoints(rect(middle, 3.6 * scale, 3.6 * scale), true);
  painter.fillStyle(ELITE_GOLD, 0.95 * alpha);
  painter.fillPoints(rect(middle, 2.7 * scale, 2.7 * scale), true);
  painter.fillStyle(ARCANE_VIOLET, 0.95 * alpha);
  painter.fillPoints(rect(middle, 0.9 * scale, 0.9 * scale), true);
  if (!pips) {
    return;
  }
  for (let index = 0; index < PIPS; index += 1) {
    const angle = -Math.PI * (0.85 - (0.7 * index) / (PIPS - 1));
    const pip = at(middle, scale, Math.cos(angle) * PIP_ARC, Math.sin(angle) * PIP_ARC);
    painter.fillStyle(ELITE_GOLD, 0.95 * alpha);
    painter.fillCircle(pip.x, pip.y, 0.5 * scale);
  }
}

/** `charm` at `middle`, as `look` says; Keystone's pips gone once scattered. */
function paintCharm(
  painter: SignaturePainter,
  middle: Point,
  charm: Charm,
  look: CharmLook,
  pips = true,
): void {
  const { scale, alpha } = look;
  if (alpha <= 0) {
    return;
  }
  if (look.lit > 0) {
    painter.fillStyle(ARCANE_PINK, 0.45 * look.lit * alpha);
    painter.fillCircle(middle.x, middle.y, FLASH * scale);
  }
  switch (charm) {
    case "dial":
      face(painter, middle, DIAL * scale, alpha);
      hand(painter, middle, look);
      return;
    case "seal-dial":
      seal(painter, middle, 4.4 * scale, alpha);
      hand(painter, middle, look);
      return;
    case "quick-seal": {
      seal(painter, at(middle, scale, -0.7, 0), 3.8 * scale, alpha);
      painter.lineStyle(0.55 * scale, ARCANE_PINK, 0.95 * alpha);
      for (const [y, long] of [
        [-0.8, 1.4],
        [0.7, 1],
      ] as const) {
        const from = at(middle, scale, 1.7, y);
        painter.lineBetween(from.x, from.y, from.x + long * scale, from.y);
      }
      return;
    }
    case "rebound": {
      face(painter, middle, DIAL * scale, alpha);
      const jag = [
        at(middle, scale, -1.1, -0.5),
        at(middle, scale, -0.2, 0.6),
        at(middle, scale, 0.3, -0.6),
        at(middle, scale, 1.1, 0.5),
      ];
      painter.lineStyle(0.6 * scale, ARCANE_PINK, 0.95 * alpha);
      painter.strokePoints(jag, false);
      return;
    }
    case "keystone":
      keystone(painter, middle, look, pips);
      return;
    case "echo":
    case "arcane-echo": {
      // The ghost behind, up and right; the front pane over it.
      pane(painter, at(middle, scale, 0.9, -0.7), scale, 0.4 * alpha);
      const front = at(middle, scale, -0.5, 0.3);
      pane(painter, front, scale, alpha);
      if (charm === "arcane-echo") {
        painter.fillStyle(ARCANE_PLUM, 0.9 * alpha);
        painter.fillPoints(rect(front, 1.5 * scale, 1.5 * scale), true);
        painter.fillStyle(ARCANE_MOTE, 0.95 * alpha);
        painter.fillPoints(rect(front, 0.9 * scale, 0.9 * scale), true);
      }
      return;
    }
    case "crown":
      pane(painter, middle, scale, alpha, ELITE_GOLD);
      painter.fillStyle(ARCANE_PLUM, 0.95 * alpha);
      painter.fillCircle(middle.x, middle.y, 0.75 * scale);
  }
}

/** Keystone's pips scattered as three motes off its arc, `k` of their flight. */
function scatter(
  painter: SignaturePainter,
  middle: Point,
  scale: number,
  k: number,
  alpha: number,
): void {
  for (let index = 0; index < SCATTER; index += 1) {
    const angle = -Math.PI * (0.8 - (0.6 * index) / (SCATTER - 1));
    const out = PIP_ARC + SCATTER_OUT * k;
    mote(
      painter,
      at(middle, scale, Math.cos(angle) * out, Math.sin(angle) * PIP_ARC + 2.5 * k * k),
      alpha,
    );
  }
}

// --- The worn charm ---------------------------------------------------------------

/** One tempo status's charm: what hangs, whether a hoop is under it, and what lights its end. */
interface Worn {
  readonly charm: Charm;
  /** A stance's hoop under the charm, at the centre. */
  readonly stance: boolean;
  /** Whether a use that spent it lights it: given the skill that did. */
  readonly lights?: (skillId: string) => boolean;
}

/** The dial's hand in `frame`: once round with the status's time, straight up under reduced motion. */
function handOfTime(frame: OnBodyFrame): number {
  return 2 * Math.PI * spent(frame);
}

/**
 * A tempo charm worn (#5476): grown over the band's form at the charm point,
 * a stance's hoop under it. It ends from the snapshot and fades; spent by a
 * use it lights, a pink flash at the charm first; Keystone cut short
 * scatters its pips. Under reduced motion nothing lights.
 */
function charmed(worn: Worn): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const grown = frame.reducedMotion ? 1 : clamp01(elapsed(frame) / BAND_FORM);
      if (worn.stance) {
        paintBand(painter, frame, easeOut(clamp01(grown / HOOP_SHARE)), 1, false);
      }
      const { middle, scale } = charmAt(frame, worn.stance);
      const alpha = worn.stance ? clamp01((grown - CHARM_FROM) / (1 - CHARM_FROM)) : grown;
      paintCharm(painter, middle, worn.charm, {
        scale: scale * (worn.stance ? 1 : 0.4 + 0.6 * easeOut(grown)),
        alpha,
        lit: 0,
        hand: handOfTime(frame),
      });
    },
    bounds: bodyBounds(1.4, 8),
    end: {
      seconds: BAND_END,
      paint(painter, frame, t) {
        const alpha = 1 - t;
        if (worn.stance) {
          paintBand(painter, frame, 1, alpha, false);
        }
        const { middle, scale } = charmAt(frame, worn.stance);
        const spentBy = frame.spentBy;
        const lit =
          !frame.reducedMotion && spentBy !== null && worn.lights?.(spentBy) === true
            ? 1 - clamp01(t / FLASH_SHARE)
            : 0;
        const scatters = worn.charm === "keystone" && endedEarly(frame);
        paintCharm(
          painter,
          middle,
          worn.charm,
          { scale, alpha, lit, hand: handOfTime(frame) },
          !scatters,
        );
        if (scatters) {
          scatter(painter, middle, scale, frame.reducedMotion ? 0.5 : easeOut(t), alpha);
        }
      },
    },
  };
}

/** Whether `frame`'s status left well before its end: cut short. */
function endedEarly(frame: OnBodyFrame): boolean {
  return frame.endsAt === null || frame.endsAt - frame.clock > BROKEN_EARLY;
}

/** Any skill's use: what spends Posture's signet promise and Echo. */
function anyUse(): boolean {
  return true;
}

/** Whether `skillId` is a spell: the only use Arcane Echo copies. */
function isSpellId(skillId: string): boolean {
  const skill = getSkill(skillId);
  return skill !== undefined && isSpell(skill.type);
}

// --- The glyphs -------------------------------------------------------------------

/** A glyph's sheet round `middle`, `wide` by `tall` glyph units: plum round a glass core. */
function glyphSheet(
  painter: SignaturePainter,
  middle: Point,
  scale: number,
  wide: number,
  tall: number,
  alpha: number,
): void {
  painter.fillStyle(ARCANE_PLUM, 0.9 * alpha);
  painter.fillPoints(rect(middle, wide * scale, tall * scale), true);
  painter.fillStyle(ARCANE_GLASS, 0.9 * alpha);
  painter.fillPoints(rect(middle, wide * 0.45 * scale, (tall - wide * 0.55) * scale), true);
}

/** Stolen Speed's glyph: a short sheet and a longer one beside it, a cast taking twice as long. */
const SLOW: GlyphInk = (painter, middle, scale, alpha) => {
  glyphSheet(painter, glyphPoint(middle, scale, -1, 0.9), scale, 1.3, 1.9, alpha);
  glyphSheet(painter, glyphPoint(middle, scale, 1, 0), scale, 1.3, 3.8, alpha);
};

/** Arcane Languor's glyph: a mote under a plum lid, the ceiling lowered over it. */
const LANGUOR: GlyphInk = (painter, middle, scale, alpha) => {
  const lid = [-1.8, -0.9, 0, 0.9, 1.8].map((x) =>
    glyphPoint(middle, scale, x, -0.6 - 0.35 * (1 - (x / 1.8) ** 2)),
  );
  painter.lineStyle(0.9 * scale, ARCANE_PLUM, 0.95 * alpha);
  painter.strokePoints(lid, false);
  const dot = glyphPoint(middle, scale, 0, 1.2);
  painter.fillStyle(ARCANE_PLUM, 0.9 * alpha);
  painter.fillPoints(rect(dot, 1.4 * scale, 1.4 * scale), true);
  painter.fillStyle(ARCANE_MOTE, 0.95 * alpha);
  painter.fillPoints(rect(dot, 0.8 * scale, 0.8 * scale), true);
};

// --- The pays ---------------------------------------------------------------------

/** How a strike's ring fades: whole while it travels, gone by the strike's end; half, held, under reduced motion. */
function ringFade(frame: ImpactFrame, travel: number): number {
  if (frame.reducedMotion) {
    return 0.5;
  }
  return 1 - clamp01((frame.age - travel) / (STRIKE_LIFE - travel));
}

/** A ground ring: wide plum under, `colour` over. */
function strokeRing(
  painter: SignaturePainter,
  points: readonly Point[],
  colour: number,
  alpha: number,
): void {
  if (alpha <= 0) {
    return;
  }
  painter.lineStyle(2.4, ARCANE_PLUM, 0.45 * alpha);
  painter.strokePoints(points, true);
  painter.lineStyle(1.1, colour, 0.95 * alpha);
  painter.strokePoints(points, true);
}

/**
 * Psychic Instability's shock: on the targeted hit that was knocked down,
 * the thread to its hand and the snap there, and a pink ground ring thrown
 * from its feet out to the adjacent reach, a plum echo inside it. A swing
 * it cut (no `knocked`) and a failed cast (no hit) draw nothing; a cast
 * that cut nothing has the family's miss flash.
 */
const SHOCK: ImpactArt = {
  life: () => STRIKE_LIFE,
  paintGround(painter, frame) {
    const hit = frame.hits.find((each) => each.targeted && each.knocked);
    if (hit === undefined) {
      return;
    }
    const feet = feetOf(bodyOf(frame, hit));
    const k = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / SHOCK_TRAVEL));
    const alpha = ringFade(frame, SHOCK_TRAVEL);
    strokeRing(painter, groundRing(feet, AREA_ADJACENT * k), ARCANE_PINK, alpha);
    strokeRing(painter, groundRing(feet, AREA_ADJACENT * k * ECHO_SHARE), ARCANE_PLUM, 0.7 * alpha);
  },
  paintAir(painter, frame) {
    const hit = frame.hits.find((each) => each.targeted && each.knocked);
    if (hit === undefined) {
      // A cast that cut nothing gets the family's miss flash at each hand.
      for (const each of frame.hits) {
        if (!each.interrupted && (frame.reducedMotion || frame.age < MISS_FLASH)) {
          sparkle(painter, handOf(frame, each), 2.2, 0.5);
        }
      }
      return;
    }
    if (frame.caster !== undefined) {
      const { reach, alpha } = threadOf(frame);
      mindThread(painter, frame.caster, handOf(frame, hit), reach, alpha);
    }
    snapOn(painter, frame, hit);
  },
  bounds: statusBounds,
};

/**
 * Keystone's burst: each later signet's own message under its id. On every
 * hit that took damage, a gold ground ring grows from its feet and fades,
 * the snap at its hand when it cut a cast, a faint sparkle when not. Its
 * cast message, the marked caster with no damage, draws nothing.
 */
const BURST: ImpactArt = {
  life: () => STRIKE_LIFE,
  paintGround(painter, frame) {
    const k = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / BURST_GROW));
    const alpha = ringFade(frame, BURST_GROW);
    for (const hit of frame.hits) {
      if (hit.damage < 1) {
        continue;
      }
      const body = bodyOf(frame, hit);
      strokeRing(
        painter,
        groundRing(feetOf(body), body.radius * BURST_REACH * k),
        ELITE_GOLD,
        alpha,
      );
    }
  },
  paintAir(painter, frame) {
    for (const hit of frame.hits) {
      if (hit.damage < 1) {
        continue;
      }
      if (hit.interrupted) {
        snapOn(painter, frame, hit);
      } else if (frame.reducedMotion || frame.age < MISS_FLASH) {
        sparkle(painter, handOf(frame, hit), 2.2, 0.5);
      }
    }
  },
  bounds: statusBounds,
};

/** The lilac glow at a head as motes land in it, `share` of them home. */
function glow(painter: SignaturePainter, head: Point, share: number, alpha: number): void {
  if (share <= 0) {
    return;
  }
  painter.fillStyle(ARCANE_MOTE, 0.45 * alpha * share);
  painter.fillCircle(head.x, head.y, 3);
}

/**
 * Power Return's refund, on the hit it cut that gained Energy: two motes
 * from the foe's hand into its own head on board A's gain timing, the glow
 * there as they land. Under reduced motion they stand at the head.
 */
const refund: Extra = (painter, frame, hit, still) => {
  if (!hit.interrupted || !hit.energyGained) {
    return;
  }
  const body: Body = bodyOf(frame, hit);
  const head = headOf(body);
  if (still) {
    for (let index = 0; index < REFUND; index += 1) {
      mote(painter, { x: head.x + (index === 0 ? -1.6 : 1.6), y: head.y }, 0.8);
    }
    return;
  }
  const from = handOf(frame, hit);
  let home = 0;
  for (let index = 0; index < REFUND; index += 1) {
    const q = gainOf(frame, index, REFUND);
    if (q >= 1) {
      home += 1;
    } else if (q > 0) {
      const way = along(from, head, q);
      mote(painter, { x: way.x + (noise(frame.seed, 1500 + index) - 0.5) * 2, y: way.y }, 1);
    }
  }
  glow(painter, head, home / REFUND, 1);
};

// --- The thirteen -----------------------------------------------------------------

const SEAL_CAST = castOf("seal");

export const MANTRA_OF_RECOVERY: SkillSignature = {
  onBody: charmed({ charm: "dial", stance: true }),
};

export const SYMBOLIC_POSTURE: SkillSignature = {
  onBody: charmed({ charm: "seal-dial", stance: true, lights: anyUse }),
};

export const SYMBOLIC_CELERITY: SkillSignature = {
  cast: HAND_CAST,
  onBody: charmed({ charm: "quick-seal", stance: false }),
};

export const PERSISTENCE_OF_MEMORY: SkillSignature = {
  cast: HAND_CAST,
  onBody: charmed({ charm: "rebound", stance: false }),
};

export const KEYSTONE_SIGNET: SkillSignature = capped({
  cast: SEAL_CAST,
  onBody: charmed({ charm: "keystone", stance: false }),
  impact: BURST,
});

export const PSYCHIC_INSTABILITY: SkillSignature = capped({
  cast: HAND_CAST,
  impact: SHOCK,
});

export const POWER_RETURN: SkillSignature = capped({
  cast: HAND_CAST,
  impact: interrupting({ thread: true, extra: refund }),
});

export const STOLEN_SPEED: SkillSignature = {
  cast: HAND_CAST,
  onBody: hexWorn({ kind: "whole", glyph: SLOW, gold: "elite" }),
};

export const ARCANE_LANGUOR: SkillSignature = {
  cast: HAND_CAST,
  onBody: hexWorn({ kind: "whole", glyph: LANGUOR, gold: "elite" }),
};

export const ECHO: SkillSignature = {
  cast: HAND_CAST,
  onBody: charmed({ charm: "echo", stance: false, lights: anyUse }),
};

export const ARCANE_ECHO: SkillSignature = {
  cast: HAND_CAST,
  onBody: charmed({ charm: "arcane-echo", stance: false, lights: isSpellId }),
};

export const ARCANE_MIMICRY: SkillSignature = { cast: HAND_CAST };

export const SYMBOLS_OF_INSPIRATION: SkillSignature = {
  cast: HAND_CAST,
  onBody: charmed({ charm: "crown", stance: false }),
};

export const ARCANE_TEMPO_SIGNATURES: SignatureTable = {
  // Fast Casting: the tempo charms, the shock and the copies (#5476).
  "mesmer.mantra-of-recovery": MANTRA_OF_RECOVERY,
  "mesmer.symbolic-posture": SYMBOLIC_POSTURE,
  "mesmer.symbolic-celerity": SYMBOLIC_CELERITY,
  "mesmer.persistence-of-memory": PERSISTENCE_OF_MEMORY,
  "mesmer.keystone-signet": KEYSTONE_SIGNET,
  "mesmer.psychic-instability": PSYCHIC_INSTABILITY,
  "mesmer.power-return": POWER_RETURN,
  "mesmer.stolen-speed": STOLEN_SPEED,
  "mesmer.arcane-languor": ARCANE_LANGUOR,
  "mesmer.echo": ECHO,
  "mesmer.arcane-echo": ARCANE_ECHO,
  "mesmer.arcane-mimicry": ARCANE_MIMICRY,
  "mesmer.symbols-of-inspiration": SYMBOLS_OF_INSPIRATION,
};
