/**
 * Fire Magic's hexes, enchantments and glyph (#5283, ADR-0070), slice 3
 * of #5273: a look per status on the body that carries it, small enough
 * to read in a crowded 8v8 fight, and the strikes that apply or end them.
 * The category ring stays the read of "hexed" or "enchanted"; these add
 * to it, in places nothing else uses: the feet ellipse, the right
 * shoulder, the body under its bars (docs/art/5273-fire-statuses-study.md).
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
/** How flat a free circle on the ground is drawn: the camera's tilt. */
const FLAT = 0.55;
/** A full turn, rad. */
const TURN = 2 * Math.PI;

/** Whether `frame`'s status still holds: none past its end. */
export function holds(frame: OnBodyFrame): boolean {
  return frame.endsAt === null || frame.clock < frame.endsAt;
}

/** Seconds since the status was applied, for its motion: 0, held, under reduced motion. */
export function elapsed(frame: OnBodyFrame): number {
  return frame.reducedMotion ? 0 : frame.clock - (frame.startedAt ?? frame.clock);
}

/** The share of its time gone, 0..1: 0 under reduced motion and for a status with no end. */
export function spent(frame: OnBodyFrame): number {
  const { startedAt, endsAt } = frame;
  if (frame.reducedMotion || startedAt === null || endsAt === null || endsAt <= startedAt) {
    return 0;
  }
  return clamp01((frame.clock - startedAt) / (endsAt - startedAt));
}

/** An ellipse on the ground: its centre and its two half-axes, world px. */
export interface Ellipse {
  readonly x: number;
  readonly y: number;
  readonly across: number;
  readonly deep: number;
}

/**
 * The feet ellipse every mark at the feet keeps to: centred 0.35 r below the
 * body's centre, 1.38 r wide (past the brass ring, inside the bodies' outer
 * limit r + 6), 0.8 as tall as wide, so its sides and lower rim show round
 * a body that covers most of its own feet.
 */
export function feetOf(frame: OnBodyFrame): Ellipse {
  const r = frame.radius;
  return { x: frame.at.x, y: frame.at.y + 0.35 * r, across: 1.38 * r, deep: 1.38 * r * 0.8 };
}

/** The point at `angle` on `ellipse`, `share` of the way out, `lift` px up. */
export function on(ellipse: Ellipse, angle: number, share = 1, lift = 0): Point {
  return {
    x: ellipse.x + Math.cos(angle) * ellipse.across * share,
    y: ellipse.y + Math.sin(angle) * ellipse.deep * share - lift,
  };
}

/** `count` points along `ellipse` from angle `from` to `to`, both ends in. */
export function along(
  ellipse: Ellipse,
  from: number,
  to: number,
  count: number,
  share = 1,
): Point[] {
  return Array.from({ length: count }, (_, k) =>
    on(ellipse, from + ((to - from) * k) / (count - 1), share),
  );
}

/** Whether a point at `angle` round a body lies behind it: the far half, up the screen. */
export function behind(angle: number): boolean {
  return Math.sin(angle) < 0;
}

/** A body's box: from its head down to its centre, and `radii` of its radius and `px` past. */
export function bodyBounds(
  radii: number,
  px: number,
): (x: number, y: number, tall: number, radius: number) => Box {
  return (x, y, tall, radius) => {
    const reach = radii * radius + px;
    return {
      left: x - reach,
      top: y - tall - reach,
      right: x + reach,
      bottom: y + reach,
    };
  };
}

/** A look that paints nothing on this layer. */
function none(): void {
  // Its look is all on the other layer.
}

/** The Rodgort rune at `at`, `size` px: a diamond with a bar through it and a white heart. */
function paintRune(painter: SignaturePainter, at: Point, size: number, alpha: number): void {
  const { x, y } = at;
  painter.fillStyle(FIRE, 0.25 * alpha);
  painter.fillCircle(x, y, size * 1.5);
  painter.fillStyle(FIRE, alpha);
  painter.fillPoints(
    [
      { x, y: y - size },
      { x: x + size * 0.7, y },
      { x, y: y + size },
      { x: x - size * 0.7, y },
    ],
    true,
  );
  painter.lineStyle(0.8, PALE, alpha);
  painter.lineBetween(x - size * 0.45, y, x + size * 0.45, y);
  painter.fillStyle(WHITE, 0.6 * alpha);
  painter.fillCircle(x, y, 0.6);
}

// --- Mark of Rodgort ----------------------------------------------------

/** The rune's size, world px, and its place over the right shoulder, in body radii. */
const RODGORT_RUNE = 4.5;
const RODGORT_SIDE = 1.05;
const RODGORT_RISE = 0.95;
/** How long the brand on each hexed foe plays, s (the card's 0.3 s). */
const RODGORT_BRAND_SECONDS = 0.3;

/**
 * The right (`side` 1) or left (-1) shoulder slot of a body at `at`,
 * `radius` round, `tall` high: clear of the Burning cue and the bars.
 */
export function shoulder(at: Point, radius: number, tall: number, side: 1 | -1): Point {
  return { x: at.x + side * radius * RODGORT_SIDE, y: at.y - tall * RODGORT_RISE };
}

export const MARK_OF_RODGORT: SkillSignature = capped({
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // Smouldering on the shoulder, pulsing steadily: the snapshot does not say when fire lands.
      const pulse = 0.5 + 0.5 * Math.sin(flicker(elapsed(frame), frame.reducedMotion, 4));
      paintRune(
        painter,
        shoulder(frame.at, frame.radius, frame.tall, 1),
        RODGORT_RUNE + 0.5 * pulse,
        0.8 + 0.2 * pulse,
      );
    },
    bounds: bodyBounds(1.05, 8),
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
      // The rune lands on the shoulder, shrinking from twice its size.
      const t = clamp01(ageOf(frame) / RODGORT_BRAND_SECONDS);
      for (const hit of frame.hits) {
        const at = shoulder(hit.at, hit.tall, hit.tall, 1);
        paintRune(painter, at, RODGORT_RUNE * (2 - easeOut(t)), 1 - t * t);
      }
    },
    bounds: boundsAround,
  },
});

// --- Incendiary Bonds ---------------------------------------------------

/** The three chains' heights round the body, in body radii from its centre: down is +. */
const BOND_LEVELS = [-0.45, 0, 0.45] as const;
/** Links on each chain, all the way round. */
const BOND_LINKS = 28;
/** How wide and deep the chains coil as applied, in body radii, and how far in they draw. */
const BOND_ACROSS = 1.35;
const BOND_DEEP = 0.42;
const BOND_DRAW_ACROSS = 0.3;
const BOND_DRAW_DEEP = 0.1;
/** Past this share of the countdown the links go white-hot. */
const BOND_HOT = 0.66;
/** The blast as the chains snap, s. */
const BOND_BLAST_SECONDS = 0.5;

/** How tight the chains are, 0..1: the countdown; full-tight with no end or under reduced motion. */
function bondsTight(frame: OnBodyFrame): number {
  return frame.reducedMotion || frame.endsAt === null ? 1 : spent(frame);
}

/** The chains' links on the half `back` or front of the body. */
function paintBonds(painter: SignaturePainter, frame: OnBodyFrame, back: boolean): void {
  const tight = bondsTight(frame);
  const r = frame.radius;
  const hot = tight > BOND_HOT;
  const creep = elapsed(frame) * 0.6;
  for (const level of BOND_LEVELS) {
    const chain: Ellipse = {
      x: frame.at.x,
      y: frame.at.y + level * r,
      across: r * (BOND_ACROSS - BOND_DRAW_ACROSS * tight),
      deep: r * (BOND_DEEP - BOND_DRAW_DEEP * tight),
    };
    for (let link = 0; link < BOND_LINKS; link += 1) {
      const angle = creep + (TURN * link) / BOND_LINKS;
      if (behind(angle) !== back) {
        continue;
      }
      const at = on(chain, angle);
      painter.fillStyle(hot ? GOLD : FIRE, back ? 0.55 : 1);
      painter.fillCircle(at.x, at.y, back ? 0.8 : 0.9);
      if (hot && !back && Math.abs(Math.cos(angle)) < 0.95) {
        painter.fillStyle(WHITE, 0.7);
        painter.fillCircle(at.x, at.y, 0.4);
      }
    }
  }
}

export const INCENDIARY_BONDS: SkillSignature = capped({
  onBody: {
    paintUnder(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // A glow under the body that lifts as the chains draw in.
      painter.fillStyle(FIRE, 0.1 + 0.3 * bondsTight(frame));
      painter.fillCircle(frame.at.x, frame.at.y, frame.radius * 1.25);
      paintBonds(painter, frame, true);
    },
    paintOver(painter, frame) {
      if (holds(frame)) {
        paintBonds(painter, frame, false);
      }
    },
    bounds: bodyBounds(1.35, 2),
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
      // Ten rays out to 0.7 nearby as the chains snap, and the links flying.
      const t = clamp01(ageOf(frame) / BOND_BLAST_SECONDS);
      const reach = AREA_NEARBY * 0.7 * easeOut(t);
      painter.lineStyle(2, GOLD, 1 - t);
      for (let ray = 0; ray < 10; ray += 1) {
        const angle = (TURN * ray) / 10 + noise(frame.seed, ray) * 0.3;
        painter.lineBetween(
          frame.at.x + Math.cos(angle) * reach * 0.3,
          frame.at.y + Math.sin(angle) * reach * 0.3 * FLAT,
          frame.at.x + Math.cos(angle) * reach,
          frame.at.y + Math.sin(angle) * reach * FLAT,
        );
        painter.fillStyle(PALE, 1 - t);
        painter.fillCircle(
          frame.at.x + Math.cos(angle) * reach * 0.6,
          frame.at.y + Math.sin(angle) * reach * 0.6 * FLAT - 20 * (1 - t),
          1.6,
        );
      }
    },
    bounds: (x, y, radius) => boundsAround(x, y, Math.max(radius, AREA_NEARBY)),
  },
});

// --- Smoldering Embers --------------------------------------------------

const EMBERS_AT_FEET = 11;
const EMBERS_BURST_SECONDS = 0.35;
/** How high a soot wisp rises off the ring, world px, and how far it sways. */
const WISP_RISE = 9;
const WISP_SWAY = 2;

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
      // An ember ring on the feet ellipse over a soot patch: the embers carry it on a dark floor.
      const feet = feetOf(frame);
      painter.fillStyle(SOOT, 0.55);
      painter.fillPoints(
        along({ ...feet, across: feet.across + 2, deep: feet.deep + 1.5 }, 0, TURN, 24),
        true,
      );
      painter.lineStyle(1.4, EMBER, 0.7);
      painter.strokePoints(along(feet, 0, TURN, 24), true);
      const time = elapsed(frame);
      for (let ember = 0; ember < EMBERS_AT_FEET; ember += 1) {
        const angle = (TURN * ember) / EMBERS_AT_FEET + noise(frame.seed, ember) * 0.3;
        const at = on(feet, angle);
        const glow = 0.7 + 0.3 * Math.sin(flicker(time, frame.reducedMotion, 5) + ember * 1.9);
        painter.fillStyle(ember % 3 === 0 ? GOLD : FIRE, glow);
        painter.fillCircle(at.x, at.y, 1.4 + noise(frame.seed, 40 + ember) * 0.9);
      }
    },
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // Two thin soot wisps rising at the body's sides, drifting.
      const r = frame.radius;
      const drift = frame.reducedMotion ? 0 : 0.5 + 0.5 * Math.sin(elapsed(frame) * 1.7);
      for (const side of [-1, 1]) {
        const x = frame.at.x + side * r * 0.75;
        const y = frame.at.y + r * 0.55;
        const sway = side * (WISP_SWAY + drift * 3);
        const top = y - WISP_RISE - drift * 3;
        painter.fillStyle(SMOKE, 0.6);
        painter.fillPoints(
          [
            { x: x - 1.2, y },
            { x: x + 1.2, y },
            { x: x + sway + 0.6, y: top },
            { x: x + sway - 0.6, y: top },
          ],
          true,
        );
      }
    },
    bounds: bodyBounds(1.46, 6),
  },
});

// --- Elemental Flame ----------------------------------------------------

/** Where the hands are, in body radii: out at its sides, a little below its centre. */
const HAND_SIDE = 0.98;
const HAND_DROP = 0.15;

export const ELEMENTAL_FLAME: SkillSignature = {
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // A small, calm lick on each hand, over the brass ring: armed, not burning.
      const phase = flicker(elapsed(frame), frame.reducedMotion, 3);
      for (const side of [-1, 1]) {
        const hand = {
          x: frame.at.x + side * frame.radius * HAND_SIDE,
          y: frame.at.y + frame.radius * HAND_DROP,
        };
        painter.fillStyle(FIRE, 0.35);
        painter.fillCircle(hand.x, hand.y - 1.5, 3);
        paintTongue(
          painter,
          { x: hand.x, y: hand.y + 1 },
          4.5 + 0.5 * Math.sin(phase + side),
          1.7,
          1,
          0.5 * Math.sin(phase),
        );
      }
    },
    bounds: bodyBounds(1, 4),
  },
};

// --- Burning Speed ------------------------------------------------------

const TRAIL_LICKS = 5;
/** Where the first lick stands behind the feet and how far apart they are, in body radii. */
const TRAIL_START = 0.3;
const TRAIL_STEP = 0.5;
const TRAIL_EMBERS = 6;
/** How far out the trail's embers may reach, in body radii: 1.5 + 1.8, and their scatter past. */
const TRAIL_REACH = 3.3;
const SPLASH_SECONDS = 0.5;

export const BURNING_SPEED: SkillSignature = capped({
  onBody: {
    paintUnder(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const r = frame.radius;
      const feet = feetOf(frame);
      const time = elapsed(frame);
      const back = frame.moving === undefined || frame.reducedMotion ? undefined : frame.moving;
      if (back === undefined) {
        // Still, or under reduced motion: the trail fades to embers on the feet rim, where they show.
        for (let ember = 0; ember < TRAIL_EMBERS; ember += 1) {
          const at = on(
            feet,
            (TURN * ember) / TRAIL_EMBERS + 0.4,
            0.9 + 0.15 * noise(frame.seed, ember),
          );
          const glow = 0.6 + 0.4 * Math.sin(flicker(time, frame.reducedMotion, 6) + ember * 2.3);
          painter.fillStyle(SOOT, 0.4);
          painter.fillCircle(at.x, at.y, 2.2);
          painter.fillStyle(GOLD, glow);
          painter.fillCircle(at.x, at.y, 1.2);
        }
        return;
      }
      // Moving: five licks streaming behind the feet, lower down the trail, embers off its end.
      const dx = -back.x;
      const dy = -back.y * FLAT;
      const phase = flicker(time, frame.reducedMotion, 12);
      for (let lick = 0; lick < TRAIL_LICKS; lick += 1) {
        const out = (TRAIL_START + lick * TRAIL_STEP) * r;
        const x = feet.x + dx * out;
        const y = feet.y + dy * out;
        painter.fillStyle(SOOT, 0.4);
        painter.fillCircle(x, y, 2.6);
        painter.fillStyle(FIRE, 0.25);
        painter.fillCircle(x, y - 2, 3);
        paintTongue(
          painter,
          { x, y },
          10 - lick * 1.5 + Math.sin(phase + lick),
          2.6 - lick * 0.3,
          1 - lick * 0.1,
          dx * 3,
        );
      }
      for (let ember = 0; ember < TRAIL_EMBERS; ember += 1) {
        const rise = (time * 1.5 + noise(frame.seed, ember)) % 1;
        const out = (1.5 + 1.8 * noise(frame.seed, 20 + ember)) * r;
        painter.fillStyle(GOLD, 0.9 * (1 - rise));
        painter.fillCircle(
          feet.x + dx * out + (noise(frame.seed, 40 + ember) - 0.5) * 8,
          feet.y + dy * out - rise * 8,
          0.8 + noise(frame.seed, 60 + ember),
        );
      }
    },
    paintOver: none,
    bounds: bodyBounds(TRAIL_REACH, 6),
  },
  impact: {
    // The ring as it ends, on the foes it sets alight; the cast itself, on the caster alone, plays none.
    life: (frame) => (endSplash(frame) ? SPLASH_SECONDS : 0),
    paintGround(painter, frame) {
      const t = ageOf(frame) / SPLASH_SECONDS;
      const at = frame.casterFeet ?? frame.at;
      paintRing(painter, at, ADJACENT * 0.5, ADJACENT, t, FIRE);
      const licks = 14;
      for (let lick = 0; lick < licks; lick += 1) {
        const angle = (TURN * lick) / licks;
        const reach = ADJACENT * (0.6 + 0.4 * easeOut(clamp01(t)));
        const base = {
          x: at.x + Math.cos(angle) * reach,
          y: at.y + Math.sin(angle) * reach * FLAT,
        };
        paintTongue(painter, base, 10 * (1 - t), 2.2, 1 - t);
      }
    },
    paintAir: none,
    bounds: (x, y, radius) => boundsAround(x, y, Math.max(radius, ADJACENT)),
  },
});

/** Whether a Burning Speed strike is its end: a foe set alight, not the caster's own Burning. */
function endSplash(frame: ImpactFrame): boolean {
  const feet = frame.casterFeet;
  return frame.hits.some((hit) => hit.burned && !(hit.at.x === feet?.x && hit.at.y === feet.y));
}

// --- Flame Djinn's Haste ------------------------------------------------

const DJINN_SECONDS = 0.5;
const DJINN_LICKS = 10;
/** The wisp: how many points its streak has, how far back round the feet it reaches, rad, and its pace, rad/s. */
const WISP_POINTS = 9;
const WISP_LENGTH = 1.4;
const WISP_PACE = 2.5;
/** Where a held wisp stands round the feet, rad: in front, to the right. */
const WISP_HELD = 0.3;

export const FLAME_DJINNS_HASTE: SkillSignature = capped({
  impact: {
    life: () => DJINN_SECONDS,
    paintGround(painter, frame) {
      const t = ageOf(frame) / DJINN_SECONDS;
      paintRing(painter, frame.casterFeet ?? frame.at, 8, ADJACENT, t, GOLD);
    },
    paintAir(painter, frame) {
      // A streak widening from the legs out to adjacent over a turn and a quarter, a hot head with a white eye.
      const t = clamp01(ageOf(frame) / DJINN_SECONDS);
      const at = frame.casterFeet ?? frame.at;
      const head = 1.25 * TURN * easeOut(t);
      for (let lick = DJINN_LICKS - 1; lick >= 0; lick -= 1) {
        const angle = head - lick * 0.22;
        const reach = ADJACENT * (0.3 + 0.7 * clamp01(angle / (1.25 * TURN)));
        const base = {
          x: at.x + Math.cos(angle) * reach,
          y: at.y + Math.sin(angle) * reach * FLAT - 4,
        };
        const fade = (1 - lick / DJINN_LICKS) * (1 - t * t);
        paintTongue(painter, base, 4 + 10 * fade * easeOut(t), 2.4, fade, Math.cos(angle) * 3);
        if (lick === 0) {
          painter.fillStyle(GOLD, fade);
          painter.fillCircle(base.x, base.y - 2, 3);
          painter.fillStyle(WHITE, fade);
          painter.fillCircle(base.x, base.y - 2, 1.1);
        }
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
    bounds: bodyBounds(1.46, 4),
  },
});

/** The low flame wisp circling the legs on the feet ellipse, on the layer `back` when its head is behind. */
function paintWisp(painter: SignaturePainter, frame: OnBodyFrame, back: boolean): void {
  const head = WISP_HELD + elapsed(frame) * WISP_PACE;
  if (!holds(frame) || behind(head) !== back) {
    return;
  }
  const points = along(feetOf(frame), head, head - WISP_LENGTH, WISP_POINTS);
  painter.lineStyle(2.6, FIRE, 0.9);
  painter.strokePoints(points.slice(0, 6), false);
  for (const [index, point] of points.entries()) {
    const t = index / (WISP_POINTS - 1);
    if (t > 0.6) {
      painter.fillStyle(SMOKE, 0.55);
      painter.fillCircle(point.x, point.y - 2.5, (2 - t) * 1.3);
    } else {
      painter.fillStyle(t < 0.3 ? GOLD : FIRE, 1);
      painter.fillCircle(point.x, point.y - 1.5 * (1 - t), 3.2 - t * 2.6);
    }
  }
  const lead = points[0];
  if (lead !== undefined) {
    paintTongue(painter, { x: lead.x, y: lead.y + 1 }, 8, 2.2, 1);
    painter.fillStyle(WHITE, 0.9);
    painter.fillCircle(lead.x, lead.y - 1, 1.1);
  }
}

// --- Glyph of Immolation ------------------------------------------------

const GLYPH_RUNES = 6;
/** The glyph turns a sixth of a turn in 8 s. */
const GLYPH_PACE = TURN / 6 / 8;
/** How long the ring takes to draw itself under the feet as cast, s. */
const GLYPH_DRAW_SECONDS = 0.4;
/** The inner ring, as a share of the outer. */
const GLYPH_INNER = 0.8;

export const GLYPH_OF_IMMOLATION: SkillSignature = {
  onBody: {
    paintUnder(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // A fire glyph on the feet ellipse, drawing itself as cast, then turning slowly.
      const feet = feetOf(frame);
      const time = elapsed(frame);
      const drawn = frame.reducedMotion ? 1 : clamp01(time / GLYPH_DRAW_SECONDS);
      const spin = time * GLYPH_PACE;
      const sweep = TURN * drawn;
      painter.fillStyle(FIRE, 0.22 * drawn);
      painter.fillPoints(along(feet, 0, TURN, 24), true);
      painter.lineStyle(1.7, FIRE, 0.95);
      painter.strokePoints(along(feet, spin, spin + sweep, 25), drawn === 1);
      painter.lineStyle(0.8, FIRE, 0.7);
      painter.strokePoints(along(feet, spin, spin + sweep, 25, GLYPH_INNER), drawn === 1);
      for (let rune = 0; rune < GLYPH_RUNES * drawn; rune += 1) {
        const angle = spin + (TURN * rune) / GLYPH_RUNES;
        const outer = on(feet, angle);
        const inner = on(feet, angle, GLYPH_INNER);
        painter.lineStyle(0.9, FIRE, 0.9);
        painter.lineBetween(inner.x, inner.y, outer.x, outer.y);
        painter.fillStyle(rune % 2 === 0 ? PALE : GOLD, 1);
        painter.fillCircle(outer.x, outer.y, 1.8);
      }
    },
    paintOver: none,
    bounds: bodyBounds(1.46, 2),
  },
};

// --- Double Dragon ------------------------------------------------------

/** The dragons' circuit round the feet: adjacent, flattened like any ground ring. */
const DRAGON_CIRCUIT = ADJACENT;
/** Points along each dragon, how far back round the circuit it reaches, rad, and its pace, rad/s. */
const DRAGON_POINTS = 9;
const DRAGON_LENGTH = 1.1;
const DRAGON_PACE = 1.2;
/** Where held dragons stand, rad: the lead one in front, to the right. */
const DRAGON_HELD = 0.4;
/** The faint dashed circuit: how many dashes. */
const CIRCUIT_DASHES = 30;

/** The dragons' circuit round a body at `frame`'s feet. */
function circuitOf(frame: OnBodyFrame): Ellipse {
  return {
    x: frame.at.x,
    y: frame.at.y + 0.35 * frame.radius,
    across: DRAGON_CIRCUIT,
    deep: DRAGON_CIRCUIT * FLAT,
  };
}

/** The two dragons, head to tail, each on the layer `back` when its head is behind. */
function paintDragons(painter: SignaturePainter, frame: OnBodyFrame, back: boolean): void {
  if (!holds(frame)) {
    return;
  }
  const circuit = circuitOf(frame);
  if (back) {
    painter.lineStyle(0.5, FIRE, 0.25);
    for (let dash = 0; dash < CIRCUIT_DASHES; dash += 1) {
      const from = on(circuit, (TURN * dash) / CIRCUIT_DASHES);
      const to = on(circuit, (TURN * (dash + 0.33)) / CIRCUIT_DASHES);
      painter.lineBetween(from.x, from.y, to.x, to.y);
    }
  }
  const lead = DRAGON_HELD + elapsed(frame) * DRAGON_PACE;
  for (const [dragon, start] of [lead, lead + Math.PI].entries()) {
    if (behind(start) !== back) {
      continue;
    }
    const points = along(circuit, start, start - DRAGON_LENGTH, DRAGON_POINTS);
    for (const [index, point] of points.entries()) {
      const t = index / (DRAGON_POINTS - 1);
      const lift = 3 - t * 2;
      if (t < 0.75) {
        painter.fillStyle(t < 0.2 ? GOLD : FIRE, 1);
        painter.fillCircle(point.x, point.y - lift, 3 - t * 2.2);
      } else {
        // The ember tail, scattered a little, steady per dragon.
        const salt = dragon * 20 + index;
        painter.fillStyle(GOLD, 0.8);
        painter.fillCircle(
          point.x + (noise(frame.seed, salt) - 0.5) * 3,
          point.y - lift - noise(frame.seed, 40 + salt) * 4,
          0.9,
        );
      }
    }
    const [head, neck] = points;
    if (head === undefined || neck === undefined) {
      continue;
    }
    // The head: a hot wedge pointing the way it flies, a horn lick, a white eye.
    const length = Math.hypot(head.x - neck.x, head.y - neck.y) || 1;
    const ux = (head.x - neck.x) / length;
    const uy = (head.y - neck.y) / length;
    const y = head.y - 3;
    painter.fillStyle(GOLD, 1);
    painter.fillTriangle(
      head.x + ux * 4.5,
      y + uy * 4.5,
      head.x - uy * 2.6,
      y + ux * 2.6,
      head.x + uy * 2.6,
      y - ux * 2.6,
    );
    paintTongue(painter, { x: head.x, y: head.y - 4.5 }, 4, 1.3, 1);
    painter.fillStyle(WHITE, 1);
    painter.fillCircle(head.x + ux * 1.2, y, 0.7);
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
    bounds: bodyBounds(0.35, DRAGON_CIRCUIT + 8),
  },
};
