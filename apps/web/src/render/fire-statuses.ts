/**
 * Fire Magic's hexes, enchantments and glyph (#5283, ADR-0070), slice 3
 * of #5273: a look per status on the body that carries it, small enough
 * to read in a crowded 8v8 fight, and the strikes that apply or end them.
 * The category ring stays the read of "hexed" or "enchanted"; these sit
 * inside it at the feet, and on the body under its bars.
 *
 * A mark round a body is split in two: its back half paints under the
 * figure, its front half over it, so a chain or an orbit wraps the body.
 * Under reduced motion each holds a still frame, as at `startedAt`: no
 * orbit, no trail, no ramp.
 */

import { AREA_NEARBY, RANGE_MELEE } from "@vibewars/game-core";

import {
  ageOf,
  boundsAround,
  capped,
  clamp01,
  easeOut,
  EMBER,
  FIRE,
  flicker,
  GOLD,
  PALE,
  paintBurst,
  paintEmbers,
  paintRing,
  paintTongue,
  SMOKE,
  SOOT,
  WHITE,
} from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import { noise } from "./meteor-shower.js";
import type {
  ImpactFrame,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";

/** The adjacent radius, world px: game-core's `AREA_ADJACENT`, a melee reach. */
const ADJACENT = RANGE_MELEE;
/** How flat a circle on the ground is drawn: the camera's tilt. */
const FLAT = 0.5;
/** The share of a body's radius a mark at its feet keeps to: inside the category ring. */
const FEET_SHARE = 0.85;

/** Whether `frame`'s status still holds: none past its end. */
function holds(frame: OnBodyFrame): boolean {
  return frame.endsAt === null || frame.clock < frame.endsAt;
}

/** Seconds since the status was applied, for its motion: 0, held, under reduced motion. */
function elapsed(frame: OnBodyFrame): number {
  return frame.reducedMotion ? 0 : frame.clock - (frame.startedAt ?? frame.clock);
}

/** The share of its time gone, 0..1: 0 under reduced motion and for a status with no end. */
function spent(frame: OnBodyFrame): number {
  const { startedAt, endsAt } = frame;
  if (frame.reducedMotion || startedAt === null || endsAt === null || endsAt <= startedAt) {
    return 0;
  }
  return clamp01((frame.clock - startedAt) / (endsAt - startedAt));
}

/** A point `radius` round `at` at `angle`, flattened, `lift` px up. */
function around(at: Point, radius: number, angle: number, lift: number): Point {
  return { x: at.x + Math.cos(angle) * radius, y: at.y + Math.sin(angle) * radius * FLAT - lift };
}

/** Whether a point at `angle` round a body lies behind it: the far half, up the screen. */
function behind(angle: number): boolean {
  return Math.sin(angle) < 0;
}

/** A body's box: its radius round, from its head down to its feet, and `reach` past. */
function bodyBounds(reach: number): (x: number, y: number, tall: number) => Box {
  return (x, y, tall) => ({
    left: x - reach,
    top: y - tall - reach,
    right: x + reach,
    bottom: y + reach,
  });
}

/** A look that paints nothing on this layer. */
function none(): void {
  // Its look is all on the other layer.
}

/** A small fire rune at `at`, `size` px: a diamond with a hot heart and a bar through it. */
function paintRune(painter: SignaturePainter, at: Point, size: number, alpha: number): void {
  const { x, y } = at;
  const diamond = [
    { x, y: y - size },
    { x: x + size * 0.7, y },
    { x, y: y + size },
    { x: x - size * 0.7, y },
  ];
  painter.fillStyle(SOOT, 0.6 * alpha);
  painter.fillPoints(diamond, true);
  painter.lineStyle(1.5, FIRE, 0.95 * alpha);
  painter.strokePoints(diamond, true);
  painter.lineStyle(1.2, GOLD, alpha);
  painter.lineBetween(x - size * 0.4, y, x + size * 0.4, y);
  painter.fillStyle(PALE, alpha);
  painter.fillCircle(x, y - size * 0.35, size * 0.22);
}

// --- Mark of Rodgort ----------------------------------------------------

/** The rune's size and how far over the head it hovers, world px. */
const RODGORT_RUNE = 4;
const RODGORT_HOVER = 6;
/** How long the brand on each hexed foe plays, s (the card's 0.3 s). */
const RODGORT_BRAND_SECONDS = 0.3;

export const MARK_OF_RODGORT: SkillSignature = capped({
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // Smouldering over the head, pulsing steadily: the snapshot does not say when fire lands.
      const pulse = 0.7 + 0.3 * Math.sin(flicker(elapsed(frame), frame.reducedMotion, 4));
      const at = { x: frame.at.x, y: frame.at.y - frame.tall - RODGORT_HOVER };
      painter.fillStyle(FIRE, 0.25 * pulse);
      painter.fillCircle(at.x, at.y, RODGORT_RUNE * 1.8);
      paintRune(painter, at, RODGORT_RUNE, pulse);
    },
    bounds: bodyBounds(RODGORT_RUNE * 2 + RODGORT_HOVER),
  },
  impact: {
    life: () => RODGORT_BRAND_SECONDS,
    paintGround(painter, frame) {
      // The glyph brands the ground under each hexed foe, flaring and fading.
      const t = ageOf(frame) / RODGORT_BRAND_SECONDS;
      for (const hit of frame.hits) {
        paintRing(painter, hit.at, 4, 14, t, FIRE);
      }
    },
    paintAir(painter, frame) {
      const t = clamp01(ageOf(frame) / RODGORT_BRAND_SECONDS);
      for (const hit of frame.hits) {
        const at = { x: hit.at.x, y: hit.at.y - hit.tall - RODGORT_HOVER };
        paintRune(painter, at, RODGORT_RUNE * (1.8 - 0.8 * easeOut(t)), 1 - t * t);
      }
    },
    bounds: boundsAround,
  },
});

// --- Incendiary Bonds ---------------------------------------------------

/** The chains: how many round the body, beads on each, and their heights as shares of it. */
const BOND_LIFTS = [0.3, 0.55, 0.8] as const;
const BOND_BEADS = 10;
/** How far out the chains coil as applied, and as they snap, in body radii. */
const BOND_LOOSE = 1.35;
const BOND_TIGHT = 0.8;
/** The blast as the chains snap, s. */
const BOND_BLAST_SECONDS = 0.5;

/** The chains' beads `share` 0..1 tight, on the half `back` or front of the body. */
function paintBonds(painter: SignaturePainter, frame: OnBodyFrame, back: boolean): void {
  if (!holds(frame)) {
    return;
  }
  // Tighter and hotter as the end nears; full-tight, still, with no end or under reduced motion.
  const share = frame.reducedMotion || frame.endsAt === null ? 1 : spent(frame);
  const radius = frame.radius * (BOND_LOOSE + (BOND_TIGHT - BOND_LOOSE) * share);
  const turn = elapsed(frame) * (1 + 2 * share);
  const colour = share < 0.5 ? EMBER : share < 0.85 ? FIRE : GOLD;
  for (const [chain, lift] of BOND_LIFTS.entries()) {
    for (let bead = 0; bead < BOND_BEADS; bead += 1) {
      const angle = turn * (chain % 2 === 0 ? 1 : -1) + (2 * Math.PI * bead) / BOND_BEADS + chain;
      if (behind(angle) !== back) {
        continue;
      }
      const at = around(frame.at, radius, angle, frame.tall * lift);
      painter.fillStyle(colour, back ? 0.6 : 0.95);
      painter.fillCircle(at.x, at.y, 1.6);
      if (share >= 0.85 && !back) {
        painter.fillStyle(PALE, 0.8);
        painter.fillCircle(at.x, at.y, 0.8);
      }
    }
  }
}

export const INCENDIARY_BONDS: SkillSignature = capped({
  onBody: {
    paintUnder(painter, frame) {
      paintBonds(painter, frame, true);
    },
    paintOver(painter, frame) {
      paintBonds(painter, frame, false);
    },
    bounds: bodyBounds(24),
  },
  impact: {
    // The blast only: the hex going on strikes no one.
    life: (frame) => (frame.hits.some((hit) => hit.damage > 0) ? BOND_BLAST_SECONDS : 0),
    paintGround(painter, frame) {
      const t = ageOf(frame) / BOND_BLAST_SECONDS;
      paintBurst(painter, frame.at, AREA_NEARBY, t, [EMBER, FIRE, GOLD, PALE], 0.5);
      paintRing(painter, frame.at, 12, AREA_NEARBY, t, GOLD);
    },
    paintAir(painter, frame) {
      // The snapped links fly out from the bearer.
      const t = clamp01(ageOf(frame) / BOND_BLAST_SECONDS);
      for (let link = 0; link < 12; link += 1) {
        const angle = (2 * Math.PI * link) / 12 + noise(frame.seed, link);
        const at = around(frame.at, 10 + 50 * easeOut(t), angle, 20 * (1 - t));
        painter.fillStyle(GOLD, 1 - t);
        painter.fillCircle(at.x, at.y, 2);
      }
    },
    bounds: (x, y, radius) => boundsAround(x, y, Math.max(radius, AREA_NEARBY)),
  },
});

// --- Smoldering Embers --------------------------------------------------

const EMBERS_AT_FEET = 8;
const EMBERS_BURST_SECONDS = 0.6;
const WISPS = 3;
/** How high a soot wisp rises before it is gone, as a share of the body. */
const WISP_RISE = 0.7;

export const SMOLDERING_EMBERS: SkillSignature = capped({
  impact: {
    life: () => EMBERS_BURST_SECONDS,
    paintGround(painter, frame) {
      const t = ageOf(frame) / EMBERS_BURST_SECONDS;
      for (const hit of frame.hits) {
        paintBurst(painter, hit.at, 14, t, [SMOKE, EMBER, FIRE, GOLD], 0.7);
      }
    },
    paintAir(painter, frame) {
      const t = clamp01(ageOf(frame) / EMBERS_BURST_SECONDS);
      for (const hit of frame.hits) {
        paintEmbers(painter, { x: hit.at.x, y: hit.at.y - hit.tall * 0.5 }, 12, 8, t, frame.seed);
      }
    },
    bounds: boundsAround,
  },
  onBody: {
    paintUnder(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // Embers smouldering in a ring at the feet, each glowing on its own beat; a lit rim on dark floors.
      const radius = frame.radius * FEET_SHARE;
      const time = elapsed(frame);
      for (let ember = 0; ember < EMBERS_AT_FEET; ember += 1) {
        const angle = (2 * Math.PI * ember) / EMBERS_AT_FEET + noise(frame.seed, ember) * 0.4;
        const at = around(frame.at, radius, angle, 0);
        const glow = 0.6 + 0.4 * Math.sin(flicker(time, frame.reducedMotion, 5) + ember * 1.9);
        painter.fillStyle(SOOT, 0.5);
        painter.fillCircle(at.x, at.y, 2.4);
        painter.fillStyle(ember % 2 === 0 ? GOLD : EMBER, glow);
        painter.fillCircle(at.x, at.y, 1.5);
      }
    },
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // Thin soot wisps rising from the ring, each fading as it climbs.
      const time = elapsed(frame);
      for (let wisp = 0; wisp < WISPS; wisp += 1) {
        const t = frame.reducedMotion ? 0.4 : (time * 0.8 + wisp / WISPS) % 1;
        const angle = (2 * Math.PI * wisp) / WISPS + 0.5;
        const foot = around(frame.at, frame.radius * FEET_SHARE, angle, 0);
        const rise = frame.tall * WISP_RISE * t;
        const sway = 3 * Math.sin(t * 6 + wisp);
        painter.lineStyle(1.4, SMOKE, 0.7 * (1 - t));
        painter.lineBetween(foot.x, foot.y - rise, foot.x + sway, foot.y - rise - 6);
      }
    },
    bounds: bodyBounds(18),
  },
});

// --- Elemental Flame ----------------------------------------------------

/** Where the hands are, as shares of the body: out to its sides, at its waist. */
const HAND_SIDE = 0.95;
const HAND_LIFT = 0.45;

export const ELEMENTAL_FLAME: SkillSignature = {
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // A small, calm flame in each hand: armed, not burning.
      const phase = flicker(elapsed(frame), frame.reducedMotion, 3);
      for (const side of [-1, 1]) {
        const hand = {
          x: frame.at.x + side * frame.radius * HAND_SIDE,
          y: frame.at.y - frame.tall * HAND_LIFT,
        };
        paintTongue(painter, hand, 6 + Math.sin(phase + side), 1.8, 0.95, 0.6 * Math.sin(phase));
        painter.fillStyle(PALE, 0.9);
        painter.fillCircle(hand.x, hand.y - 1, 0.9);
      }
    },
    bounds: bodyBounds(20),
  },
};

// --- Burning Speed ------------------------------------------------------

const TRAIL_TONGUES = 4;
/** How far behind the feet each tongue stands, world px. */
const TRAIL_STEP = 7;
const SPLASH_SECONDS = 0.5;

export const BURNING_SPEED: SkillSignature = capped({
  onBody: {
    paintUnder(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const phase = flicker(elapsed(frame), frame.reducedMotion, 12);
      // Still, or under reduced motion: two low licks at the heels, no trail.
      const back = frame.moving === undefined || frame.reducedMotion ? undefined : frame.moving;
      if (back === undefined) {
        for (const side of [-1, 1]) {
          const heel = { x: frame.at.x + side * 4, y: frame.at.y + 2 };
          paintTongue(painter, heel, 5, 1.6, 0.6, 0);
        }
        return;
      }
      // A streaming flame trail behind the feet, lower and fainter down its length.
      for (let tongue = 0; tongue < TRAIL_TONGUES; tongue += 1) {
        const out = TRAIL_STEP * (tongue + 0.6);
        const base = { x: frame.at.x - back.x * out, y: frame.at.y - back.y * out * FLAT };
        const fade = 1 - tongue / TRAIL_TONGUES;
        paintTongue(
          painter,
          base,
          9 * fade + 2 * Math.sin(phase + tongue),
          2.4 * fade,
          fade,
          -back.x * 3,
        );
      }
    },
    paintOver: none,
    bounds: bodyBounds(TRAIL_STEP * TRAIL_TONGUES + 12),
  },
  impact: {
    // The ring as it ends, on the foes it sets alight; the cast itself, on the caster alone, plays none.
    life: (frame) => (endSplash(frame) ? SPLASH_SECONDS : 0),
    paintGround(painter, frame) {
      const t = ageOf(frame) / SPLASH_SECONDS;
      const at = frame.caster ?? frame.at;
      paintRing(painter, at, ADJACENT * 0.5, ADJACENT, t, FIRE);
      const tongues = 14;
      for (let tongue = 0; tongue < tongues; tongue += 1) {
        const angle = (2 * Math.PI * tongue) / tongues;
        const base = around(at, ADJACENT * (0.6 + 0.4 * easeOut(clamp01(t))), angle, 0);
        paintTongue(painter, base, 10 * (1 - t), 2.2, 1 - t);
      }
    },
    paintAir: none,
    bounds: (x, y, radius) => boundsAround(x, y, Math.max(radius, ADJACENT)),
  },
});

/** Whether a Burning Speed strike is its end: a foe set alight, not the caster's own Burning. */
function endSplash(frame: ImpactFrame): boolean {
  const caster = frame.caster;
  return frame.hits.some((hit) => hit.burned && !(hit.at.x === caster?.x && hit.at.y === caster.y));
}

// --- Flame Djinn's Haste ------------------------------------------------

const DJINN_SECONDS = 0.5;
const DJINN_TONGUES = 10;
const WISP_MOTES = 3;
/** How high the wisp circles the legs, as a share of the body. */
const WISP_LIFT = 0.15;

export const FLAME_DJINNS_HASTE: SkillSignature = capped({
  impact: {
    life: () => DJINN_SECONDS,
    paintGround(painter, frame) {
      const t = ageOf(frame) / DJINN_SECONDS;
      paintRing(painter, frame.caster ?? frame.at, 8, ADJACENT, t, GOLD);
    },
    paintAir(painter, frame) {
      // A flare whipping once round the caster, tail fading behind its head.
      const t = clamp01(ageOf(frame) / DJINN_SECONDS);
      const at = frame.caster ?? frame.at;
      const head = 2 * Math.PI * easeOut(t);
      for (let tongue = 0; tongue < DJINN_TONGUES; tongue += 1) {
        const angle = head - tongue * 0.22;
        const base = around(at, ADJACENT * 0.8, angle, 6);
        const fade = (1 - tongue / DJINN_TONGUES) * (1 - t);
        paintTongue(painter, base, 12 * fade + 3, 2.4, fade, Math.cos(angle) * 3);
      }
    },
    bounds: (x, y, radius) => boundsAround(x, y, Math.max(radius, ADJACENT)),
  },
  onBody: {
    paintUnder(painter, frame) {
      paintWisp(painter, frame, true);
    },
    paintOver(painter, frame) {
      paintWisp(painter, frame, false);
    },
    bounds: bodyBounds(22),
  },
});

/** The low flame wisp circling the legs, on the half `back` or front of the body. */
function paintWisp(painter: SignaturePainter, frame: OnBodyFrame, back: boolean): void {
  if (!holds(frame)) {
    return;
  }
  const turn = elapsed(frame) * 4;
  const radius = frame.radius * 1.05;
  for (let mote = 0; mote < WISP_MOTES * 3; mote += 1) {
    const lead = Math.floor(mote / 3);
    const tail = mote % 3;
    const angle = turn + (2 * Math.PI * lead) / WISP_MOTES - tail * 0.3;
    if (behind(angle) !== back) {
      continue;
    }
    const at = around(frame.at, radius, angle, frame.tall * WISP_LIFT);
    painter.fillStyle(tail === 0 ? GOLD : FIRE, (back ? 0.55 : 0.9) * (1 - tail * 0.3));
    painter.fillCircle(at.x, at.y, 2.2 - tail * 0.5);
  }
}

// --- Glyph of Immolation ------------------------------------------------

const GLYPH_RUNES = 6;

export const GLYPH_OF_IMMOLATION: SkillSignature = {
  onBody: {
    paintUnder(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // A fire glyph turning slowly under the feet; an ember rim so it reads on dark floors.
      const radius = frame.radius * FEET_SHARE;
      const spin = elapsed(frame) * 0.8;
      const ring = (share: number): Point[] =>
        Array.from({ length: 24 }, (_, k) =>
          around(frame.at, radius * share, (2 * Math.PI * k) / 24, 0),
        );
      painter.lineStyle(1.6, FIRE, 0.9);
      painter.strokePoints(ring(1), true);
      painter.lineStyle(1, GOLD, 0.8);
      painter.strokePoints(ring(0.7), true);
      painter.fillStyle(GOLD, 0.95);
      for (let rune = 0; rune < GLYPH_RUNES; rune += 1) {
        const angle = spin + (2 * Math.PI * rune) / GLYPH_RUNES;
        const at = around(frame.at, radius * 0.85, angle, 0);
        painter.fillTriangle(at.x - 1.6, at.y + 1, at.x + 1.6, at.y + 1, at.x, at.y - 1.8);
      }
    },
    paintOver: none,
    bounds: bodyBounds(16),
  },
};

// --- Double Dragon ------------------------------------------------------

const DRAGON_SEGMENTS = 6;
/** How far apart a dragon's segments are round its circuit, rad. */
const DRAGON_STEP = 0.2;
/** How high the dragons fly, as a share of the body: under its bars. */
const DRAGON_LIFT = 0.35;

/** The two dragons, head to tail, on the half `back` or front of the body. */
function paintDragons(painter: SignaturePainter, frame: OnBodyFrame, back: boolean): void {
  if (!holds(frame)) {
    return;
  }
  const turn = elapsed(frame) * 1.6;
  const radius = Math.min(ADJACENT * 0.5, frame.radius * 2);
  for (let dragon = 0; dragon < 2; dragon += 1) {
    const head = turn + Math.PI * dragon;
    for (let segment = DRAGON_SEGMENTS - 1; segment >= 0; segment -= 1) {
      const angle = head - segment * DRAGON_STEP;
      if (behind(angle) !== back) {
        continue;
      }
      const sway = Math.sin(head * 3 - segment) * 2;
      const at = around(frame.at, radius, angle, frame.tall * DRAGON_LIFT + sway);
      const size = segment === 0 ? 3 : 2.6 - segment * 0.3;
      const alpha = back ? 0.6 : 1;
      painter.fillStyle(segment === 0 ? GOLD : FIRE, alpha);
      painter.fillCircle(at.x, at.y, size);
      if (segment === 0) {
        painter.fillStyle(WHITE, alpha);
        painter.fillCircle(at.x, at.y, 1);
      }
    }
  }
}

export const DOUBLE_DRAGON: SkillSignature = {
  onBody: {
    paintUnder(painter, frame) {
      paintDragons(painter, frame, true);
    },
    paintOver(painter, frame) {
      paintDragons(painter, frame, false);
    },
    bounds: bodyBounds(ADJACENT * 0.5 + 8),
  },
};
