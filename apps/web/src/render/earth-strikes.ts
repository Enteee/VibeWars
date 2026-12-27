/**
 * Earth Magic's strikes and shots (#5310, ADR-0070), slice 10 of #5273: a
 * look per skill in the earth family's language: ochre, granite and dust,
 * stone chunks that drop and bounce, dust that rises and settles, and a
 * crack left in the ground. Earth is blunt and weighty, against Water's
 * shattering crystals, Fire's licks and Air's flicker. It needs neither
 * red nor blue, which mark foes and friends.
 *
 * Stone keeps a dark granite shadow edge so it reads on sand and ochre
 * floors; dust and ash keep a lit edge so they read on the darkest floor
 * (#5289).
 *
 * Every look is pure: the same frame paints the same shapes. Under reduced
 * motion each holds one still frame: no bounce, no orbit, no flash, and
 * Earthen Shackles' manacles are shown cracked.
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
  holds,
  none,
  on,
  spent,
  TURN,
} from "./signature-kit.js";
import { fading } from "./water-statuses.js";
import type {
  ImpactHit,
  OnBodyFrame,
  Point,
  ProjectileFrame,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/** The earth family's colours: granite over a dark shadow edge, ochre, and dust with a lit edge. */
export const GRANITE = 0x8f8678;
export const GRANITE_LIT = 0xbdb2a0;
export const GRANITE_DARK = 0x3b332b;
/** Teinai's Crystals' pale granite, earth meeting water. */
export const GRANITE_WHITE = 0xe6e2d8;
export const OCHRE = 0xc8963c;
export const DUST = 0xc4ad85;
/** A dust or ash edge, lit so it reads on the darkest floor (#5289). */
export const DUST_LIT = 0xeadfc6;
/** A crack in the ground: dark, under a lit seam. */
export const CRACK = 0x1c1610;
/** Obsidian: black glass, its edges glinting a pale purple-white. */
export const OBSIDIAN = 0x17131d;
export const OBSIDIAN_MID = 0x3a2f48;
export const OBSIDIAN_GLINT = 0xddd0ff;
/** Glowstone's veins. */
export const AMBER = 0xffb347;
/** Ash, and its few cinders. */
export const ASH = 0x8e8a85;
export const ASH_PALE = 0xc9c5bf;
export const CINDER = 0xff8a3a;
/** Magnetic Surge's iron filings. */
export const IRON = 0x45474d;
export const IRON_LIT = 0xa3a8b0;

/** How flat a mark on the ground lies: its depth for its width. */
const FLAT = 0.5;

/** A stone's two tones: its lit top, and the shadow edge under it. */
export interface Stone {
  readonly top: number;
  readonly edge: number;
}

export const GRANITE_STONE: Stone = { top: GRANITE_LIT, edge: GRANITE_DARK };
const OBSIDIAN_STONE: Stone = { top: OBSIDIAN_MID, edge: OBSIDIAN };
const OCHRE_STONE: Stone = { top: OCHRE, edge: GRANITE_DARK };
const WHITE_STONE: Stone = { top: GRANITE_WHITE, edge: GRANITE };

// --- The shared pieces --------------------------------------------------

/** A rough stone outline round `at`: `corners` corners `size` px out, turned `turn` rad. */
export function stoneOutline(
  at: Point,
  size: number,
  corners: number,
  turn: number,
  seed: number,
): Point[] {
  return Array.from({ length: corners }, (_, corner) => {
    const angle = turn + (TURN * corner) / corners;
    const out = size * (0.7 + 0.4 * noise(seed, 700 + corner));
    return { x: at.x + Math.cos(angle) * out, y: at.y + Math.sin(angle) * out };
  });
}

/** A stone at `at`: its shadow edge a px under, its lit top over it. */
export function paintStone(
  painter: SignaturePainter,
  at: Point,
  size: number,
  turn: number,
  stone: Stone,
  alpha: number,
  seed: number,
): void {
  const outline = stoneOutline(at, size, 5, turn, seed);
  painter.fillStyle(stone.edge, 0.95 * alpha);
  painter.fillPoints(
    outline.map((point) => ({ x: point.x, y: point.y + Math.max(1, size * 0.3) })),
    true,
  );
  painter.fillStyle(stone.top, alpha);
  painter.fillPoints(outline, true);
}

/** When a thrown chunk lands, a share of its flight, and how high it bounces after, px. */
const CHUNK_LANDS = 0.6;
const CHUNK_BOUNCE = 4;

/**
 * Stone chunks breaking off at `from` (#5310), `t` 0..1 through: `count`
 * chunks thrown out to `reach` px, falling `fall` px to the floor, landing
 * with one short bounce and fading. Later Earth slices reuse it.
 */
export function stoneChunks(
  painter: SignaturePainter,
  from: Point,
  fall: number,
  count: number,
  reach: number,
  t: number,
  seed: number,
  size = 3,
  stone: Stone = GRANITE_STONE,
): void {
  const fade = 1 - clamp01((t - 0.7) / 0.3);
  if (fade <= 0) {
    return;
  }
  const flight = clamp01(t / CHUNK_LANDS);
  const out = easeOut(flight);
  // One short hop after it lands.
  const hop = t > CHUNK_LANDS ? Math.sin(Math.PI * clamp01((t - CHUNK_LANDS) / 0.25)) : 0;
  for (let chunk = 0; chunk < count; chunk += 1) {
    const angle = (TURN * (chunk + noise(seed, 720 + chunk) * 0.7)) / count;
    const far = reach * (0.45 + 0.55 * noise(seed, 740 + chunk)) * out;
    // Up a little first, then down under its weight to the floor.
    const rise = 6 * Math.sin(Math.PI * flight) * (1 - flight);
    const at = {
      x: from.x + Math.cos(angle) * far,
      y:
        from.y +
        Math.sin(angle) * far * FLAT +
        fall * flight * flight -
        rise -
        CHUNK_BOUNCE * hop * (0.5 + 0.5 * noise(seed, 760 + chunk)),
    };
    const chunkSize = size * (0.6 + 0.6 * noise(seed, 780 + chunk));
    paintStone(painter, at, chunkSize, angle + 3 * out, stone, fade, seed + chunk);
  }
}

/**
 * A dust puff at `at` (#5310), `t` 0..1 through: puffs that rise, spread
 * to `radius` and settle, each with a lit edge for dark floors (#5289).
 */
export function dustPuff(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  t: number,
  seed: number,
  colour = DUST,
): void {
  const alpha = 1 - clamp01(t);
  if (alpha <= 0) {
    return;
  }
  const grown = easeOut(clamp01(t / 0.5));
  // It rises at first, then sinks back as it settles.
  const rise = 6 * Math.sin(Math.PI * clamp01(t / 0.8));
  for (let puff = 0; puff < 5; puff += 1) {
    const angle = TURN * noise(seed, 800 + puff);
    const centre = {
      x: at.x + Math.cos(angle) * radius * 0.55 * grown,
      y: at.y + Math.sin(angle) * radius * 0.3 * grown - rise,
    };
    const round = radius * (0.3 + 0.2 * noise(seed, 810 + puff)) * (0.5 + 0.5 * grown);
    painter.fillStyle(colour, 0.35 * alpha);
    painter.fillCircle(centre.x, centre.y, round);
    painter.lineStyle(0.8, DUST_LIT, 0.3 * alpha);
    painter.strokeCircle(centre.x, centre.y, round);
  }
}

/**
 * A crack in the ground at `at`: `rays` jagged lines out to `size` px, flat
 * on the floor, each dark under a lit seam so it reads on any floor (#5289).
 * A web as wide as an area lies round, `deep` 1, as the area does (#5318).
 */
export function paintCrack(
  painter: SignaturePainter,
  at: Point,
  size: number,
  rays: number,
  alpha: number,
  seed: number,
  deep = FLAT,
): void {
  if (alpha <= 0) {
    return;
  }
  for (let ray = 0; ray < rays; ray += 1) {
    const angle = (TURN * (ray + 0.6 * noise(seed, 820 + ray))) / rays;
    const reach = size * (0.6 + 0.4 * noise(seed, 830 + ray));
    const path: Point[] = [at];
    for (let kink = 1; kink <= 3; kink += 1) {
      const swing = (noise(seed, 840 + ray * 4 + kink) - 0.5) * 0.7;
      const out = (reach * kink) / 3;
      path.push({
        x: at.x + Math.cos(angle + swing) * out,
        y: at.y + Math.sin(angle + swing) * out * deep,
      });
    }
    painter.lineStyle(1.6, CRACK, 0.8 * alpha);
    painter.strokePoints(path, false);
    painter.lineStyle(0.5, DUST_LIT, 0.55 * alpha);
    painter.strokePoints(
      path.map((point) => ({ x: point.x, y: point.y - 0.8 })),
      false,
    );
  }
}

/** A flat ring on the ground round `at`, `radius` across, as points. */
function ring(at: Point, radius: number, deep = FLAT): Point[] {
  return Array.from({ length: 20 }, (_, index) => {
    const angle = (TURN * index) / 20;
    return { x: at.x + Math.cos(angle) * radius, y: at.y + Math.sin(angle) * radius * deep };
  });
}

/** A knockdown's dust ring round `at`, `grown` 0..1 of its way out to 26 px, `strength` 0..1. */
export function paintDustRing(
  painter: SignaturePainter,
  at: Point,
  grown: number,
  strength: number,
): void {
  const out = 10 + 16 * grown;
  painter.lineStyle(2.2, DUST, 0.45 * strength);
  painter.strokePoints(ring(at, out), true);
  painter.lineStyle(0.6, DUST_LIT, 0.4 * strength);
  painter.strokePoints(ring({ x: at.x, y: at.y - 1 }, out), true);
}

/** How far a hit's chest is over its feet, px: what a chunk thrown off it falls. */
function fallOf(hit: ImpactHit): number {
  return hit.at.y - chestOf(hit).y;
}

/** An Earth strike's box: its bodies' reach round it. */
const earthBounds = boundsAround;

/** The clock a shot turns by: held under reduced motion. */
function spinClock(frame: ProjectileFrame): number {
  return frame.reducedMotion ? 0 : frame.clock;
}

/** A mote going home to the caster, `t` 0..1 of its way from `from`. */
function paintMote(painter: SignaturePainter, from: Point, to: Point, t: number): void {
  if (t <= 0 || t >= 1) {
    return;
  }
  const at = {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 10,
  };
  painter.fillStyle(AMBER, 0.4 * (1 - t * 0.5));
  painter.fillCircle(at.x, at.y, 3);
  painter.fillStyle(0xfff2d0, 1 - t * 0.5);
  painter.fillCircle(at.x, at.y, 1.4);
}

// --- Ebon Hawk ----------------------------------------------------------

const HAWK_LENGTH = 9;
const HAWK_SPAN = 7;
const HAWK_BEAT = 16;
const HAWK_SECONDS = 0.9;

export const EBON_HAWK: SkillSignature = capped({
  projectile: {
    paintGround(painter, frame) {
      paintShotShadow(painter, frame, 3);
    },
    paintAir(painter, frame) {
      // A dark obsidian hawk, its stone-edged wings beating, trailing dust.
      const axes = axesOf(frame.heading);
      const trail = tailOf(frame, 20);
      for (let mote = 1; mote <= 4; mote += 1) {
        const at = offset(frame.at, axes, HAWK_LENGTH * 0.4 + (trail * mote) / 4, 0);
        painter.fillStyle(DUST, 0.4 * (1 - mote / 5));
        painter.fillCircle(at.x, at.y, 1 + mote * 0.5);
      }
      const beat = Math.sin(spinClock(frame) * HAWK_BEAT);
      const span = HAWK_SPAN * (0.55 + 0.45 * Math.abs(beat));
      const sweep = HAWK_LENGTH * (0.35 + 0.15 * beat);
      const shoulder = offset(frame.at, axes, -1, 0);
      for (const side of [-1, 1] as const) {
        const tip = offset(frame.at, axes, sweep, side * span);
        const back = offset(frame.at, axes, HAWK_LENGTH * 0.3, side * 1.2);
        painter.fillStyle(OBSIDIAN_MID, 0.95);
        painter.fillTriangle(shoulder.x, shoulder.y, tip.x, tip.y, back.x, back.y);
        painter.lineStyle(0.7, GRANITE_LIT, 0.8);
        painter.lineBetween(shoulder.x, shoulder.y, tip.x, tip.y);
      }
      const beak = offset(frame.at, axes, -HAWK_LENGTH * 0.55, 0);
      const tail = offset(frame.at, axes, HAWK_LENGTH * 0.5, 0);
      const left = offset(frame.at, axes, 0, -1.6);
      const right = offset(frame.at, axes, 0, 1.6);
      painter.fillStyle(OBSIDIAN, 1);
      painter.fillPoints([beak, left, tail, right], true);
      painter.fillStyle(OCHRE, 0.9);
      painter.fillCircle(beak.x, beak.y, 0.9);
    },
  },
  impact: {
    life: () => HAWK_SECONDS,
    paintGround(painter, frame) {
      const t = ageOf(frame) / HAWK_SECONDS;
      for (const [index, hit] of frame.hits.entries()) {
        dustPuff(painter, hit.at, 14, t, frame.seed * 17 + index);
      }
    },
    paintAir(painter, frame) {
      // It bursts into black and ochre shards.
      const t = ageOf(frame) / 0.55;
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 19 + index;
        const chest = chestOf(hit);
        const fall = fallOf(hit);
        stoneChunks(painter, chest, fall, 6, 22, t, seed, 2.6, OBSIDIAN_STONE);
        stoneChunks(painter, chest, fall, 3, 16, t, seed + 7, 2, OCHRE_STONE);
      }
    },
    bounds: earthBounds,
  },
});

// --- Stoning ------------------------------------------------------------

const BOULDER = 5.5;
/** How high its arc lifts it at the top, px. */
const BOULDER_ARC = 14;
const BOULDER_TUMBLE = 7;
const STONING_SECONDS = 1;

export const STONING: SkillSignature = capped({
  projectile: {
    paintGround(painter, frame) {
      paintShotShadow(painter, frame, BOULDER);
    },
    paintAir(painter, frame) {
      // A heavy boulder tumbling along a low arc over its shadow.
      const lift = Math.sin(Math.PI * clamp01(frame.t)) * BOULDER_ARC;
      const at = { x: frame.at.x, y: frame.at.y - lift };
      paintStone(
        painter,
        at,
        BOULDER,
        spinClock(frame) * BOULDER_TUMBLE,
        GRANITE_STONE,
        1,
        frame.seed,
      );
      painter.fillStyle(0xffffff, 0.25);
      painter.fillCircle(at.x - BOULDER * 0.3, at.y - BOULDER * 0.35, BOULDER * 0.3);
    },
  },
  impact: {
    life: () => STONING_SECONDS,
    paintGround(painter, frame) {
      // A crack left where it thudded; a knockdown cracks wider and rings the dust out.
      const t = ageOf(frame) / STONING_SECONDS;
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 23 + index;
        const fade = 1 - clamp01((t - 0.5) / 0.5);
        paintCrack(painter, hit.at, hit.knocked ? 20 : 11, hit.knocked ? 7 : 4, fade, seed);
        dustPuff(painter, hit.at, hit.knocked ? 18 : 12, t, seed);
        if (hit.knocked) {
          paintDustRing(painter, hit.at, easeOut(clamp01(t / 0.6)), 1 - t);
        }
      }
    },
    paintAir(painter, frame) {
      const t = ageOf(frame) / 0.55;
      for (const [index, hit] of frame.hits.entries()) {
        stoneChunks(painter, chestOf(hit), fallOf(hit), 6, 18, t, frame.seed * 29 + index, 3.2);
      }
    },
    bounds: earthBounds,
  },
});

// --- Glowstone ----------------------------------------------------------

const GLOWSTONE = 4.5;
const VEINS = 3;
const GLOWSTONE_SECONDS = 0.9;

/** Glowstone's amber veins round `at`, `size` px out, at `alpha`. */
function paintVeins(
  painter: SignaturePainter,
  at: Point,
  size: number,
  turn: number,
  alpha: number,
  seed: number,
): void {
  for (let vein = 0; vein < VEINS; vein += 1) {
    const angle = turn + (TURN * (vein + 0.4 * noise(seed, 860 + vein))) / VEINS;
    const bend = angle + (noise(seed, 870 + vein) - 0.5) * 1.2;
    const mid = {
      x: at.x + Math.cos(angle) * size * 0.45,
      y: at.y + Math.sin(angle) * size * 0.45,
    };
    const end = { x: at.x + Math.cos(bend) * size, y: at.y + Math.sin(bend) * size };
    painter.lineStyle(1, AMBER, alpha);
    painter.strokePoints([at, mid, end], false);
  }
}

export const GLOWSTONE_SHOT: SkillSignature = capped({
  projectile: {
    paintGround(painter, frame) {
      paintShotShadow(painter, frame, GLOWSTONE);
    },
    paintAir(painter, frame) {
      // A stone with amber veins pulsing in it.
      const clock = spinClock(frame);
      const pulse = 0.65 + 0.35 * Math.sin(clock * 8);
      const turn = clock * 4;
      painter.fillStyle(AMBER, 0.18 * pulse);
      painter.fillCircle(frame.at.x, frame.at.y, GLOWSTONE * 1.5);
      paintStone(painter, frame.at, GLOWSTONE, turn, GRANITE_STONE, 1, frame.seed);
      paintVeins(painter, frame.at, GLOWSTONE * 0.8, turn, pulse, frame.seed);
    },
  },
  impact: {
    life: () => GLOWSTONE_SECONDS,
    paintGround(painter, frame) {
      const t = ageOf(frame) / GLOWSTONE_SECONDS;
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 31 + index;
        paintCrack(painter, hit.at, 9, 3, 1 - clamp01((t - 0.4) / 0.6), seed);
        dustPuff(painter, hit.at, 11, t, seed);
      }
    },
    paintAir(painter, frame) {
      // Its veins flare out over the chest, then it cracks into chunks.
      const age = ageOf(frame);
      const flare = 1 - clamp01(age / 0.25);
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 37 + index;
        const chest = chestOf(hit);
        if (flare > 0) {
          painter.fillStyle(AMBER, 0.3 * flare);
          painter.fillCircle(chest.x, chest.y, 7);
          paintVeins(painter, chest, 6 + 8 * (1 - flare), 0.4, flare, seed);
        }
        stoneChunks(painter, chest, fallOf(hit), 5, 16, age / 0.55, seed, 2.6);
        if (frame.energy && frame.caster !== undefined && index === 0) {
          paintMote(
            painter,
            chest,
            frame.caster,
            frame.reducedMotion ? 0.5 : clamp01((age - 0.08) / 0.45),
          );
        }
      }
    },
    bounds: earthBounds,
  },
});

// --- Stone Daggers ------------------------------------------------------

const DAGGER_LENGTH = 10;
const DAGGER_SPIN = 22;
const DAGGER_SECONDS = 0.6;

export const STONE_DAGGERS: SkillSignature = capped({
  projectile: {
    paintGround(painter, frame) {
      paintShotShadow(painter, frame, 1.8);
    },
    paintAir(painter, frame) {
      // A slim flint blade spinning end over end.
      const turn = frame.heading + spinClock(frame) * DAGGER_SPIN;
      const along = {
        x: Math.cos(turn) * DAGGER_LENGTH * 0.5,
        y: Math.sin(turn) * DAGGER_LENGTH * 0.5,
      };
      const across = { x: -Math.sin(turn) * 1.4, y: Math.cos(turn) * 1.4 };
      const tip = { x: frame.at.x + along.x, y: frame.at.y + along.y };
      const butt = { x: frame.at.x - along.x, y: frame.at.y - along.y };
      painter.fillStyle(GRANITE_DARK, 1);
      painter.fillTriangle(
        tip.x,
        tip.y,
        butt.x,
        butt.y,
        frame.at.x + across.x,
        frame.at.y + across.y,
      );
      painter.fillStyle(GRANITE, 1);
      painter.fillTriangle(
        tip.x,
        tip.y,
        butt.x,
        butt.y,
        frame.at.x - across.x,
        frame.at.y - across.y,
      );
      painter.lineStyle(0.5, GRANITE_LIT, 0.9);
      painter.lineBetween(tip.x, tip.y, frame.at.x - across.x, frame.at.y - across.y);
    },
  },
  impact: {
    life: () => DAGGER_SECONDS,
    paintGround(painter, frame) {
      const t = ageOf(frame) / DAGGER_SECONDS;
      for (const [index, hit] of frame.hits.entries()) {
        dustPuff(painter, hit.at, 7, t, frame.seed * 41 + index);
      }
    },
    paintAir(painter, frame) {
      // A small spray of flint chips off the body.
      const t = ageOf(frame) / 0.5;
      for (const [index, hit] of frame.hits.entries()) {
        stoneChunks(painter, chestOf(hit), fallOf(hit), 5, 12, t, frame.seed * 43 + index, 1.6);
      }
    },
    bounds: earthBounds,
  },
});

// --- Obsidian Flame -----------------------------------------------------

const OBSIDIAN_SECONDS = 0.55;
const OBSIDIAN_TONGUES = 5;

export const OBSIDIAN_FLAME: SkillSignature = capped({
  impact: {
    life: () => OBSIDIAN_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      // Black glassy flame bursts up the body, its edges glinting, throwing glass.
      const age = ageOf(frame);
      const t = clamp01(age / OBSIDIAN_SECONDS);
      const grown = easeOut(clamp01(age / 0.12));
      const fade = 1 - clamp01((t - 0.4) / 0.6);
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 47 + index;
        const chest = chestOf(hit);
        for (let tongue = 0; tongue < OBSIDIAN_TONGUES; tongue += 1) {
          const across = (tongue - (OBSIDIAN_TONGUES - 1) / 2) * 3.2;
          const tall = (10 + 8 * noise(seed, 880 + tongue)) * grown;
          const sway = (noise(seed, 890 + tongue) - 0.5) * 6 + 3 * Math.sin(age * 14 + tongue);
          const base = { x: chest.x + across, y: chest.y + 6 };
          const tip = { x: base.x + sway, y: base.y - tall };
          painter.fillStyle(OBSIDIAN, 0.95 * fade);
          painter.fillTriangle(base.x - 2.6, base.y, base.x + 2.6, base.y, tip.x, tip.y);
          painter.lineStyle(0.6, OBSIDIAN_GLINT, 0.85 * fade);
          painter.lineBetween(base.x + 2.6, base.y, tip.x, tip.y);
        }
        stoneChunks(painter, chest, fallOf(hit), 4, 16, age / 0.5, seed, 1.8, OBSIDIAN_STONE);
      }
    },
    bounds: earthBounds,
  },
});

// --- Teinai's Crystals --------------------------------------------------

const CRYSTALS = 5;
const CRYSTAL_RISE = 0.12;
const CRYSTAL_BREAK = 0.32;
const CRYSTALS_SECONDS = 0.8;

/** A granite-white crystal jutting up at `at`, `tall` px, leaning `lean` rad. */
function paintJut(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  lean: number,
  alpha: number,
): void {
  const wide = 2.4;
  const tip = { x: at.x + Math.sin(lean) * tall, y: at.y - Math.cos(lean) * tall };
  painter.fillStyle(GRANITE, 0.95 * alpha);
  painter.fillTriangle(at.x, at.y + 1, at.x + wide, at.y, tip.x, tip.y);
  painter.fillStyle(GRANITE_WHITE, alpha);
  painter.fillTriangle(at.x - wide, at.y, at.x, at.y + 1, tip.x, tip.y);
  painter.lineStyle(0.6, GRANITE_DARK, 0.7 * alpha);
  painter.lineBetween(at.x, at.y + 1, tip.x, tip.y);
}

export const TEINAIS_CRYSTALS: SkillSignature = capped({
  impact: {
    life: () => CRYSTALS_SECONDS,
    paintGround(painter, frame) {
      const t = ageOf(frame) / CRYSTALS_SECONDS;
      for (const [index, hit] of frame.hits.entries()) {
        dustPuff(painter, hit.at, 12, t, frame.seed * 53 + index, GRANITE_WHITE);
      }
    },
    paintAir(painter, frame) {
      // Crystals jut up round the target's feet and break; one under each foe it splashed.
      const age = ageOf(frame);
      const rise = easeOut(clamp01(age / CRYSTAL_RISE));
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 59 + index;
        const count = index === 0 ? CRYSTALS : 1;
        for (let crystal = 0; crystal < count; crystal += 1) {
          const angle = count === 1 ? Math.PI / 2 : (TURN * (crystal + 0.3)) / count;
          const out = count === 1 ? 0 : 11;
          const at = {
            x: hit.at.x + Math.cos(angle) * out,
            y: hit.at.y + Math.sin(angle) * out * FLAT,
          };
          const tall = (count === 1 ? 14 : 10 + 6 * noise(seed, 900 + crystal)) * rise;
          if (age < CRYSTAL_BREAK) {
            paintJut(painter, at, tall, Math.cos(angle) * 0.35, 1);
          } else {
            const broken = { x: at.x, y: at.y - tall * 0.5 };
            const t = (age - CRYSTAL_BREAK) / 0.25;
            stoneChunks(painter, broken, tall * 0.5, 3, 10, t, seed + crystal, 2, WHITE_STONE);
          }
        }
      }
    },
    bounds: earthBounds,
  },
});

// --- Magnetic Surge -----------------------------------------------------

const FILINGS = 14;
/** How far out the filings start, px, and when they have snapped in and scatter, s. */
const FILINGS_FROM = 28;
const FILINGS_IN = 0.3;
const SURGE_SECONDS = 0.6;
/** The filings orbiting the chest of a body it enchants: how many, how far out (radii), how fast (rad/s). */
const ORBITERS = 5;
const ORBIT_OUT = 0.55;
const ORBIT_PACE = 3;

/** An iron filing at `at`, `length` px along `angle`: dark iron, a lit edge. */
function paintFiling(
  painter: SignaturePainter,
  at: Point,
  angle: number,
  length: number,
  alpha: number,
): void {
  const dx = (Math.cos(angle) * length) / 2;
  const dy = (Math.sin(angle) * length) / 2;
  painter.lineStyle(1.3, IRON, 0.95 * alpha);
  painter.lineBetween(at.x - dx, at.y - dy, at.x + dx, at.y + dy);
  painter.lineStyle(0.5, IRON_LIT, alpha);
  painter.lineBetween(at.x - dx, at.y - dy - 0.4, at.x + dx, at.y + dy - 0.4);
}

/** Magnetic Surge's filings orbiting the chest: those behind the body, or those in front. */
function paintOrbiters(painter: SignaturePainter, frame: OnBodyFrame, front: boolean): void {
  if (!holds(frame)) {
    return;
  }
  const chest = { x: frame.at.x, y: frame.at.y - frame.tall * 0.55 };
  const turn = elapsed(frame) * ORBIT_PACE + TURN * noise(frame.seed, 920);
  for (let filing = 0; filing < ORBITERS; filing += 1) {
    const angle = turn + (TURN * filing) / ORBITERS;
    if (Math.sin(angle) >= 0 !== front) {
      continue;
    }
    const at = {
      x: chest.x + Math.cos(angle) * frame.radius * ORBIT_OUT,
      y: chest.y + Math.sin(angle) * frame.radius * ORBIT_OUT * 0.35,
    };
    paintFiling(painter, at, angle + Math.PI / 2, 3, front ? 1 : 0.6);
  }
}

export const MAGNETIC_SURGE: SkillSignature = capped({
  impact: {
    life: () => SURGE_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      // A magnetic pulse: filings snap in toward the body on curved lines, then scatter.
      const age = ageOf(frame);
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 61 + index;
        const chest = chestOf(hit);
        const pulse = clamp01(age / 0.25);
        painter.lineStyle(1, IRON_LIT, 0.6 * (1 - pulse));
        painter.strokeCircle(chest.x, chest.y, 4 + 18 * easeOut(pulse));
        // The pull's heart: an iron sheen on the chest where the filings gather.
        painter.fillStyle(IRON_LIT, 0.35 * (1 - clamp01(age / (SURGE_SECONDS - 0.05))));
        painter.fillCircle(chest.x, chest.y, 3.5);
        const inward = clamp01(age / FILINGS_IN);
        const scatter = clamp01((age - FILINGS_IN) / (SURGE_SECONDS - FILINGS_IN - 0.05));
        const alpha = 1 - scatter;
        if (alpha <= 0) {
          continue;
        }
        for (let filing = 0; filing < FILINGS; filing += 1) {
          const start = (TURN * (filing + noise(seed, 930 + filing) * 0.5)) / FILINGS;
          // Curving in along a spiral, then flung out on the line they came in on.
          const curve = start + 1.1 * (1 - easeOut(inward));
          const out =
            age < FILINGS_IN
              ? FILINGS_FROM - (FILINGS_FROM - 6) * easeOut(inward)
              : 6 + 16 * easeOut(scatter);
          const at = {
            x: chest.x + Math.cos(curve) * out,
            y: chest.y + Math.sin(curve) * out * 0.7,
          };
          paintFiling(painter, at, curve, 3.2, alpha);
        }
      }
    },
    bounds: earthBounds,
  },
  onBody: {
    paintUnder(painter, frame) {
      paintOrbiters(painter, frame, false);
    },
    paintOver(painter, frame) {
      paintOrbiters(painter, frame, true);
    },
    bounds: bodyBounds(ORBIT_OUT, 3),
  },
});

// --- Ash Blast ----------------------------------------------------------

const ASH_SECONDS = 0.9;
const ASH_PUFFS = 6;
/** Ash Blast's film: its half width over the eyes, radii, and how long a flake takes to fall, s. */
const FILM_WIDE = 0.55;
const FILM_EYES = 0.86;
const FLAKES = 3;
const FLAKE_FALL = 1.8;

/** Ash Blast's hex on the body: a thin grey film over the eyes and shoulders, flakes falling off it. */
function paintAshFilm(painter: SignaturePainter, frame: OnBodyFrame): void {
  if (!holds(frame)) {
    return;
  }
  const r = frame.radius;
  const eyes = { x: frame.at.x, y: frame.at.y - frame.tall * FILM_EYES };
  const film: Point[] = Array.from({ length: 12 }, (_, index) => {
    const angle = (TURN * index) / 12;
    return { x: eyes.x + Math.cos(angle) * r * FILM_WIDE, y: eyes.y + Math.sin(angle) * r * 0.16 };
  });
  painter.fillStyle(ASH, 0.45);
  painter.fillPoints(film, true);
  painter.lineStyle(0.6, ASH_PALE, 0.5);
  painter.strokePoints(film, true);
  const shoulders = frame.at.y - frame.tall * 0.7;
  for (const side of [-1, 1] as const) {
    painter.fillStyle(ASH, 0.35);
    painter.fillCircle(frame.at.x + side * r * 0.45, shoulders, r * 0.18);
  }
  const clock = elapsed(frame);
  for (let flake = 0; flake < FLAKES; flake += 1) {
    const fall = (clock / FLAKE_FALL + flake / FLAKES + noise(frame.seed, 940 + flake)) % 1;
    const at = {
      x: frame.at.x + (noise(frame.seed, 950 + flake) - 0.5) * r * 0.9,
      y: shoulders + (frame.at.y - shoulders) * fall,
    };
    painter.fillStyle(ASH_PALE, 0.7 * (1 - fall));
    painter.fillCircle(at.x, at.y, 0.9);
  }
}

export const ASH_BLAST: SkillSignature = capped({
  impact: {
    life: () => ASH_SECONDS,
    paintGround(painter, frame) {
      // The ash settles at the feet.
      const t = ageOf(frame) / ASH_SECONDS;
      for (const [index, hit] of frame.hits.entries()) {
        const heavy = hit.burned || hit.marked;
        dustPuff(painter, hit.at, heavy ? 16 : 11, t, frame.seed * 67 + index, ASH);
      }
    },
    paintAir(painter, frame) {
      // A burst of grey ash and cinders; more off a burning foe, drifting down as the hex.
      const age = ageOf(frame);
      const t = clamp01(age / 0.55);
      const out = easeOut(clamp01(age / 0.25));
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 71 + index;
        const chest = chestOf(hit);
        const heavy = hit.burned || hit.marked;
        const puffs = heavy ? ASH_PUFFS * 2 : ASH_PUFFS;
        const reach = heavy ? 18 : 12;
        for (let puff = 0; puff < puffs; puff += 1) {
          const angle = TURN * noise(seed, 960 + puff);
          const at = {
            x: chest.x + Math.cos(angle) * reach * out * noise(seed, 970 + puff),
            y: chest.y + Math.sin(angle) * reach * out * 0.7 + 10 * t * t,
          };
          painter.fillStyle(ASH, 0.5 * (1 - t));
          painter.fillCircle(at.x, at.y, 2.2 + 2 * out);
          painter.lineStyle(0.6, ASH_PALE, 0.4 * (1 - t));
          painter.strokeCircle(at.x, at.y, 2.2 + 2 * out);
        }
        for (let cinder = 0; cinder < (heavy ? 6 : 3); cinder += 1) {
          const angle = TURN * noise(seed, 980 + cinder);
          const far = (reach + 4) * out;
          painter.fillStyle(CINDER, 0.9 * (1 - t));
          painter.fillCircle(
            chest.x + Math.cos(angle) * far,
            chest.y + Math.sin(angle) * far * 0.7,
            0.8,
          );
        }
      }
    },
    bounds: earthBounds,
  },
  onBody: {
    paintUnder: none,
    paintOver: paintAshFilm,
    bounds: bodyBounds(0.65, 2),
  },
});

// --- Earthen Shackles ---------------------------------------------------

const SHACKLES_SECONDS = 0.7;
/** How long the manacles take to crumble when the hex ends, s. */
const SHACKLES_END_SECONDS = 0.5;
/** A struck body's radius, px: a strike does not carry it. */
const HIT_RADIUS = 14;
const BANDS_RISE = 0.25;
/** Where the ankles are, radii out from the middle and up the body's height. */
const ANKLE_SIDE = 0.4;
const ANKLE_UP = 0.08;
/** How many cracks the manacles carry when the hex is about to end. */
const SHACKLE_CRACKS = 3;
/** How far behind the feet a dragging scuff of dust trails, radii. */
const SCUFF_BEHIND = 0.7;

/** A stone band grinding up round a leg at `at`, `lift` 0..1 of its way up, `wide` px across. */
function paintBand(
  painter: SignaturePainter,
  at: Point,
  wide: number,
  lift: number,
  alpha: number,
): void {
  const centre = { x: at.x, y: at.y - 3 * lift };
  painter.lineStyle(3, GRANITE_DARK, 0.9 * alpha);
  painter.strokePoints(ring({ x: centre.x, y: centre.y + 1 }, wide, 0.45), true);
  painter.lineStyle(2, GRANITE, alpha);
  painter.strokePoints(ring(centre, wide, 0.45), true);
  painter.lineStyle(0.6, GRANITE_LIT, alpha);
  painter.lineBetween(
    centre.x - wide * 0.6,
    centre.y - wide * 0.4,
    centre.x + wide * 0.4,
    centre.y - wide * 0.42,
  );
}

/** A heavy stone manacle at an ankle at `at`, `wide` px, with `cracks` of its cracks showing. */
function paintManacle(
  painter: SignaturePainter,
  at: Point,
  wide: number,
  cracks: number,
  seed: number,
): void {
  painter.fillStyle(GRANITE_DARK, 0.95);
  painter.fillPoints(ring({ x: at.x, y: at.y + 1.2 }, wide, 0.6), true);
  painter.fillStyle(GRANITE, 1);
  painter.fillPoints(ring(at, wide * 0.9, 0.5), true);
  painter.lineStyle(0.7, GRANITE_LIT, 0.9);
  painter.lineBetween(at.x - wide * 0.6, at.y - wide * 0.3, at.x + wide * 0.5, at.y - wide * 0.35);
  for (let crack = 0; crack < cracks; crack += 1) {
    const x = at.x + (noise(seed, 990 + crack) - 0.5) * wide * 1.5;
    const top = at.y - wide * 0.4;
    const bottom = at.y + wide * 0.4;
    const kink = { x: x + (noise(seed, 995 + crack) - 0.5) * 2.4, y: (top + bottom) / 2 };
    painter.lineStyle(0.8, CRACK, 0.9);
    painter.strokePoints([{ x, y: top }, kink, { x: x + 0.8, y: bottom }], false);
  }
}

/** A body's ankle on `side`, -1 west or 1 east: where its manacle sits. */
function ankleOf(frame: OnBodyFrame, side: -1 | 1): Point {
  return {
    x: frame.at.x + side * ANKLE_SIDE * frame.radius,
    y: frame.at.y - frame.tall * ANKLE_UP,
  };
}

/** How cracked the manacles are, 0..1: over its last fifth (the study's last 600 ms of 3 s), and fully under reduced motion. */
function crackedOf(frame: OnBodyFrame): number {
  return frame.reducedMotion ? 1 : clamp01((spent(frame) - 0.8) / 0.2);
}

export const EARTHEN_SHACKLES: SkillSignature = capped({
  impact: {
    life: () => SHACKLES_SECONDS,
    paintGround(painter, frame) {
      const t = ageOf(frame) / SHACKLES_SECONDS;
      for (const [index, hit] of frame.hits.entries()) {
        dustPuff(painter, hit.at, 14, t, frame.seed * 73 + index);
      }
    },
    paintAir(painter, frame) {
      // Stone bands grind up out of the ground round each foe's legs, throwing grit.
      const age = ageOf(frame);
      const lift = easeOut(clamp01(age / BANDS_RISE));
      const fade = 1 - clamp01((age - 0.4) / 0.15);
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed * 79 + index;
        const r = HIT_RADIUS;
        for (const side of [-1, 1] as const) {
          const ankle = { x: hit.at.x + side * ANKLE_SIDE * r, y: hit.at.y - hit.tall * ANKLE_UP };
          paintBand(painter, ankle, 3.6, lift, fade);
        }
        stoneChunks(painter, hit.at, 0, 4, 12, age / 0.5, seed, 1.5);
      }
    },
    bounds: earthBounds,
  },
  onBody: {
    paintUnder(painter, frame) {
      // A dragging scuff of dust behind the feet while the body walks.
      if (!holds(frame) || frame.reducedMotion || frame.moving === undefined) {
        return;
      }
      const feet = feetOf(frame);
      const behind = Math.atan2(-frame.moving.y, -frame.moving.x);
      const cycle = (elapsed(frame) * 2.5) % 1;
      const at = on(feet, behind, (SCUFF_BEHIND * (0.4 + 0.6 * cycle)) / 1.38);
      dustPuff(
        painter,
        at,
        frame.radius * 0.35,
        cycle,
        frame.seed + Math.floor(elapsed(frame) * 2.5),
      );
    },
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const r = frame.radius;
      const wide = 3 + 0.15 * r;
      const cracks = Math.round(crackedOf(frame) * SHACKLE_CRACKS);
      for (const side of [-1, 1] as const) {
        paintManacle(painter, ankleOf(frame, side), wide, cracks, frame.seed + side);
      }
    },
    bounds: bodyBounds(1, 10),
    // The manacles crumble: chunks drop and bounce round the feet, a low dust settles (#5313).
    end: {
      seconds: SHACKLES_END_SECONDS,
      paint(painter, frame, t) {
        const r = frame.radius;
        if (frame.reducedMotion) {
          const faded = fading(painter, 1 - t);
          for (const side of [-1, 1] as const) {
            paintManacle(
              faded,
              ankleOf(frame, side),
              3 + 0.15 * r,
              SHACKLE_CRACKS,
              frame.seed + side,
            );
          }
          return;
        }
        const feet = feetOf(frame);
        dustPuff(painter, feet, r * 0.6, 0.3 + 0.7 * t, frame.seed + 5);
        for (const side of [-1, 1] as const) {
          const ankle = ankleOf(frame, side);
          // Seven chunks in all: four off one band, three off the other.
          const count = side < 0 ? 4 : 3;
          stoneChunks(
            painter,
            ankle,
            feet.y - ankle.y,
            count,
            r * 0.7,
            t,
            frame.seed + 7 * side,
            2.2,
          );
        }
      },
    },
  },
});

export const EARTH_STRIKES_SIGNATURES: SignatureTable = {
  // Earth Magic strikes and projectiles (#5310).
  "elementalist.ebon-hawk": EBON_HAWK,
  "elementalist.stoning": STONING,
  "elementalist.glowstone": GLOWSTONE_SHOT,
  "elementalist.stone-daggers": STONE_DAGGERS,
  "elementalist.obsidian-flame": OBSIDIAN_FLAME,
  "elementalist.teinais-crystals": TEINAIS_CRYSTALS,
  "elementalist.magnetic-surge": MAGNETIC_SURGE,
  "elementalist.ash-blast": ASH_BLAST,
  "elementalist.earthen-shackles": EARTHEN_SHACKLES,
};
