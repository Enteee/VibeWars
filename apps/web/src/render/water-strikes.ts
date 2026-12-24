/**
 * Water Magic's strikes and shots (#5296, ADR-0070), slice 7 of #5273: a
 * look per skill in the water family's language: white ice with a deep
 * teal shadow, shards, frost creep, mist and ripples. Water is crystalline
 * and heavy: hard edges that shatter, against Fire's licks and Air's
 * flicker. Blue marks friends, so it is never large: saturated blue shows only
 * in thin highlights, and the colour guard (`SATURATED_BLUE`) holds every
 * Water art to it.
 *
 * The slow hexes share one read on the body: frost creeping up the lower
 * legs, a small band of crystals at the feet with faint mist off it, each
 * hex with its own crystal. Ice keeps a teal shadow edge so it reads on
 * pale stone, and mist a lit edge so it reads on the darkest floor (#5289).
 *
 * Every look is pure: the same frame paints the same shapes. Under reduced
 * motion each holds one still frame: no scatter, no spin, no flash, and
 * Shatterstone's block is shown fully cracked.
 */

import { axesOf, offset, paintShotShadow, tailOf } from "./air-strikes.js";
import { noise } from "./meteor-shower.js";
import {
  ageOf,
  bodyBounds,
  boundsAround,
  capped,
  chestOf,
  clamp01,
  easeOut,
  elapsed,
  feetOf,
  headOf,
  holds,
  none,
  on,
  spent,
  TURN,
} from "./signature-kit.js";
import type {
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  ProjectileFrame,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/** The water family's colours (docs/art/5273-water-strikes-study.md): white ice over a teal shadow, blue only thin. */
export const ICE = 0xeef7f8;
export const CYAN = 0xc4e3e6;
export const TEAL = 0x3f8a94;
export const DEEP_TEAL = 0x1e4a53;
export const MIST = 0xdbe6e8;
/** The one saturated blue, for thin glints only. */
export const GLINT = 0x5a8dff;

/**
 * The colour guard's band (#5296): a fill in this hue range, past this
 * saturation, is saturated blue. Blue marks friends, so no Water art fills
 * more than a glint with it; later Water slices test against the same band.
 */
export const SATURATED_BLUE = { fromHue: 210, toHue: 250, saturation: 0.6 } as const;

/** How long a cold hit's shards fly and its mist hangs, s. */
const SHATTER_SECONDS = 0.45;

// --- The shared pieces --------------------------------------------------

/**
 * Ice shattering at `at` (#5296), `t` 0..1 through it: `count` angular
 * shards flung out to `reach` px, tumbling and fading, each a white facet
 * over a teal shadow facet so it reads on pale stone. `size` is a shard's
 * length, px. Later Water slices reuse it.
 */
export function iceShards(
  painter: SignaturePainter,
  at: Point,
  count: number,
  reach: number,
  t: number,
  seed: number,
  size = 4,
): void {
  const fade = 1 - clamp01(t);
  if (fade <= 0) {
    return;
  }
  const out = easeOut(clamp01(t));
  for (let shard = 0; shard < count; shard += 1) {
    const angle = (TURN * (shard + noise(seed, 500 + shard) * 0.7)) / count;
    const far = reach * (0.45 + 0.55 * noise(seed, 520 + shard)) * out;
    // Thrown out and falling: a shard drops as it goes.
    const centre = {
      x: at.x + Math.cos(angle) * far,
      y: at.y + Math.sin(angle) * far * 0.6 + 10 * out * out,
    };
    const spin = angle + 4 * out * (noise(seed, 540 + shard) - 0.5);
    const length = size * (0.6 + 0.6 * noise(seed, 560 + shard));
    const tip = { x: centre.x + Math.cos(spin) * length, y: centre.y + Math.sin(spin) * length };
    const tail = { x: centre.x - Math.cos(spin) * length, y: centre.y - Math.sin(spin) * length };
    const side = { x: -Math.sin(spin) * length * 0.4, y: Math.cos(spin) * length * 0.4 };
    painter.fillStyle(TEAL, 0.85 * fade);
    painter.fillTriangle(tip.x, tip.y, tail.x, tail.y, centre.x + side.x, centre.y + side.y);
    painter.fillStyle(ICE, fade);
    painter.fillTriangle(tip.x, tip.y, tail.x, tail.y, centre.x - side.x, centre.y - side.y);
  }
}

/** A cold mist puff round `at`, `radius` across at `alpha`, with a lit rim for dark floors (#5289). */
export function paintMist(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  alpha: number,
  seed: number,
): void {
  if (alpha <= 0) {
    return;
  }
  for (let puff = 0; puff < 4; puff += 1) {
    const angle = TURN * noise(seed, 600 + puff);
    const centre = {
      x: at.x + Math.cos(angle) * radius * 0.45,
      y: at.y + Math.sin(angle) * radius * 0.25,
    };
    const round = radius * (0.35 + 0.2 * noise(seed, 610 + puff));
    painter.fillStyle(MIST, 0.22 * alpha);
    painter.fillCircle(centre.x, centre.y, round);
    painter.lineStyle(0.8, ICE, 0.35 * alpha);
    painter.strokeCircle(centre.x, centre.y, round);
  }
}

/** A faceted ice crystal standing at `at`: `tall` px high, `wide` across, leaning `lean` rad. */
export function paintCrystal(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  wide: number,
  lean: number,
  alpha: number,
): void {
  const tip = { x: at.x + Math.sin(lean) * tall, y: at.y - Math.cos(lean) * tall };
  painter.fillStyle(TEAL, 0.9 * alpha);
  painter.fillTriangle(at.x - wide, at.y, at.x, at.y + wide * 0.4, tip.x, tip.y);
  painter.fillStyle(ICE, alpha);
  painter.fillTriangle(at.x, at.y + wide * 0.4, at.x + wide, at.y, tip.x, tip.y);
}

/** A six-armed snowflake at `at`, `size` px across, turned `turn` rad. */
export function paintFlake(
  painter: SignaturePainter,
  at: Point,
  size: number,
  turn: number,
  alpha: number,
): void {
  painter.lineStyle(0.8, ICE, alpha);
  for (let arm = 0; arm < 3; arm += 1) {
    const angle = turn + (arm * Math.PI) / 3;
    painter.lineBetween(
      at.x - Math.cos(angle) * size,
      at.y - Math.sin(angle) * size,
      at.x + Math.cos(angle) * size,
      at.y + Math.sin(angle) * size,
    );
  }
}

/** The crystal each slow hex grows at the feet, so two hexes stay told apart (slice 8 adds three, #5299). */
export type Crystal = "shard" | "spike" | "flake" | "rime" | "needle" | "pane";

/** How many crystals ring the feet, and how high frost creeps up the legs, in body radii. */
const CREEP_CRYSTALS = 7;
const CREEP_RISE = 0.55;
/** How long the frost takes to creep up after the hex lands, s. */
const CREEP_SECONDS = 0.4;
/** The mist curling off it: one curl's rise, px, and how long it takes, s. */
const CREEP_MIST_RISE = 9;
const CREEP_MIST_SECONDS = 1.6;

/**
 * The slow read (#5296): frost creeping up the lower legs, a small band of
 * `crystal` at the feet with faint mist curling off it. The far half goes
 * under the body (`back`), the near half over it.
 */
function paintFrostCreep(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  crystal: Crystal,
  back: boolean,
): void {
  if (!holds(frame)) {
    return;
  }
  const r = frame.radius;
  const feet = feetOf(frame);
  const time = elapsed(frame);
  const grown = frame.reducedMotion ? 1 : easeOut(clamp01(time / CREEP_SECONDS));
  for (let index = 0; index < CREEP_CRYSTALS; index += 1) {
    const angle = (TURN * (index + 0.5 * noise(frame.seed, 700 + index))) / CREEP_CRYSTALS;
    if (Math.sin(angle) < 0 !== back) {
      continue;
    }
    const base = on(feet, angle, 0.8);
    const lean = Math.cos(angle) * 0.5;
    const tall = r * CREEP_RISE * (0.6 + 0.5 * noise(frame.seed, 710 + index)) * grown;
    if (crystal === "shard") {
      // Jagged shards, thin and tall, leaning out.
      paintCrystal(painter, base, tall * 1.2, r * 0.12, lean * 1.4, 0.9);
    } else if (crystal === "spike") {
      // Stubby spikes, broad and low.
      paintCrystal(painter, base, tall * 0.7, r * 0.2, lean * 0.3, 0.9);
    } else if (crystal === "rime") {
      // Thick rounded rime: a low mound with a white cap, its teal edge under it.
      painter.fillStyle(DEEP_TEAL, 0.7);
      painter.fillCircle(base.x, base.y + 0.5, r * 0.22 * grown + 0.5);
      painter.fillStyle(ICE, 0.95);
      painter.fillCircle(base.x, base.y - tall * 0.2, r * 0.2 * grown);
    } else if (crystal === "needle") {
      // Needles: as tall as a shard, hair-thin.
      paintCrystal(painter, base, tall * 1.2, r * 0.05, lean * 1.4, 0.95);
    } else if (crystal === "pane") {
      // Flat glassy panes: a square-topped slab, face lit, edge teal.
      const wide = r * 0.18;
      const top = base.y - tall * 0.8;
      painter.fillStyle(TEAL, 0.85);
      painter.fillPoints(
        [
          { x: base.x + wide, y: base.y },
          { x: base.x + wide * 1.3, y: base.y - 1 },
          { x: base.x + wide * 1.3, y: top - 1 },
          { x: base.x + wide, y: top },
        ],
        true,
      );
      painter.fillStyle(CYAN, 0.75);
      painter.fillPoints(
        [
          { x: base.x - wide, y: base.y },
          { x: base.x + wide, y: base.y },
          { x: base.x + wide, y: top },
          { x: base.x - wide, y: top },
        ],
        true,
      );
      painter.lineStyle(0.6, 0xffffff, 0.9);
      painter.lineBetween(base.x - wide, top, base.x + wide, top);
    } else {
      // Thin frost: a low crystal and a flake over it.
      paintCrystal(painter, base, tall * 0.4, r * 0.1, lean, 0.7);
      paintFlake(painter, { x: base.x, y: base.y - tall * 0.6 }, r * 0.12, angle, 0.8 * grown);
    }
  }
  if (back) {
    return;
  }
  // Faint mist curling off the frost.
  for (let curl = 0; curl < 2; curl += 1) {
    const rise = (time / CREEP_MIST_SECONDS + curl / 2) % 1;
    const at = on(feet, Math.PI * (0.25 + 0.5 * curl), 0.7, rise * CREEP_MIST_RISE);
    painter.fillStyle(MIST, 0.3 * (1 - rise) * grown);
    painter.fillCircle(at.x, at.y, 1.5 + 2 * rise);
  }
}

/** The slow read for one crystal, as a status's look on its body. */
export function frostCreep(crystal: Crystal): OnBodyArt {
  return {
    paintUnder(painter, frame) {
      paintFrostCreep(painter, frame, crystal, true);
    },
    paintOver(painter, frame) {
      paintFrostCreep(painter, frame, crystal, false);
    },
    bounds: bodyBounds(1.3, 4),
  };
}

/** A cold hit on `hit`: its shards flung from the chest and a mist puff. */
function paintColdHit(
  painter: SignaturePainter,
  hit: ImpactHit,
  frame: ImpactFrame,
  seed: number,
  count = 7,
): void {
  const t = ageOf(frame) / SHATTER_SECONDS;
  const chest = chestOf(hit);
  paintMist(painter, chest, 12 + 6 * easeOut(clamp01(t)), 1 - clamp01(t), seed);
  iceShards(painter, chest, count, 18, t, seed);
}

/** A strike's ground ripple at a body's feet: a teal-edged ring spreading out and fading. */
export function paintRipple(painter: SignaturePainter, at: Point, t: number, reach = 16): void {
  const out = easeOut(clamp01(t));
  const fade = 1 - clamp01(t);
  if (fade <= 0) {
    return;
  }
  painter.lineStyle(1.6, TEAL, 0.5 * fade);
  painter.strokePoints(ellipse(at, 4 + reach * out, 0.5), true);
  painter.lineStyle(0.8, ICE, 0.7 * fade);
  painter.strokePoints(ellipse(at, 3 + reach * out, 0.5), true);
}

/** An ellipse of `radius` across round `at`, squashed to `deep` of it. */
export function ellipse(at: Point, radius: number, deep: number): Point[] {
  return Array.from({ length: 20 }, (_, index) => {
    const angle = (TURN * index) / 20;
    return { x: at.x + Math.cos(angle) * radius, y: at.y + Math.sin(angle) * radius * deep };
  });
}

/** A Water strike's box: its bodies' reach round it. */
const waterBounds = boundsAround;

/** The clock a shot turns by: held under reduced motion. */
function spinClock(frame: ProjectileFrame): number {
  return frame.reducedMotion ? 0 : frame.clock;
}

// --- Shard Storm --------------------------------------------------------

const SHARD_LENGTH = 7;
const SHARD_SPIN = 9;

export const SHARD_STORM: SkillSignature = capped({
  projectile: {
    paintGround(painter, frame) {
      paintShotShadow(painter, frame, 2.5);
    },
    paintAir(painter, frame) {
      // A spinning ice shard, glinting each time its face turns to the light.
      const turn = spinClock(frame) * SHARD_SPIN;
      const squash = Math.abs(Math.cos(turn));
      const axes = axesOf(frame.heading);
      const tip = offset(frame.at, axes, -SHARD_LENGTH, 0);
      const tail = offset(frame.at, axes, SHARD_LENGTH * 0.7, 0);
      const up = offset(frame.at, axes, 0, 2.6 * (0.3 + 0.7 * squash));
      const down = offset(frame.at, axes, 0, -2.6 * (0.3 + 0.7 * squash));
      painter.fillStyle(TEAL, 0.95);
      painter.fillTriangle(tip.x, tip.y, tail.x, tail.y, down.x, down.y);
      painter.fillStyle(ICE, 1);
      painter.fillTriangle(tip.x, tip.y, tail.x, tail.y, up.x, up.y);
      // A thin cold trail of glitter behind it.
      const trail = tailOf(frame, 18);
      for (let mote = 1; mote <= 3; mote += 1) {
        const at = offset(frame.at, axes, (trail * mote) / 3, 0);
        painter.fillStyle(CYAN, 0.5 * (1 - mote / 4));
        painter.fillCircle(at.x, at.y, 1);
      }
      if (squash > 0.92) {
        painter.lineStyle(0.8, GLINT, 0.9);
        painter.lineBetween(up.x, up.y, tip.x, tip.y);
      }
    },
  },
  impact: {
    life: () => SHATTER_SECONDS,
    paintGround(painter, frame) {
      for (const hit of frame.hits) {
        paintRipple(painter, hit.at, ageOf(frame) / SHATTER_SECONDS, 10);
      }
    },
    paintAir(painter, frame) {
      // It shatters on the chest.
      for (const [index, hit] of frame.hits.entries()) {
        paintColdHit(painter, hit, frame, frame.seed * 31 + index);
      }
    },
    bounds: waterBounds,
  },
  onBody: frostCreep("shard"),
});

// --- Water Trident ------------------------------------------------------

const TRIDENT_LENGTH = 14;
const TRIDENT_SECONDS = 0.5;

/** A splash of droplets thrown up off `at`, `t` 0..1 through it. */
function paintSplash(
  painter: SignaturePainter,
  at: Point,
  t: number,
  seed: number,
  count = 9,
): void {
  const fade = 1 - clamp01(t);
  if (t < 0 || fade <= 0) {
    return;
  }
  for (let drop = 0; drop < count; drop += 1) {
    const angle = Math.PI * (1.1 + (0.8 * (drop + noise(seed, 800 + drop))) / count);
    const speed = 16 + 10 * noise(seed, 820 + drop);
    const x = at.x + Math.cos(angle) * speed * t;
    // Up and back down: a drop arcs.
    const y = at.y + Math.sin(angle) * speed * t * 1.4 + 30 * t * t;
    painter.fillStyle(drop % 3 === 0 ? CYAN : ICE, fade);
    painter.fillCircle(x, y, 1.2);
  }
}

/** A wave crest rising over `hit` and toppling it the way the trident flew. */
function paintCrest(painter: SignaturePainter, hit: ImpactHit, t: number, toward: number): void {
  const fade = 1 - clamp01(t);
  if (fade <= 0) {
    return;
  }
  const rise = Math.sin(Math.PI * clamp01(t));
  const points: Point[] = [];
  for (let step = 0; step <= 8; step += 1) {
    const s = step / 8;
    points.push({
      x: hit.at.x + toward * (s - 0.5) * 22,
      y: hit.at.y - hit.tall * 0.8 * rise * Math.sin(Math.PI * s ** 0.8),
    });
  }
  painter.lineStyle(3, TEAL, 0.6 * fade);
  painter.strokePoints(points, false);
  painter.lineStyle(1.4, ICE, 0.9 * fade);
  painter.strokePoints(points, false);
}

export const WATER_TRIDENT: SkillSignature = capped({
  projectile: {
    paintGround(painter, frame) {
      paintShotShadow(painter, frame, 2.5);
    },
    paintAir(painter, frame) {
      // A three-pronged water spear with a spray trail.
      const axes = axesOf(frame.heading);
      const head = offset(frame.at, axes, -TRIDENT_LENGTH * 0.5, 0);
      const butt = offset(frame.at, axes, TRIDENT_LENGTH * 0.5, 0);
      painter.lineStyle(2, TEAL, 0.95);
      painter.lineBetween(butt.x, butt.y, head.x, head.y);
      painter.lineStyle(1, ICE, 1);
      painter.lineBetween(butt.x, butt.y, head.x, head.y);
      const left = offset(head, axes, 0, -3);
      const right = offset(head, axes, 0, 3);
      painter.lineStyle(1.2, ICE, 1);
      painter.lineBetween(left.x, left.y, right.x, right.y);
      for (const across of [-3, 0, 3]) {
        const root = offset(head, axes, 0, across);
        const tip = offset(head, axes, across === 0 ? -6 : -4.5, across);
        painter.lineBetween(root.x, root.y, tip.x, tip.y);
      }
      const trail = tailOf(frame, 20);
      const turn = spinClock(frame) * 6;
      for (let drop = 0; drop < 5; drop += 1) {
        const back = TRIDENT_LENGTH * 0.5 + (trail * (drop + 1)) / 5;
        const across = Math.sin(turn + drop * 1.7) * (1 + drop * 0.6);
        const at = offset(frame.at, axes, back, across);
        painter.fillStyle(drop % 2 === 0 ? CYAN : ICE, 0.7 * (1 - drop / 5));
        painter.fillCircle(at.x, at.y, 1.1);
      }
    },
  },
  impact: {
    life: () => TRIDENT_SECONDS,
    paintGround(painter, frame) {
      for (const hit of frame.hits) {
        paintRipple(painter, hit.at, ageOf(frame) / TRIDENT_SECONDS, 18);
      }
    },
    paintAir(painter, frame) {
      // A splash on each foe it hit, up to three; a knocked one goes under a wave crest.
      const t = ageOf(frame) / TRIDENT_SECONDS;
      const toward = (frame.caster?.x ?? frame.at.x - 1) < frame.at.x ? 1 : -1;
      for (const [index, hit] of frame.hits.slice(0, 3).entries()) {
        paintSplash(painter, chestOf(hit), t, frame.seed * 13 + index);
        if (hit.knocked) {
          paintCrest(painter, hit, t, toward);
        }
      }
    },
    bounds: waterBounds,
  },
});

// --- Ice Spear ----------------------------------------------------------

const SPEAR_LENGTH = 20;
/** How long the spear stays lodged before it shatters, s. */
const SPEAR_LODGED = 0.15;

export const ICE_SPEAR: SkillSignature = capped({
  projectile: {
    paintGround(painter, frame) {
      paintShotShadow(painter, frame, 2);
    },
    paintAir(painter, frame) {
      // A long frosted spear with a mist wake.
      const axes = axesOf(frame.heading);
      const wake = tailOf(frame, 26);
      for (let puff = 1; puff <= 4; puff += 1) {
        const at = offset(frame.at, axes, SPEAR_LENGTH * 0.5 + (wake * puff) / 4, 0);
        painter.fillStyle(MIST, 0.25 * (1 - puff / 5));
        painter.fillCircle(at.x, at.y, 1.5 + puff * 0.8);
      }
      const tip = offset(frame.at, axes, -SPEAR_LENGTH * 0.5, 0);
      const tail = offset(frame.at, axes, SPEAR_LENGTH * 0.5, 0);
      const up = offset(frame.at, axes, -SPEAR_LENGTH * 0.15, -2.2);
      const down = offset(frame.at, axes, -SPEAR_LENGTH * 0.15, 2.2);
      painter.fillStyle(TEAL, 0.95);
      painter.fillTriangle(tip.x, tip.y, tail.x, tail.y, down.x, down.y);
      painter.fillStyle(ICE, 1);
      painter.fillTriangle(tip.x, tip.y, tail.x, tail.y, up.x, up.y);
      painter.lineStyle(0.6, GLINT, 0.8);
      painter.lineBetween(tip.x, tip.y, up.x, up.y);
    },
  },
  impact: {
    life: () => SPEAR_LODGED + SHATTER_SECONDS,
    paintGround(painter, frame) {
      for (const hit of frame.hits) {
        paintRipple(painter, hit.at, ageOf(frame) / (SPEAR_LODGED + SHATTER_SECONDS), 12);
      }
    },
    paintAir(painter, frame) {
      // It lodges in the chest, pointing back to its caster, then shatters.
      const age = ageOf(frame);
      for (const [index, hit] of frame.hits.entries()) {
        const chest = chestOf(hit);
        const from = frame.caster ?? { x: chest.x - 1, y: chest.y };
        const heading = Math.atan2(chest.y - from.y, chest.x - from.x);
        if (age < SPEAR_LODGED) {
          const axes = axesOf(heading);
          const butt = offset(chest, axes, SPEAR_LENGTH * 0.6, 0);
          painter.lineStyle(2.4, TEAL, 0.9);
          painter.lineBetween(butt.x, butt.y, chest.x, chest.y);
          painter.lineStyle(1.2, ICE, 1);
          painter.lineBetween(butt.x, butt.y, chest.x, chest.y);
        }
        const t = (age - SPEAR_LODGED) / SHATTER_SECONDS;
        if (t >= 0 || frame.reducedMotion) {
          const seed = frame.seed * 29 + index;
          paintMist(painter, chest, 14, 1 - clamp01(t), seed);
          iceShards(painter, chest, 9, 22, Math.max(0, t), seed, 5);
        }
      }
    },
    bounds: waterBounds,
  },
});

// --- Ice Spikes ---------------------------------------------------------

const SPIKES = 5;
const SPIKES_RISE = 0.12;
const SPIKES_HOLD = 0.3;
const SPIKES_SECONDS = 0.55;

export const ICE_SPIKES: SkillSignature = capped({
  impact: {
    life: () => SPIKES_SECONDS,
    paintGround(painter, frame) {
      // Ice spikes erupt from the ground under each foe, stab up, then break.
      const age = ageOf(frame);
      const up = easeOut(clamp01(age / SPIKES_RISE));
      const gone = clamp01((age - SPIKES_HOLD) / (SPIKES_SECONDS - SPIKES_HOLD));
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 19 + index;
        paintRipple(painter, hit.at, age / SPIKES_SECONDS, 14);
        if (gone >= 1) {
          continue;
        }
        for (let spike = 0; spike < SPIKES; spike += 1) {
          const angle = (TURN * (spike + noise(seed, 900 + spike) * 0.6)) / SPIKES;
          const base = {
            x: hit.at.x + Math.cos(angle) * 9,
            y: hit.at.y + Math.sin(angle) * 5,
          };
          const tall = (12 + 10 * noise(seed, 910 + spike)) * up * (1 - gone * 0.6);
          paintCrystal(painter, base, tall, 3, Math.cos(angle) * 0.35, 1 - gone);
        }
      }
    },
    paintAir(painter, frame) {
      // The spikes break into shards as they go.
      const age = ageOf(frame);
      const t = (age - SPIKES_HOLD) / (SPIKES_SECONDS - SPIKES_HOLD);
      if (t < 0) {
        return;
      }
      for (const [index, hit] of frame.hits.entries()) {
        iceShards(painter, { x: hit.at.x, y: hit.at.y - 8 }, 6, 16, t, frame.seed * 23 + index, 3);
      }
    },
    bounds: waterBounds,
  },
  onBody: frostCreep("spike"),
});

// --- Shatterstone -------------------------------------------------------

/** How long the block takes to close round the body as the hex lands, s. */
const BLOCK_SECONDS = 0.2;
const BURST_SECONDS = 0.55;
/** How many cracks the block shows by its end, and how many it starts with. */
const BLOCK_CRACKS = 7;

/**
 * The ice block half encasing a body at `at`, `tall` high and `radius`
 * round: from the feet to half its height, `closed` 0..1 grown, with
 * `cracks` cracks across it.
 */
function paintBlock(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  radius: number,
  closed: number,
  cracks: number,
  seed: number,
): void {
  const wide = radius * 1.15;
  const top = at.y - tall * 0.5 * closed;
  const bottom = at.y + radius * 0.35;
  // A translucent faceted block: the body stays seen through it.
  painter.fillStyle(CYAN, 0.32);
  painter.fillPoints(
    [
      { x: at.x - wide, y: bottom },
      { x: at.x - wide * 0.9, y: top + 3 },
      { x: at.x - wide * 0.3, y: top },
      { x: at.x + wide * 0.6, y: top + 1 },
      { x: at.x + wide, y: top + 4 },
      { x: at.x + wide * 0.95, y: bottom },
    ],
    true,
  );
  painter.fillStyle(DEEP_TEAL, 0.3);
  painter.fillPoints(
    [
      { x: at.x + wide * 0.35, y: bottom },
      { x: at.x + wide * 0.6, y: top + 1 },
      { x: at.x + wide, y: top + 4 },
      { x: at.x + wide * 0.95, y: bottom },
    ],
    true,
  );
  painter.lineStyle(1, ICE, 0.85);
  painter.strokePoints(
    [
      { x: at.x - wide, y: bottom },
      { x: at.x - wide * 0.9, y: top + 3 },
      { x: at.x - wide * 0.3, y: top },
      { x: at.x + wide * 0.6, y: top + 1 },
      { x: at.x + wide, y: top + 4 },
      { x: at.x + wide * 0.95, y: bottom },
    ],
    false,
  );
  for (let crack = 0; crack < cracks; crack += 1) {
    const x = at.x + (noise(seed, 1000 + crack) - 0.5) * wide * 1.6;
    const y = top + (bottom - top) * (0.15 + 0.7 * noise(seed, 1010 + crack));
    const points = [0, 1, 2, 3].map((step) => ({
      x: x + (noise(seed, 1020 + crack * 4 + step) - 0.5) * 6 * step,
      y: y + step * 2.2 - 3,
    }));
    painter.lineStyle(0.9, DEEP_TEAL, 0.8);
    painter.strokePoints(points, false);
    painter.lineStyle(0.5, ICE, 0.9);
    painter.strokePoints(
      points.map((point) => ({ x: point.x + 0.6, y: point.y })),
      false,
    );
  }
}

/** Whether `frame` is the hex going on, rather than the burst it ends in. */
function goesOn(frame: ImpactFrame): boolean {
  return frame.hits.some((hit) => hit.marked);
}

export const SHATTERSTONE: SkillSignature = capped({
  impact: {
    life: (frame) => (goesOn(frame) ? BLOCK_SECONDS + 0.2 : BURST_SECONDS),
    paintGround(painter, frame) {
      const age = ageOf(frame);
      const life = goesOn(frame) ? BLOCK_SECONDS + 0.2 : BURST_SECONDS;
      for (const hit of frame.hits) {
        paintRipple(painter, hit.at, age / life, goesOn(frame) ? 10 : 28);
      }
    },
    paintAir(painter, frame) {
      const age = ageOf(frame);
      if (goesOn(frame)) {
        // A heavy cold hit, and the ice closes round the body.
        for (const [index, hit] of frame.hits.entries()) {
          if (hit.marked) {
            const closed = easeOut(clamp01(age / BLOCK_SECONDS));
            paintBlock(painter, hit.at, hit.tall, hit.tall / 2, closed, 0, frame.seed + index);
          }
          paintColdHit(painter, hit, frame, frame.seed * 37 + index, 5);
        }
        return;
      }
      // The block explodes into large shards off the bearer, and the burst catches all nearby.
      const t = age / BURST_SECONDS;
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 41 + index;
        const chest = { x: hit.at.x, y: hit.at.y - hit.tall * 0.3 };
        paintMist(painter, chest, 18 + 10 * easeOut(clamp01(t)), 1 - clamp01(t), seed);
        iceShards(
          painter,
          chest,
          index === 0 ? 12 : 5,
          index === 0 ? 34 : 18,
          t,
          seed,
          index === 0 ? 7 : 4,
        );
      }
    },
    bounds: waterBounds,
  },
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // The block cracks more and more as its end nears: the countdown is the read.
      const cracked = frame.reducedMotion ? 1 : spent(frame);
      const cracks = 1 + Math.round((BLOCK_CRACKS - 1) * cracked);
      paintBlock(painter, frame.at, frame.tall, frame.radius, 1, cracks, frame.seed);
    },
    bounds: bodyBounds(1.2, 8),
  },
});

// --- Mind Freeze --------------------------------------------------------

const FREEZE_SECONDS = 0.45;

/** A frost bloom: `arms` ice needles out from `at`, `reach` px, at `alpha`. */
function paintBloom(
  painter: SignaturePainter,
  at: Point,
  arms: number,
  reach: number,
  alpha: number,
  seed: number,
): void {
  for (let arm = 0; arm < arms; arm += 1) {
    const angle = (TURN * (arm + 0.3 * noise(seed, 1100 + arm))) / arms;
    const tip = { x: at.x + Math.cos(angle) * reach, y: at.y + Math.sin(angle) * reach * 0.7 };
    const side = { x: -Math.sin(angle) * 1.4, y: Math.cos(angle) * 1.4 };
    painter.fillStyle(arm % 2 === 0 ? ICE : CYAN, alpha);
    painter.fillTriangle(at.x + side.x, at.y + side.y, at.x - side.x, at.y - side.y, tip.x, tip.y);
  }
}

/** A frozen crown over `head`: a ring of short upright ice points. */
function paintCrown(painter: SignaturePainter, head: Point, alpha: number, seed: number): void {
  for (let point = 0; point < 5; point += 1) {
    const x = head.x + (point - 2) * 3;
    const y = head.y - 4 + Math.abs(point - 2) * 0.8;
    paintCrystal(
      painter,
      { x, y },
      4 + 2 * noise(seed, 1200 + point),
      1.3,
      (point - 2) * 0.15,
      alpha,
    );
  }
}

export const MIND_FREEZE: SkillSignature = capped({
  impact: {
    life: () => FREEZE_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      // Frost blooms at the head; on the bonus, a frozen crown flashes over it.
      const age = ageOf(frame);
      const t = clamp01(age / FREEZE_SECONDS);
      for (const [index, hit] of frame.hits.entries()) {
        const head = headOf(hit);
        const seed = frame.seed * 43 + index;
        paintBloom(painter, head, 8, 5 + 6 * easeOut(clamp01(age / 0.15)), 1 - t, seed);
        paintMist(painter, head, 10, 1 - t, seed);
        if (hit.damage >= 2) {
          paintCrown(painter, head, frame.reducedMotion ? 0.8 : 1 - t, seed);
        }
      }
    },
    bounds: waterBounds,
  },
  onBody: {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      // A frost rime over the head and shoulders: small crystals along their line.
      const r = frame.radius;
      const grown = frame.reducedMotion ? 1 : easeOut(clamp01(elapsed(frame) / CREEP_SECONDS));
      const head = { x: frame.at.x, y: frame.at.y - frame.tall * 0.95 };
      for (let rime = 0; rime < 7; rime += 1) {
        const s = rime / 6;
        const at = {
          x: head.x + (s - 0.5) * r * 1.8,
          y: head.y + Math.abs(s - 0.5) * frame.tall * 0.35,
        };
        const tall = (2 + 2.5 * noise(frame.seed, 1300 + rime)) * grown;
        paintCrystal(painter, at, tall, 1.2, (s - 0.5) * 0.8, 0.85);
      }
      paintMist(painter, head, 6, 0.6 * grown, frame.seed);
    },
    bounds: bodyBounds(1.05, 8),
  },
});

// --- Steam --------------------------------------------------------------

const STEAM_SECONDS = 0.55;

export const STEAM: SkillSignature = capped({
  impact: {
    life: () => STEAM_SECONDS,
    paintGround(painter, frame) {
      for (const hit of frame.hits) {
        paintRipple(painter, hit.at, ageOf(frame) / STEAM_SECONDS, 10);
      }
    },
    paintAir(painter, frame) {
      // A cold hit with mist; on a burning foe, fire meets water: a white steam cloud hisses off it.
      const age = ageOf(frame);
      const t = clamp01(age / STEAM_SECONDS);
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 47 + index;
        paintColdHit(painter, hit, frame, seed, 4);
        if (!hit.burned && hit.damage < 2) {
          continue;
        }
        for (let cloud = 0; cloud < 6; cloud += 1) {
          const rise = easeOut(t) * (14 + 10 * noise(seed, 1400 + cloud));
          const at = {
            x: hit.at.x + (noise(seed, 1410 + cloud) - 0.5) * 22 * (0.5 + t),
            y: hit.at.y - hit.tall * 0.5 - rise,
          };
          const round = 5 + 5 * t + 2 * noise(seed, 1420 + cloud);
          painter.fillStyle(ICE, 0.45 * (1 - t));
          painter.fillCircle(at.x, at.y, round);
        }
      }
    },
    bounds: waterBounds,
  },
});

// --- Icy Prism ----------------------------------------------------------

const PRISM_SECONDS = 0.5;

export const ICY_PRISM: SkillSignature = capped({
  impact: {
    life: () => PRISM_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      // An ice prism forms over the foe and refracts thin beams; on a splash, one to each foe.
      const [target, ...splashed] = frame.hits;
      if (target === undefined) {
        return;
      }
      const age = ageOf(frame);
      const t = clamp01(age / PRISM_SECONDS);
      const fade = 1 - t;
      const formed = easeOut(clamp01(age / 0.12));
      const prism = { x: target.at.x, y: target.at.y - target.tall - 8 };
      const size = 5 * formed;
      painter.fillStyle(TEAL, 0.9 * fade);
      painter.fillTriangle(
        prism.x,
        prism.y - size,
        prism.x,
        prism.y + size,
        prism.x + size * 0.7,
        prism.y,
      );
      painter.fillStyle(ICE, fade);
      painter.fillTriangle(
        prism.x,
        prism.y - size,
        prism.x,
        prism.y + size,
        prism.x - size * 0.7,
        prism.y,
      );
      for (let beam = 0; beam < 4; beam += 1) {
        const angle = Math.PI * (0.15 + 0.7 * (beam / 3));
        painter.lineStyle(0.8, beam % 2 === 0 ? ICE : CYAN, 0.8 * fade);
        painter.lineBetween(
          prism.x,
          prism.y,
          prism.x + Math.cos(angle) * 14 * formed,
          prism.y + Math.sin(angle) * 14 * formed,
        );
      }
      for (const hit of splashed) {
        const to = chestOf(hit);
        painter.lineStyle(1, ICE, 0.85 * fade);
        painter.lineBetween(prism.x, prism.y, to.x, to.y);
        painter.lineStyle(0.5, GLINT, 0.6 * fade);
        painter.lineBetween(prism.x, prism.y, to.x, to.y);
      }
      iceShards(painter, chestOf(target), 4, 12, t, frame.seed, 3);
    },
    bounds: waterBounds,
  },
});

// --- Glowing Ice --------------------------------------------------------

const GLOWING_SECONDS = 0.55;

/** A pale mote returning to the caster, `t` 0..1 of its way from `from`. */
function paintMote(painter: SignaturePainter, from: Point, to: Point, t: number): void {
  if (t <= 0 || t >= 1) {
    return;
  }
  const at = {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 10,
  };
  painter.fillStyle(CYAN, 0.5 * (1 - t * 0.5));
  painter.fillCircle(at.x, at.y, 3);
  painter.fillStyle(ICE, 1 - t * 0.5);
  painter.fillCircle(at.x, at.y, 1.5);
}

export const GLOWING_ICE: SkillSignature = capped({
  impact: {
    life: () => GLOWING_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      // Glowing ice crystallises on the body with an inner light; on energy, a mote goes home.
      const age = ageOf(frame);
      const t = clamp01(age / GLOWING_SECONDS);
      const grown = easeOut(clamp01(age / 0.15));
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 53 + index;
        const chest = chestOf(hit);
        painter.fillStyle(CYAN, 0.35 * (1 - t));
        painter.fillCircle(chest.x, chest.y, 5);
        for (let crystal = 0; crystal < 5; crystal += 1) {
          const at = {
            x: chest.x + (noise(seed, 1500 + crystal) - 0.5) * 14,
            y: chest.y + 4 + (noise(seed, 1510 + crystal) - 0.5) * 10,
          };
          paintCrystal(
            painter,
            at,
            (4 + 3 * noise(seed, 1520 + crystal)) * grown,
            1.6,
            (crystal - 2) * 0.3,
            1 - t,
          );
        }
        if (frame.energy && frame.caster !== undefined && index === 0) {
          paintMote(
            painter,
            chest,
            frame.caster,
            frame.reducedMotion ? 0.5 : clamp01((age - 0.1) / 0.45),
          );
        }
      }
    },
    bounds: waterBounds,
  },
});

// --- Vapor Blade --------------------------------------------------------

const VAPOR_SECONDS = 0.4;

export const VAPOR_BLADE: SkillSignature = capped({
  impact: {
    life: () => VAPOR_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      // A slicing arc of condensed vapour cuts through the body, with a mist spray.
      const age = ageOf(frame);
      const t = clamp01(age / VAPOR_SECONDS);
      const swept = easeOut(clamp01(age / 0.12));
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 59 + index;
        const chest = chestOf(hit);
        const points: Point[] = [];
        for (let step = 0; step <= 10; step += 1) {
          const angle = Math.PI * (1.15 + 0.7 * (step / 10) * swept);
          points.push({ x: chest.x + Math.cos(angle) * 16, y: chest.y + 6 + Math.sin(angle) * 12 });
        }
        painter.lineStyle(4, MIST, 0.5 * (1 - t));
        painter.strokePoints(points, false);
        painter.lineStyle(1.4, ICE, 1 - t);
        painter.strokePoints(points, false);
        paintMist(painter, chest, 10 + 6 * t, 1 - t, seed);
        iceShards(painter, chest, 4, 14, t, seed, 2.5);
      }
    },
    bounds: waterBounds,
  },
});

// --- Freezing Gust ------------------------------------------------------

const GUST_SECONDS = 0.45;

export const FREEZING_GUST: SkillSignature = capped({
  impact: {
    life: () => GUST_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      // An icy gust of white flakes across the body, the way the cast came.
      const age = ageOf(frame);
      const t = clamp01(age / GUST_SECONDS);
      const toward = (frame.caster?.x ?? frame.at.x - 1) < frame.at.x ? 1 : -1;
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 61 + index;
        for (let flake = 0; flake < 9; flake += 1) {
          const start = noise(seed, 1600 + flake);
          const x = hit.at.x + toward * (-20 + 40 * clamp01(t * 1.4 + start * 0.3 - 0.15));
          const y = hit.at.y - hit.tall * (0.15 + 0.8 * noise(seed, 1610 + flake));
          paintFlake(painter, { x, y }, 1.6, start * TURN + t * 4, 1 - t);
        }
        painter.lineStyle(0.8, ICE, 0.6 * (1 - t));
        const y = hit.at.y - hit.tall * 0.5;
        painter.lineBetween(
          hit.at.x - 18 * toward,
          y,
          hit.at.x + (-18 + 36 * easeOut(t)) * toward,
          y - 2,
        );
      }
    },
    bounds: waterBounds,
  },
  onBody: {
    paintUnder(painter, frame) {
      paintFrostCreep(painter, frame, "flake", true);
    },
    paintOver(painter, frame) {
      paintFrostCreep(painter, frame, "flake", false);
      if (!holds(frame)) {
        return;
      }
      // Snowflakes drifting down round the body.
      const time = elapsed(frame);
      for (let flake = 0; flake < 3; flake += 1) {
        const fall = (time / 2 + flake / 3) % 1;
        const x = frame.at.x + (noise(frame.seed, 1700 + flake) - 0.5) * frame.radius * 1.8;
        const y = frame.at.y - frame.tall * (1 - fall * 0.9);
        paintFlake(
          painter,
          { x: x + Math.sin(time * 2 + flake) * 2, y },
          1.4,
          flake,
          0.7 * (1 - fall * 0.5),
        );
      }
    },
    bounds: bodyBounds(1.3, 4),
  },
});

// --- Slippery Ground ----------------------------------------------------

const SLIP_SECONDS = 0.6;

export const SLIPPERY_GROUND: SkillSignature = capped({
  impact: {
    life: () => SLIP_SECONDS,
    paintGround(painter, frame) {
      // A slick sheen of ice spreads under the feet, glinting.
      const age = ageOf(frame);
      const t = clamp01(age / SLIP_SECONDS);
      const spread = easeOut(clamp01(age / 0.2));
      const fade = 1 - clamp01((t - 0.6) / 0.4);
      for (const hit of frame.hits) {
        painter.fillStyle(CYAN, 0.28 * fade);
        painter.fillPoints(ellipse(hit.at, 16 * spread, 0.45), true);
        painter.lineStyle(1, TEAL, 0.5 * fade);
        painter.strokePoints(ellipse(hit.at, 16 * spread, 0.45), true);
        painter.lineStyle(0.8, ICE, 0.9 * fade);
        const glint = frame.reducedMotion ? 0.3 : t;
        painter.lineBetween(
          hit.at.x - 10 * spread + 14 * glint,
          hit.at.y - 2,
          hit.at.x - 6 * spread + 14 * glint,
          hit.at.y - 3.5,
        );
      }
    },
    paintAir(painter, frame) {
      // It slips and falls with a splash.
      const age = ageOf(frame);
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.knocked) {
          paintSplash(painter, hit.at, (age - 0.1) / 0.45, frame.seed * 67 + index, 7);
        }
      }
    },
    bounds: waterBounds,
  },
});

export const WATER_STRIKES_SIGNATURES: SignatureTable = {
  // Water Magic strikes and projectiles (#5296).
  "elementalist.shard-storm": SHARD_STORM,
  "elementalist.water-trident": WATER_TRIDENT,
  "elementalist.ice-spear": ICE_SPEAR,
  "elementalist.ice-spikes": ICE_SPIKES,
  "elementalist.shatterstone": SHATTERSTONE,
  "elementalist.mind-freeze": MIND_FREEZE,
  "elementalist.steam": STEAM,
  "elementalist.icy-prism": ICY_PRISM,
  "elementalist.glowing-ice": GLOWING_ICE,
  "elementalist.vapor-blade": VAPOR_BLADE,
  "elementalist.freezing-gust": FREEZING_GUST,
  "elementalist.slippery-ground": SLIPPERY_GROUND,
};
