/**
 * Air Magic's enchantments, hexes and glyph (#5293, ADR-0070), slice 6
 * of #5273: a look per status on the body that carries it, in the Air
 * language of #5287 (pale violet-white, forks, arcs, gusts, sparks), and
 * the strikes that apply or end them. As with Fire's (#5283), each is a
 * small mark in a band of its own (docs/art/5273-air-statuses-study.md):
 * wind at the ankles, a wisp round the legs, a sigil on the right
 * shoulder, static over the body, frost breath on the left shoulder, a
 * glyph at the feet. The category ring stays the read of "hexed" or
 * "enchanted".
 *
 * Under reduced motion each holds a still frame: no streaming, no
 * flicker, no spin, and Lightning Surge's static is drawn full.
 */

import { RANGE_MELEE } from "@vibewars/game-core";

import { FROST, groundCircle, paintSwirl } from "./air-areas.js";
import {
  airBounds,
  CORE,
  CRACK,
  DEEP,
  DUST,
  GLOW,
  GUST as WIND,
  lightningPath,
  paintBolt,
  paintCrackedGlass,
  paintSparks,
  paintStrikeBolt,
  paintStruck,
  skyOver,
} from "./air-strikes.js";
import { noise } from "./meteor-shower.js";
import {
  ageOf,
  along,
  behind,
  bodyBounds,
  capped,
  chestOf,
  clamp01,
  easeOut,
  elapsed,
  feetOf,
  holds,
  none,
  on,
  shoulder,
  spent,
  TURN,
} from "./signature-kit.js";
import type {
  ImpactFrame,
  ImpactHit,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/** The adjacent radius, world px: game-core's `AREA_ADJACENT`, a melee reach. */
const ADJACENT = RANGE_MELEE;
/** A dark mark's lit rim (#5289), the strikes board's. */
const RIM = 0xa996dd;
/** The study's pale violet-white, between the core and the glow. */
export const PALE = 0xe9e2ff;

/** A strike reaching adjacent round its first body: its box. */
function adjacentBounds(x: number, y: number, radius: number): ReturnType<typeof airBounds> {
  return airBounds(x, y, Math.max(radius, ADJACENT) + ADJACENT);
}

// --- Windborne Speed, Gust: ribbons at the ankles -----------------------

const RIBBONS = 5;
const RIBBON_POINTS = 8;
/** Where a ribbon starts behind the feet and how far back it streams, in body radii. */
const RIBBON_START = 0.3;
const RIBBON_LENGTH = 2.3;
/** How far apart the ribbons stream, in body radii: the five span 0.9 of one, centred on the feet. */
const RIBBON_SPREAD = 0.9 / (RIBBONS - 1);
/** A settled swirl's arcs, how far round the feet each runs, rad, and how fast they turn, rad/s. */
const SWIRL_ARCS = 2;
const SWIRL_SPAN = 0.9;
const SWIRL_PACE = 1.2;

/**
 * Pale wind ribbons streaming back from the ankles of a moving body,
 * settling to a faint swirl round its feet while it stands; `edge` gives
 * them Gust's violet edge.
 */
function paintRibbons(painter: SignaturePainter, frame: OnBodyFrame, edge: boolean): void {
  if (!holds(frame)) {
    return;
  }
  const r = frame.radius;
  const feet = feetOf(frame);
  const time = elapsed(frame);
  const back = frame.reducedMotion ? undefined : frame.moving;
  if (back === undefined) {
    for (let arc = 0; arc < SWIRL_ARCS; arc += 1) {
      const from = time * SWIRL_PACE + (TURN * arc) / SWIRL_ARCS;
      const points = along(feet, from, from + SWIRL_SPAN, 7, 0.95);
      if (edge) {
        painter.lineStyle(3, GLOW, 0.4);
        painter.strokePoints(points, false);
      }
      painter.lineStyle(1.3, WIND, 0.5);
      painter.strokePoints(points, false);
    }
    return;
  }
  const dx = -back.x;
  const dy = -back.y;
  for (let ribbon = 0; ribbon < RIBBONS; ribbon += 1) {
    const side = (ribbon - (RIBBONS - 1) / 2) * RIBBON_SPREAD * r;
    const lift = 2 + 3 * noise(frame.seed, 820 + ribbon);
    const points: Point[] = [];
    for (let step = 0; step < RIBBON_POINTS; step += 1) {
      const s = step / (RIBBON_POINTS - 1);
      const out = (RIBBON_START + RIBBON_LENGTH * s) * r;
      const wave = Math.sin(time * 14 - s * 6 + ribbon * 2) * 2.5 * s;
      const across = side * (1 - 0.4 * s) + wave;
      points.push({
        x: feet.x + dx * out - dy * across,
        y: feet.y + dy * out + dx * across - lift,
      });
    }
    if (edge) {
      painter.lineStyle(3.2, GLOW, 0.45);
      painter.strokePoints(points, false);
    }
    // Strong at the ankle, thinning out down the ribbon.
    painter.lineStyle(1, WIND, 0.35);
    painter.strokePoints(points, false);
    painter.lineStyle(1.6, WIND, 0.85);
    painter.strokePoints(points.slice(0, RIBBON_POINTS / 2), false);
  }
}

export const WINDBORNE_SPEED: SkillSignature = {
  onBody: {
    paintUnder(painter, frame) {
      paintRibbons(painter, frame, false);
    },
    paintOver: none,
    bounds: bodyBounds(RIBBON_START + RIBBON_LENGTH + 0.5, 8),
  },
};

/** Gust's burst: how long it plays, s. */
const GUST_SECONDS = 0.45;

/** The bodies Gust enchanted: the ones it struck for nothing and did not knock down. */
function gusted(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.damage === 0 && !hit.knocked);
}

export const GUST: SkillSignature = capped({
  impact: {
    life: () => GUST_SECONDS,
    paintGround(painter, frame) {
      // A gust ring bursting out from each enchanted body to the adjacent radius, kicking dust.
      const t = clamp01(ageOf(frame) / GUST_SECONDS);
      const reach = ADJACENT * (0.3 + 0.7 * easeOut(t));
      for (const [index, body] of gusted(frame).entries()) {
        painter.lineStyle(5, GLOW, 0.3 * (1 - t));
        painter.strokePoints(groundCircle(body.at, reach), true);
        painter.lineStyle(1.6, WIND, 1 - t);
        painter.strokePoints(groundCircle(body.at, reach), true);
        for (let puff = 0; puff < 10; puff += 1) {
          const angle = TURN * (puff + noise(frame.seed + index, 840 + puff)) * 0.1;
          const x = body.at.x + Math.cos(angle) * reach;
          const y = body.at.y + Math.sin(angle) * reach - 2 * t;
          const size = 1.6 + 1.8 * noise(frame.seed + index, 860 + puff) + 1.5 * t;
          painter.fillStyle(DUST, 0.45 * (1 - t));
          painter.fillCircle(x, y, size);
          painter.lineStyle(0.6, RIM, 0.5 * (1 - t));
          painter.strokePoints(groundCircle({ x, y }, size), true);
        }
      }
    },
    paintAir(painter, frame) {
      const t = clamp01(ageOf(frame) / GUST_SECONDS);
      const bodies = gusted(frame);
      for (const [index, body] of bodies.entries()) {
        // Gust streaks flung outward off the ring, at shin height.
        for (let streak = 0; streak < 8; streak += 1) {
          const angle = TURN * (streak + noise(frame.seed + index, 880 + streak)) * 0.125;
          const out = ADJACENT * (0.25 + 0.7 * easeOut(t));
          const height = 3 + 8 * noise(frame.seed + index, 900 + streak);
          painter.lineStyle(1.2, WIND, 0.8 * (1 - t));
          painter.lineBetween(
            body.at.x + Math.cos(angle) * out * 0.6,
            body.at.y + Math.sin(angle) * out * 0.6 - height,
            body.at.x + Math.cos(angle) * out,
            body.at.y + Math.sin(angle) * out - height,
          );
        }
      }
      for (const [index, hit] of frame.hits.entries()) {
        const from = nearest(bodies, hit.at);
        if (!hit.knocked || from === undefined) {
          continue;
        }
        // A knocked-down foe tumbles a short streak away from the body that gusted it.
        const away = Math.atan2(hit.at.y - from.y, hit.at.x - from.x);
        for (let streak = 0; streak < 3; streak += 1) {
          const height = hit.tall * (0.2 + 0.25 * streak);
          const length = 6 + 12 * (frame.reducedMotion ? 0.5 : easeOut(t));
          const side = (noise(frame.seed, 920 + index * 3 + streak) - 0.5) * 6;
          painter.lineStyle(1.2, WIND, 0.7 * (1 - t));
          painter.lineBetween(
            hit.at.x - Math.cos(away) * length + side,
            hit.at.y - height - Math.sin(away) * length,
            hit.at.x - Math.cos(away) * 4 + side,
            hit.at.y - height - Math.sin(away) * 4,
          );
        }
      }
    },
    bounds: adjacentBounds,
  },
  onBody: {
    paintUnder(painter, frame) {
      paintRibbons(painter, frame, true);
    },
    paintOver: none,
    bounds: bodyBounds(RIBBON_START + RIBBON_LENGTH + 0.5, 8),
  },
});

/** The body in `bodies` nearest `to`. */
function nearest(bodies: readonly ImpactHit[], to: Point): Point | undefined {
  let best: Point | undefined;
  let distance = Infinity;
  for (const body of bodies) {
    const away = Math.hypot(body.at.x - to.x, body.at.y - to.y);
    if (away < distance) {
      best = body.at;
      distance = away;
    }
  }
  return best;
}

// --- Storm Djinn's Haste ------------------------------------------------

/** The wisp: how many points its streak has, how far back round the legs it reaches, rad, its pace, rad/s. */
const STORM_POINTS = 10;
const STORM_LENGTH = 1.6;
const STORM_PACE = 2.4;
/** Where a held wisp stands round the legs, rad: in front, to the left. */
const STORM_HELD = 2.4;
/** How high up the legs it swirls, as a share of the body's height. */
const STORM_LIFT = 0.18;
/** How often its sparks crackle into a new shape while it moves, s. */
const STORM_CRACKLE = 0.08;

/** The storm wisp round the legs, on the layer `back` when its head is behind the body. */
function paintStormWisp(painter: SignaturePainter, frame: OnBodyFrame, back: boolean): void {
  const time = elapsed(frame);
  const head = STORM_HELD + time * STORM_PACE;
  if (!holds(frame) || behind(head) !== back) {
    return;
  }
  const feet = feetOf(frame);
  const lift = frame.tall * STORM_LIFT;
  const points = Array.from({ length: STORM_POINTS }, (_, index) => {
    const s = index / (STORM_POINTS - 1);
    return on(feet, head - STORM_LENGTH * s, 0.95, lift + 2 * Math.sin(time * 5 + s * 4));
  });
  painter.lineStyle(3, DEEP, 0.45);
  painter.strokePoints(points, false);
  painter.lineStyle(1.3, WIND, 0.9);
  painter.strokePoints(points.slice(0, 7), false);
  const lead = points[0];
  if (lead === undefined) {
    return;
  }
  // Its head: a little storm cloud with a white eye.
  painter.fillStyle(DEEP, 0.8);
  painter.fillCircle(lead.x, lead.y, 3.2);
  painter.fillStyle(WIND, 0.9);
  painter.fillCircle(lead.x - 0.8, lead.y - 0.8, 2);
  painter.fillStyle(CORE, 1);
  painter.fillCircle(lead.x, lead.y, 0.9);
  if (frame.moving === undefined || frame.reducedMotion) {
    return;
  }
  // Moving: sparks crackle off it, the energy it burns.
  const shape = frame.seed * 13 + Math.floor(time / STORM_CRACKLE);
  for (let spark = 0; spark < 3; spark += 1) {
    const angle = TURN * noise(shape, 940 + spark);
    const reach = 5 + 4 * noise(shape, 950 + spark);
    const to = { x: lead.x + Math.cos(angle) * reach, y: lead.y + Math.sin(angle) * reach };
    paintBolt(painter, lightningPath(shape + spark, lead, to, 1.5), 0.9, shape + spark, 0.7, 0);
  }
}

export const STORM_DJINNS_HASTE: SkillSignature = {
  onBody: {
    paintUnder(painter, frame) {
      paintStormWisp(painter, frame, true);
    },
    paintOver(painter, frame) {
      paintStormWisp(painter, frame, false);
    },
    bounds: bodyBounds(1.5, 14),
  },
};

// --- Glimmering Mark ----------------------------------------------------

/** The sigil's half height, world px: 8.5 tall, the study's. */
const SIGIL = 4.25;
/** How fast a damage second's flare dies, 1/s. */
const SIGIL_DECAY = 12;
const GLIMMER_SECONDS = 0.3;

/** The Glimmering Mark sigil at `at`, flaring by `flare` 0..1: a four-point star in a ring. */
function paintSigil(painter: SignaturePainter, at: Point, flare: number, alpha: number): void {
  const size = SIGIL * (1 + 0.4 * flare);
  painter.fillStyle(GLOW, (0.2 + 0.35 * flare) * alpha);
  painter.fillCircle(at.x, at.y, size * 1.8);
  painter.lineStyle(0.8, GLOW, 0.9 * alpha);
  painter.strokePoints(groundCircle(at, size * 1.3), true);
  painter.fillStyle(PALE, alpha);
  painter.fillPoints(
    [
      { x: at.x, y: at.y - size },
      { x: at.x + size * 0.3, y: at.y - size * 0.3 },
      { x: at.x + size, y: at.y },
      { x: at.x + size * 0.3, y: at.y + size * 0.3 },
      { x: at.x, y: at.y + size },
      { x: at.x - size * 0.3, y: at.y + size * 0.3 },
      { x: at.x - size, y: at.y },
      { x: at.x - size * 0.3, y: at.y - size * 0.3 },
    ],
    true,
  );
  painter.fillStyle(CORE, alpha);
  painter.fillCircle(at.x, at.y, 0.6 + 0.6 * flare);
}

export const GLIMMERING_MARK: SkillSignature = capped({
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // In the right shoulder slot, the hex's place, flaring on each damage second:
      // the hex strikes once a second from when it went on.
      const flare = frame.reducedMotion ? 0 : Math.exp(-(elapsed(frame) % 1) * SIGIL_DECAY);
      paintSigil(
        painter,
        shoulder(frame.at, frame.radius, frame.tall, 1),
        flare,
        0.8 + 0.2 * flare,
      );
    },
    bounds: bodyBounds(1.05, SIGIL * 2.6),
  },
  impact: {
    // The sparks need a foe to jump to: the hex going on and a pulse on the marked foe alone stay generic (#5935).
    takes: (strike) => strike.hits.length >= 2,
    // Each damage second, not the hex going on.
    life: (frame) => (frame.hits.some((hit) => hit.damage > 0) ? GLIMMER_SECONDS : 0),
    paintGround: none,
    paintAir(painter, frame) {
      // Small sparks jump from the marked foe to each adjacent foe it struck.
      const [marked, ...others] = frame.hits;
      if (marked === undefined) {
        return;
      }
      const age = ageOf(frame);
      const t = clamp01(age / GLIMMER_SECONDS);
      const from = chestOf(marked);
      for (const [index, hit] of others.entries()) {
        const seed = frame.seed * 17 + index;
        paintBolt(painter, lightningPath(seed, from, chestOf(hit), 3), 0.8 * (1 - t), seed, 0.8, 1);
        paintSparks(painter, chestOf(hit), 8, 5, t, seed);
      }
    },
    bounds: adjacentBounds,
  },
});

// --- Lightning Surge ----------------------------------------------------

/** How many arcs crawl over the body as the hex goes on, and how many more by its end. */
const SURGE_ARCS = 2;
const SURGE_MORE = 7;
/** How often the arcs crawl into a new shape, s. */
const SURGE_CRAWL = 0.07;
const SURGE_STRIKE_SECONDS = 0.6;

/** How far the static has built, 0..1: full under reduced motion. */
function surgeBuilt(frame: OnBodyFrame): number {
  return frame.reducedMotion ? 1 : spent(frame);
}

export const LIGHTNING_SURGE: SkillSignature = capped({
  onBody: {
    paintUnder(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // A glow round the body ramping toward the strike: the countdown is the read.
      const built = surgeBuilt(frame);
      painter.fillStyle(GLOW, 0.08 + 0.25 * built);
      painter.fillCircle(frame.at.x, frame.at.y, frame.radius * 1.15);
    },
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // Static crawling over the body, more and more densely.
      const built = surgeBuilt(frame);
      const arcs = SURGE_ARCS + Math.round(SURGE_MORE * built);
      const shape = frame.seed * 7 + Math.floor(elapsed(frame) / SURGE_CRAWL);
      const r = frame.radius;
      for (let arc = 0; arc < arcs; arc += 1) {
        const from = {
          x: frame.at.x + (noise(shape, 960 + arc) - 0.5) * 1.6 * r,
          y: frame.at.y - frame.tall * (0.1 + 0.85 * noise(shape, 970 + arc)),
        };
        const angle = TURN * noise(shape, 980 + arc);
        const reach = 5 + 5 * noise(shape, 990 + arc);
        const to = { x: from.x + Math.cos(angle) * reach, y: from.y + Math.sin(angle) * reach };
        const path = lightningPath(shape + arc, from, to, 2);
        painter.lineStyle(2.4, GLOW, 0.3 + 0.3 * built);
        painter.strokePoints(path, false);
        painter.lineStyle(0.8, CORE, 0.5 + 0.5 * built);
        painter.strokePoints(path, false);
      }
    },
    bounds: bodyBounds(1, 12),
  },
  impact: {
    // The strike as it ends, not the hex going on.
    life: (frame) =>
      frame.hits.some((hit) => hit.damage > 0 || hit.knocked) ? SURGE_STRIKE_SECONDS : 0,
    paintGround(painter, frame) {
      // A crack ring under the struck body, dark with a lit rim.
      const t = clamp01(ageOf(frame) / SURGE_STRIKE_SECONDS);
      for (const [index, hit] of frame.hits.entries()) {
        const ring = groundCircle(hit.at, 17);
        painter.fillStyle(CRACK, 0.5 * (1 - t));
        painter.fillPoints(ring, true);
        painter.lineStyle(1.4, RIM, 0.9 * (1 - t));
        painter.strokePoints(ring, true);
        paintSparks(painter, hit.at, 20, 10, t, frame.seed + index);
      }
    },
    paintAir(painter, frame) {
      // A heavy bolt from the sky, then the glass cracks over the body: Cracked Armor.
      const t = clamp01(ageOf(frame) / SURGE_STRIKE_SECONDS);
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 23 + index;
        const chest = chestOf(hit);
        paintStrikeBolt(painter, skyOver(chest, seed), chest, frame, seed, 2.4, 12);
        paintStruck(painter, hit, frame, seed, 6);
        paintCrackedGlass(painter, hit, 0.9 * (1 - t), seed + 70);
      }
    },
    bounds: airBounds,
  },
});

// --- Chilling Winds -----------------------------------------------------

const CHILL_SECONDS = 0.5;
/** The frost breath: how many puffs, how high they curl, px, and how long one takes, s. */
const BREATHS = 4;
const BREATH_RISE = 10;
const BREATH_SECONDS = 1;

export const CHILLING_WINDS: SkillSignature = capped({
  impact: {
    life: () => CHILL_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      // A cold-white swirl round the target, low and tight.
      const t = frame.reducedMotion ? 0.5 : clamp01(frame.age / CHILL_SECONDS);
      const fade = frame.reducedMotion ? 0.6 : Math.sin(Math.PI * t);
      const turn = -TURN * easeOut(t);
      paintSwirl(painter, frame.at, ADJACENT * 0.6, turn, 10, 6, fade, frame.seed, FROST);
      for (const hit of frame.hits) {
        // Frost catches on each foe it struck.
        const chest = chestOf(hit);
        for (let glint = 0; glint < 4; glint += 1) {
          painter.fillStyle(FROST, 0.8 * fade);
          painter.fillCircle(
            chest.x + (noise(frame.seed, 1000 + glint) - 0.5) * 12,
            chest.y + (noise(frame.seed, 1010 + glint) - 0.5) * 12,
            0.9,
          );
        }
      }
    },
    bounds: adjacentBounds,
  },
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // Faint frost breath curling up from the left shoulder slot, cool white and small.
      const mouth = shoulder(frame.at, frame.radius, frame.tall, -1);
      const time = elapsed(frame);
      // A thin cold streak curling up and out, and puffs riding it, growing and thinning.
      const curl = (rise: number): Point => ({
        x: mouth.x - rise * BREATH_RISE * 0.6 + Math.sin(rise * Math.PI) * 2,
        y: mouth.y - rise * BREATH_RISE,
      });
      painter.lineStyle(0.7, FROST, 0.4);
      painter.strokePoints(
        Array.from({ length: 7 }, (_, step) => curl(step / 6)),
        false,
      );
      for (let breath = 0; breath < BREATHS; breath += 1) {
        const rise = (time / BREATH_SECONDS + breath / BREATHS) % 1;
        const puff = curl(rise);
        painter.fillStyle(FROST, 0.9 - 0.45 * rise);
        painter.fillCircle(puff.x, puff.y, (1.8 + 2 * rise) / 2);
      }
    },
    bounds: bodyBounds(1.05, BREATH_RISE + 4),
  },
});

// --- Glyph of Swiftness -------------------------------------------------

/** The glyph spins a turn each 0.6 s: Immolation's counterpart, but fast. */
const SWIFT_PACE = TURN / 0.6;
/** Its six commas, and how far each one's sliver sweeps behind its bead, rad, once drawn. */
const SWIFT_COMMAS = 6;
const SWIFT_SWEEP = 0.7;
const SWIFT_DRAW_SECONDS = 0.3;
/** The inner ring, as a share of the outer. */
const SWIFT_INNER = 0.78;

export const GLYPH_OF_SWIFTNESS: SkillSignature = {
  onBody: {
    paintUnder(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // A pale wind glyph on the feet ellipse, drawing itself as cast, then spinning fast.
      const feet = feetOf(frame);
      const time = elapsed(frame);
      const drawn = frame.reducedMotion ? 1 : clamp01(time / SWIFT_DRAW_SECONDS);
      const spin = time * SWIFT_PACE;
      painter.fillStyle(GLOW, 0.14 * drawn);
      painter.fillPoints(along(feet, 0, TURN, 24), true);
      painter.lineStyle(1.8, WIND, 0.9);
      painter.strokePoints(along(feet, spin, spin + TURN * drawn, 25), drawn === 1);
      painter.lineStyle(1.1, GLOW, 0.74);
      painter.strokePoints(along(feet, -spin, -spin + TURN * drawn, 25, SWIFT_INNER), drawn === 1);
      // Six tangential commas between the rings, a white bead with a pale sliver swept
      // behind it, the sliver stretching as the glyph spins up.
      const sweep = SWIFT_SWEEP * (0.43 + 0.57 * drawn);
      for (let comma = 0; comma < SWIFT_COMMAS * drawn; comma += 1) {
        const head = spin + (TURN * comma) / SWIFT_COMMAS;
        painter.lineStyle(1.4, PALE, 0.85);
        painter.strokePoints(along(feet, head - sweep, head, 6, 0.89), false);
        const bead = on(feet, head, 0.89);
        painter.fillStyle(CORE, 1);
        painter.fillCircle(bead.x, bead.y, 1);
      }
    },
    paintOver: none,
    bounds: bodyBounds(1.46, 2),
  },
};

export const AIR_STATUSES_SIGNATURES: SignatureTable = {
  // Air Magic enchantments, hexes and glyph (#5293).
  "elementalist.windborne-speed": WINDBORNE_SPEED,
  "elementalist.gust": GUST,
  "elementalist.storm-djinns-haste": STORM_DJINNS_HASTE,
  "elementalist.glimmering-mark": GLIMMERING_MARK,
  "elementalist.lightning-surge": LIGHTNING_SURGE,
  "elementalist.chilling-winds": CHILLING_WINDS,
  "elementalist.glyph-of-swiftness": GLYPH_OF_SWIFTNESS,
};
