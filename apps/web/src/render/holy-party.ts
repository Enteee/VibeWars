/**
 * Healing Prayers' shared heals and resurrections (#5383, ADR-0070), Monk
 * slice 3C of #5273 (docs/art/5273-holy-party-study.md). A direct heal is a
 * pour onto one chest; a shared heal has one pour, or none, and its light
 * **runs**. Help runs, harm strikes: nothing here has an edge, a ray or a
 * lined ring, so every shape is a fill.
 *
 * - **The spill**: the heal's light running out along the floor from its
 *   origin to the skill's reach, hard-coded per id (40 u, 81 u, 350 u), an
 *   8 u soft band with a white core and a faint sheet inside, 0.6 s to run
 *   and 0.4 s to fade. Every hit blooms as the band reaches it, sized as
 *   #5371's answer, with the settle and a small pool. A body at full health
 *   is no hit, so it neither blooms nor stops the wave.
 * - **The rain**: Heal Party's pour on every body it healed, #5368's plain
 *   heal. Light of Deliverance's is a **fan** from one source over the Monk.
 * - **The infuse and the hollow**: Infuse Health's band from the Monk's chest
 *   to the ally's, and the banked hand's dark disc at the Monk's heart for
 *   1 s when the Monk paid (`casterPaid`).
 * - **The vigil and the rise**: a resurrection's cast drops motes onto a
 *   pool at the Monk's hand reach (the cast has no target); the land is the
 *   rise on the raised body, a soft white column with a taller core, an
 *   11 u bloom, the settle up the whole body and a 12 u wave from the feet.
 *   It stands in for the respawn column (`body-reactions.ts`).
 * - **The sign**: Signet of Rejuvenation draws a 4 u circle over the weapon
 *   hand in place of the glow, closed as the cast bar fills.
 *
 * Variants come only from `healed`, `healedFor`, `raised`, `casterPaid` and
 * the hit count; nothing reads health, energy or statuses. Every look is
 * pure. Under reduced motion every spill stands at its reach, every pour and
 * bloom at full and the motes where they are, held for the art's life.
 */

import { AREA_ADJACENT, AREA_EARSHOT, AREA_NEARBY } from "@vibewars/game-core";
import type { Box } from "./graphics-cull.js";
import {
  bankedHand,
  bankedHandBounds,
  BANKED_DARK,
  bloom,
  headOver,
  HEAL_SECONDS,
  PLAIN_HEAL,
  pool,
  POUR_HEIGHT,
  POUR_NARROW,
  POUR_WIDE,
  pour,
  pourWidth,
  settle,
  word,
} from "./holy-mend.js";
import { HOLY_CAST } from "./holy-statuses.js";
import { HOLY_CORE, HOLY_GLOW, HOLY_GOLD, HOLY_LIGHT, holyMotes, mote } from "./holy-strikes.js";
import { answerBloom } from "./holy-worn.js";
import { noise } from "./meteor-shower.js";
import { chestOf, clamp01, easeOut, none, TURN } from "./signature-kit.js";
import type {
  CastArt,
  CastFrame,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { ellipse } from "./water-strikes.js";

/** How deep a ring on the floor is drawn, of its width. */
const FLAT = 0.5;

/** The spill's band, px across, and how long it runs out and then fades, s. */
const SPILL_BAND = 8;
const SPILL_RUN = 0.6;
const SPILL_FADE = 0.4;
/** A bloom's own beat, s: grown by one, gone by two. */
const BLOOM_BEAT = 0.3;
/** How long a spill plays: the band out and faded, and the last bloom at its rim gone. */
export const SPILL_SECONDS = SPILL_RUN + 2 * BLOOM_BEAT;
/** The settle's motes on a shared bloom. */
const SHARED_MOTES = 5;

/** The banked hand of Light of Deliverance and Healing Burst: their 20 s Smiting disable. */
export const PARTY_BANKED_SECONDS = 20;

/** The tube's two columns, px either side of the Monk, and their height. */
const TUBE = 22;
const TUBE_HIGH = 40;
/** The fan's source over the Monk's feet, px. */
const SOURCE_UP = 46;
/** The ribbon's lift through its arc, its width and when it leaves and arrives, s. */
const RIBBON_LIFT = 14;
const RIBBON_WIDTH = 4.5;
const RIBBON_FROM = 0.15;
const RIBBON_RUN = 0.3;
/** The infuse's head crossing the gap, s; the hollow's life, s, and its radius, px. */
const INFUSE_RUN = 0.3;
export const HOLLOW_SECONDS = 1;
const HOLLOW = 4;
/** How far under the Monk's hand its chest may sit, px: where the band and the hollow start (#5403). */
const HAND_TO_CHEST = 12;
/** The light the faint band and pour keep. */
const FAINT = 1 / 3;
/** The signet's sign over the hand, px, and how high over it. */
const SIGN = 4;
const SIGN_UP = 8;
/** The signet's second breath: its pour, bloom and core, px. */
const BREATH_POUR = 11.9;
const BREATH_BLOOM = 8;
/** The plain bloom of a pour, px (#5368's). */
const POUR_BLOOM = 7;
/** The rise: column, core and how far over the chest they stand, px; its bloom and wave, px; its life, s. */
const COLUMN = 14;
const COLUMN_CORE = 4;
const COLUMN_HIGH = 72;
const RISE_BLOOM = 11;
const RISE_WAVE = 12;
export const RISE_SECONDS = 1.2;
/** Resurrection Chant's sky point over the ground at the hand, px, and its land pour, px. */
const SKY_UP = 40;
const CHANT_POUR = 10;
/** The vigil's motes at the end of the cast, and its pool's radius then, px. */
const VIGIL_MOTES = 8;
export const VIGIL_POOL = 12;

// --- Beats -----------------------------------------------------------------------

/** A beat at `age` s, `delay` late, `beat` s long: 0 before, 1 as it lands, 2 gone. Landed under reduced motion. */
function beatOf(frame: ImpactFrame, delay = 0, beat = BLOOM_BEAT): number {
  return frame.reducedMotion ? 1 : clamp01((frame.age - delay) / beat / 2) * 2;
}

/** How far a spill has run, 0..1 (#5395 reuses these), and how much light it keeps, 0..1; at its end under reduced motion. */
export function spillRun(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / SPILL_RUN));
}
export function spillLight(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : 1 - clamp01((frame.age - SPILL_RUN) / SPILL_FADE);
}

/** How long after the land a spill from `origin` reaches `at`, s: its share of the reach, on the floor. */
export function reachedAt(origin: Point, at: Point, reach: number): number {
  const far = Math.hypot(at.x - origin.x, (at.y - origin.y) / FLAT);
  return SPILL_RUN * clamp01(far / reach);
}

/** The bodies it healed, and those it raised. */
function healed(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.healed > 0 && !hit.raised);
}
function raised(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.raised);
}

/** A shared bloom's radius for `healedFor`: #5371's answer, capped at the ladder's top. */
export function sharedBloom(healedFor: number): number {
  return Math.min(POUR_WIDE, answerBloom(healedFor));
}

/** The Monk's chest in a strike's frame, from the hand and the feet; `undefined` once gone. */
function casterChest(frame: ImpactFrame): Point | undefined {
  if (frame.caster === undefined || frame.casterFeet === undefined) {
    return undefined;
  }
  const head = headOver(frame.caster, frame.casterFeet);
  return { x: frame.casterFeet.x, y: frame.casterFeet.y - (frame.casterFeet.y - head.y) * 0.58 };
}

/** A box `across` px either side of `x`, `up` px over `y` and `down` under it. */
function boxAround(x: number, y: number, across: number, up: number, down: number): Box {
  return { left: x - across, top: y - up, right: x + across, bottom: y + down };
}

// --- Soft shapes -----------------------------------------------------------------

/**
 * A soft band on the floor round `at`, from radius `inner` to `outer`, from
 * angle `from` to `to`, rad: quads along it, no line.
 */
function floorBand(
  painter: SignaturePainter,
  at: Point,
  inner: number,
  outer: number,
  colour: number,
  alpha: number,
  from = 0,
  to = TURN,
): void {
  if (alpha <= 0 || outer <= 0 || to <= from) {
    return;
  }
  const low = Math.max(0, inner);
  const steps = Math.max(
    4,
    Math.min(64, Math.round(((to - from) / TURN) * Math.max(16, outer / 4))),
  );
  const point = (radius: number, angle: number): Point => ({
    x: at.x + Math.cos(angle) * radius,
    y: at.y + Math.sin(angle) * radius * FLAT,
  });
  painter.fillStyle(colour, alpha);
  for (let step = 0; step < steps; step += 1) {
    const a = from + ((to - from) * step) / steps;
    const b = from + ((to - from) * (step + 1)) / steps;
    painter.fillPoints([point(low, a), point(outer, a), point(outer, b), point(low, b)], true);
  }
}

/** A soft band through `points`, `width` px across: a quad per stretch, no line. */
function bandAlong(
  painter: SignaturePainter,
  points: readonly Point[],
  width: number,
  colour: number,
  alpha: number,
): void {
  if (alpha <= 0 || points.length < 2) {
    return;
  }
  painter.fillStyle(colour, alpha);
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1];
    const b = points[index];
    if (a === undefined || b === undefined) {
      continue;
    }
    const long = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = (-(b.y - a.y) / long) * (width / 2);
    const ny = ((b.x - a.x) / long) * (width / 2);
    painter.fillPoints(
      [
        { x: a.x + nx, y: a.y + ny },
        { x: b.x + nx, y: b.y + ny },
        { x: b.x - nx, y: b.y - ny },
        { x: a.x - nx, y: a.y - ny },
      ],
      true,
    );
  }
}

/** A tapered band from `from`, `start` px across, to `to`, `end` px across. */
export function taper(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  start: number,
  end: number,
  colour: number,
  alpha: number,
): void {
  if (alpha <= 0) {
    return;
  }
  const long = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const nx = -(to.y - from.y) / long;
  const ny = (to.x - from.x) / long;
  painter.fillStyle(colour, alpha);
  painter.fillPoints(
    [
      { x: from.x + (nx * start) / 2, y: from.y + (ny * start) / 2 },
      { x: to.x + (nx * end) / 2, y: to.y + (ny * end) / 2 },
      { x: to.x - (nx * end) / 2, y: to.y - (ny * end) / 2 },
      { x: from.x - (nx * start) / 2, y: from.y - (ny * start) / 2 },
    ],
    true,
  );
}

/** A soft point of light at `at`, `radius` px: a halo, its light and a white heart. */
export function lightPoint(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  alpha: number,
): void {
  if (alpha <= 0 || radius <= 0) {
    return;
  }
  painter.fillStyle(HOLY_LIGHT, 0.3 * alpha);
  painter.fillCircle(at.x, at.y, radius * 1.6);
  painter.fillStyle(HOLY_LIGHT, 0.6 * alpha);
  painter.fillCircle(at.x, at.y, radius);
  painter.fillStyle(HOLY_CORE, 0.95 * alpha);
  painter.fillCircle(at.x, at.y, radius * 0.5);
}

// --- The spill and the shared bloom ------------------------------------------------

/** The spill from `origin` at `run` 0..1 of `reach`, with `light` 0..1 left: the sheet, the band, the core. */
export function spill(
  painter: SignaturePainter,
  origin: Point,
  reach: number,
  run: number,
  light: number,
): void {
  const radius = reach * run;
  if (light <= 0 || radius <= 0) {
    return;
  }
  painter.fillStyle(HOLY_GLOW, 0.08 * light);
  painter.fillPoints(ellipse(origin, radius, FLAT), true);
  floorBand(painter, origin, radius - SPILL_BAND, radius, HOLY_LIGHT, 0.3 * light);
  floorBand(
    painter,
    origin,
    radius - SPILL_BAND * 0.7,
    radius - SPILL_BAND * 0.3,
    HOLY_LIGHT,
    0.35 * light,
  );
  floorBand(
    painter,
    origin,
    radius - SPILL_BAND * 0.56,
    radius - SPILL_BAND * 0.44,
    HOLY_CORE,
    0.8 * light,
  );
}

/** A shared bloom on `hit`, `delay` s after the land: the bloom and the settle, no pour. */
function sharedAir(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  index: number,
  delay: number,
  radius = sharedBloom(hit.healedFor),
): void {
  const k = beatOf(frame, delay);
  bloom(painter, chestOf(hit), k, 1, radius);
  if (k > 0.8) {
    settle(painter, frame, hit, SHARED_MOTES, clamp01((k - 0.8) / 1.2), index);
  }
}

/** A shared bloom's small pool under `hit`, in and out with its beat. */
function sharedGround(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  delay: number,
): void {
  const k = beatOf(frame, delay);
  const light = k < 1 ? k : Math.max(0, 2 - k);
  pool(painter, hit, 0, sharedBloom(hit.healedFor), 0.5 * light);
}

/** The pour onto `chest` with the ladder's `width`, and its pool at `feet`, at the land's beat. */
function originPour(
  painter: SignaturePainter,
  frame: ImpactFrame,
  chest: Point,
  width: number,
): void {
  pour(painter, chest, width, beatOf(frame), 1);
}

/** What a spill from `origin` leaves on the floor: the band, and a small pool under each hit as it blooms. */
export function spillGround(
  painter: SignaturePainter,
  frame: ImpactFrame,
  origin: Point,
  reach: number,
): void {
  spill(painter, origin, reach, spillRun(frame), spillLight(frame));
  for (const hit of healed(frame)) {
    sharedGround(painter, frame, hit, reachedAt(origin, hit.at, reach));
  }
}

/** What it leaves over the bodies: a bloom on each hit as the band reaches it. */
export function spillAir(
  painter: SignaturePainter,
  frame: ImpactFrame,
  origin: Point,
  reach: number,
): void {
  for (const [index, hit] of frame.hits.entries()) {
    if (hit.healed > 0 && !hit.raised) {
      sharedAir(painter, frame, hit, index, reachedAt(origin, hit.at, reach));
    }
  }
}

/** The largest heal among the hits, for the ladder. */
function mostHealed(frame: ImpactFrame): number {
  return Math.max(0, ...frame.hits.map((hit) => hit.healedFor));
}

/** The bounds of a spill of `reach` round `x`, `y`, a bloom on a body at its rim, and a pour's height over it. */
export function spillBounds(reach: number): ImpactArt["bounds"] {
  return (x, y) =>
    boxAround(
      x,
      y,
      reach + SPILL_BAND + 2 * POUR_WIDE,
      reach * FLAT + POUR_HEIGHT * 1.4 + 40,
      reach * FLAT + 20,
    );
}

// --- The ring heals -------------------------------------------------------------------

/**
 * Heal Area and Karei's land: the ladder's pour at `at`, the spill to 40 u
 * and a bloom on each hit. A healed foe blooms as an ally does.
 */
const RING_LAND: ImpactArt = {
  life: () => SPILL_SECONDS,
  paintGround(painter, frame) {
    if (frame.age < SPILL_SECONDS) {
      spillGround(painter, frame, frame.at, AREA_ADJACENT);
    }
  },
  paintAir(painter, frame) {
    if (frame.age >= SPILL_SECONDS) {
      return;
    }
    const tall = frame.hits[0]?.tall ?? 28;
    originPour(
      painter,
      frame,
      { x: frame.at.x, y: frame.at.y - tall * 0.55 },
      pourWidth(mostHealed(frame)),
    );
    spillAir(painter, frame, frame.at, AREA_ADJACENT);
  },
  bounds: spillBounds(AREA_ADJACENT),
};

/** Heal Area (#5383): the top pour on the Monk and the spill to adjacent. */
export const HEAL_AREA: SkillSignature = { cast: HOLY_CAST, impact: RING_LAND };

/**
 * Healing Ring (#5383): the hollow tube round the Monk, two thin columns at
 * 22 u and a ground ring between, the spill from it, nothing on the Monk.
 * It is drawn at `casterFeet`, never `at`, so with no caster it plays nothing.
 */
export const HEALING_RING: SkillSignature = {
  cast: HOLY_CAST,
  impact: {
    life: () => SPILL_SECONDS,
    paintGround(painter, frame) {
      const feet = frame.casterFeet;
      if (feet === undefined || frame.age >= SPILL_SECONDS) {
        return;
      }
      const k = beatOf(frame);
      const light = k < 1 ? k : Math.max(0, 2 - k);
      floorBand(painter, feet, TUBE - 3, TUBE + 3, HOLY_LIGHT, 0.4 * light);
      floorBand(painter, feet, TUBE - 0.6, TUBE + 0.6, HOLY_CORE, 0.7 * light);
      spillGround(painter, frame, feet, AREA_ADJACENT);
    },
    paintAir(painter, frame) {
      const feet = frame.casterFeet;
      if (feet === undefined || frame.age >= SPILL_SECONDS) {
        return;
      }
      const k = beatOf(frame);
      const light = k < 1 ? 1 : Math.max(0, 2 - k);
      const high = TUBE_HIGH * (0.6 + 0.4 * Math.min(1, k));
      for (const side of [-1, 1]) {
        const x = feet.x + side * TUBE;
        taper(painter, { x, y: feet.y }, { x, y: feet.y - high }, 4, 6, HOLY_LIGHT, 0.3 * light);
        taper(painter, { x, y: feet.y }, { x, y: feet.y - high }, 1.4, 1.8, HOLY_CORE, 0.7 * light);
      }
      spillAir(painter, frame, feet, AREA_ADJACENT);
    },
    bounds: spillBounds(AREA_ADJACENT + 60),
  },
};

/**
 * Karei's circle during the cast: a soft line at 40 u round the feet,
 * running clockwise from the front with a bright head, closed as the bar
 * fills and fading just after.
 */
const KAREI_CAST: CastArt = {
  paintGround(painter, frame) {
    const { beat } = frame;
    const run =
      beat.phase === "casting"
        ? frame.reducedMotion
          ? 1
          : beat.progress
        : beat.phase === "released"
          ? 1
          : 0;
    const light = beat.phase === "released" ? 1 - clamp01((frame.clock - beat.since) / 0.3) : 1;
    if (run <= 0 || light <= 0) {
      return;
    }
    const from = TURN / 4;
    floorBand(
      painter,
      frame.feet,
      AREA_ADJACENT - 2,
      AREA_ADJACENT + 2,
      HOLY_LIGHT,
      0.35 * light,
      from,
      from + TURN * run,
    );
    floorBand(
      painter,
      frame.feet,
      AREA_ADJACENT - 0.6,
      AREA_ADJACENT + 0.6,
      HOLY_CORE,
      0.75 * light,
      from,
      from + TURN * run,
    );
    if (run < 1) {
      const head = from + TURN * run;
      lightPoint(
        painter,
        {
          x: frame.feet.x + Math.cos(head) * AREA_ADJACENT,
          y: frame.feet.y + Math.sin(head) * AREA_ADJACENT * FLAT,
        },
        2.4,
        light,
      );
    }
  },
  paintAir(painter, frame) {
    HOLY_CAST.paintAir(painter, frame);
  },
};

/** Karei's Healing Circle (#5383): the circle drawn in the cast, then Heal Area's land inside it. */
export const KAREIS_HEALING_CIRCLE: SkillSignature = { cast: KAREI_CAST, impact: RING_LAND };

// --- The party heals --------------------------------------------------------------------

/** Heal Party (#5383): the rain, the plain pour, bloom and pool on every body it healed. */
export const HEAL_PARTY: SkillSignature = { impact: PLAIN_HEAL };

/** The fan's source over feet at `feet`. */
export function sourceOver(feet: Point): Point {
  return { x: feet.x, y: feet.y - SOURCE_UP };
}

/** The banked hand at `caster` for 20 s, its rim thinning; nothing once the Monk has gone. */
function partyBanked(painter: SignaturePainter, frame: ImpactFrame): void {
  if (frame.caster !== undefined && frame.age < PARTY_BANKED_SECONDS) {
    bankedHand(
      painter,
      frame.caster,
      frame.reducedMotion ? 1 : 1 - clamp01(frame.age / PARTY_BANKED_SECONDS),
    );
  }
}

/** Light of Deliverance's cast: the hand's glow, and the source gathering 46 u over the feet. */
const DELIVERANCE_CAST: CastArt = {
  paintGround: none,
  paintAir(painter, frame) {
    HOLY_CAST.paintAir(painter, frame);
    if (frame.beat.phase === "casting") {
      const grow = frame.reducedMotion ? 1 : frame.beat.progress;
      lightPoint(painter, sourceOver(frame.feet), 1.5 + 2.5 * grow, 0.5 + 0.5 * grow);
    }
  },
};

/**
 * Light of Deliverance (#5383, elite): from one source over the Monk, tapered
 * bands fan to each chest it healed, which blooms with no pool. With no
 * caster in view it plays as the rain. The price is the banked hand, 20 s.
 */
export const LIGHT_OF_DELIVERANCE: SkillSignature = {
  cast: DELIVERANCE_CAST,
  impact: {
    life: () => PARTY_BANKED_SECONDS,
    casterBounds: bankedHandBounds,
    paintGround(painter, frame) {
      if (frame.casterFeet === undefined) {
        PLAIN_HEAL.paintGround(painter, frame);
      }
    },
    paintAir(painter, frame) {
      partyBanked(painter, frame);
      if (frame.casterFeet === undefined) {
        PLAIN_HEAL.paintAir(painter, frame);
        return;
      }
      if (frame.age >= HEAL_SECONDS + BLOOM_BEAT) {
        return;
      }
      const source = sourceOver(frame.casterFeet);
      const k = beatOf(frame);
      const light = k < 1 ? 1 : Math.max(0, 2 - k);
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.healed === 0) {
          continue;
        }
        const chest = chestOf(hit);
        const on = Math.min(1, k);
        const end = {
          x: source.x + (chest.x - source.x) * on,
          y: source.y + (chest.y - source.y) * on,
        };
        const width = pourWidth(hit.healedFor) * 0.6;
        taper(painter, source, end, 1.5, width, HOLY_LIGHT, 0.35 * light);
        taper(painter, source, end, 0.6, width * 0.35, HOLY_CORE, 0.7 * light);
        sharedAir(painter, frame, hit, index, BLOOM_BEAT / 2);
      }
      lightPoint(painter, source, 4, light);
    },
    bounds: (x, y) => boxAround(x, y, AREA_EARSHOT, AREA_EARSHOT * FLAT + 80, AREA_EARSHOT * FLAT),
  },
};

// --- Healing Burst and Healing Ribbon ------------------------------------------------------

/** The pour on the target, `hits[0]`, and its pool: the heal shared from it. */
function targetPour(painter: SignaturePainter, frame: ImpactFrame, target: ImpactHit): void {
  originPour(painter, frame, chestOf(target), pourWidth(target.healedFor));
}
function targetPool(painter: SignaturePainter, frame: ImpactFrame, target: ImpactHit): void {
  const k = beatOf(frame);
  pool(painter, target, 0, pourWidth(target.healedFor), k < 1 ? k : Math.max(0, 2 - k));
}

/**
 * Healing Burst (#5383, elite): the ladder's pour on the target, the one
 * wave on the board that runs to earshot from its feet, a bloom on each
 * other body it healed, and the banked hand for 20 s. The target is not in
 * the splash: it blooms once.
 */
export const HEALING_BURST: SkillSignature = {
  impact: {
    life: () => PARTY_BANKED_SECONDS,
    casterBounds: bankedHandBounds,
    paintGround(painter, frame) {
      const target = frame.hits[0];
      if (target === undefined || frame.age >= SPILL_SECONDS) {
        return;
      }
      targetPool(painter, frame, target);
      spillGround(painter, frame, target.at, AREA_EARSHOT);
    },
    paintAir(painter, frame) {
      partyBanked(painter, frame);
      const target = frame.hits[0];
      if (target === undefined || frame.age >= SPILL_SECONDS) {
        return;
      }
      targetPour(painter, frame, target);
      spillAir(painter, frame, target.at, AREA_EARSHOT);
    },
    bounds: spillBounds(AREA_EARSHOT),
  },
};

/** A ribbon's arc from `from` to `to`, lifting 14 u, cut at `run` 0..1: its points. */
function ribbonPoints(from: Point, to: Point, run: number): Point[] {
  const steps = Math.max(1, Math.ceil(10 * run));
  return Array.from({ length: steps + 1 }, (_, step) => {
    const t = (run * step) / steps;
    return {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t - RIBBON_LIFT * 4 * t * (1 - t),
    };
  });
}

/**
 * Healing Ribbon (#5383): the ladder's pour on the target, the spill to
 * nearby from its feet, and from its chest a soft ribbon to each other body
 * healed, which blooms as the ribbon arrives, no pour and no pool. One hit
 * is no ribbon.
 */
export const HEALING_RIBBON: SkillSignature = {
  impact: {
    life: () => SPILL_SECONDS,
    paintGround(painter, frame) {
      const target = frame.hits[0];
      if (target === undefined || frame.age >= SPILL_SECONDS) {
        return;
      }
      targetPool(painter, frame, target);
      spill(painter, target.at, AREA_NEARBY, spillRun(frame), spillLight(frame));
    },
    paintAir(painter, frame) {
      const [target, ...tied] = frame.hits;
      if (target === undefined) {
        return;
      }
      targetPour(painter, frame, target);
      if (target.healed > 0) {
        sharedAir(painter, frame, target, 0, BLOOM_BEAT / 2, POUR_BLOOM);
      }
      const from = chestOf(target);
      const run = frame.reducedMotion ? 1 : clamp01((frame.age - RIBBON_FROM) / RIBBON_RUN);
      const light = frame.reducedMotion
        ? 1
        : 1 - clamp01((frame.age - RIBBON_FROM - RIBBON_RUN) / (2 * BLOOM_BEAT));
      for (const [index, hit] of tied.entries()) {
        if (hit.healed === 0) {
          continue;
        }
        const points = ribbonPoints(from, chestOf(hit), run);
        bandAlong(painter, points, RIBBON_WIDTH, HOLY_LIGHT, 0.4 * light);
        bandAlong(painter, points, 1.2, HOLY_CORE, 0.8 * light);
        const head = points[points.length - 1];
        if (run > 0 && run < 1 && head !== undefined) {
          lightPoint(painter, head, 2.2, 1);
        }
        sharedAir(painter, frame, hit, index + 1, RIBBON_FROM + RIBBON_RUN);
      }
    },
    bounds: spillBounds(AREA_NEARBY + 20),
  },
};

// --- Infuse Health -------------------------------------------------------------------------

/** The hollow at the Monk's heart: the banked hand's dark disc and gold rim, `left` 1..0 dimming it. */
function hollow(painter: SignaturePainter, heart: Point, left: number): void {
  painter.fillStyle(HOLY_GOLD, 0.8 * left);
  painter.fillCircle(heart.x, heart.y, HOLLOW + 0.8);
  painter.fillStyle(BANKED_DARK, 0.85 * left);
  painter.fillCircle(heart.x, heart.y, HOLLOW);
}

/** The hollow at the Monk's heart for 1 s from the land, dimming; none once the Monk is gone (#5395 reuses it). */
export function casterHollow(painter: SignaturePainter, frame: ImpactFrame): void {
  const chest = casterChest(frame);
  if (chest === undefined || frame.age >= HOLLOW_SECONDS) {
    return;
  }
  const left = frame.reducedMotion ? 1 : 1 - clamp01(frame.age / HOLLOW_SECONDS);
  hollow(painter, { x: chest.x - 3, y: chest.y - 2 }, left);
}

/**
 * Infuse Health (#5383): no sky. The Monk's own light runs as a band from
 * the Monk's chest to the ally's, the ladder's width, and the ally blooms
 * with the settle and a pool. The hollow opens at the Monk's heart for 1 s,
 * only when the Monk paid. On a full ally (an empty hit) the band runs faint
 * and fills nothing.
 */
export const INFUSE_HEALTH: SkillSignature = {
  impact: {
    life: () => HOLLOW_SECONDS,
    emptyTarget: true,
    paintGround(painter, frame) {
      for (const hit of frame.hits) {
        if (hit.healed > 0) {
          sharedGround(painter, frame, hit, INFUSE_RUN);
        }
      }
    },
    paintAir(painter, frame) {
      if (frame.casterPaid > 0) {
        casterHollow(painter, frame);
      }
      const chest = casterChest(frame);
      if (frame.age >= HEAL_SECONDS) {
        return;
      }
      const run = frame.reducedMotion ? 1 : clamp01(frame.age / INFUSE_RUN);
      const light = frame.reducedMotion
        ? 1
        : 1 - clamp01((frame.age - INFUSE_RUN) / (HEAL_SECONDS - INFUSE_RUN));
      for (const [index, hit] of frame.hits.entries()) {
        const filled = hit.healed > 0;
        if (chest !== undefined) {
          const to = chestOf(hit);
          const head = { x: chest.x + (to.x - chest.x) * run, y: chest.y + (to.y - chest.y) * run };
          const width = filled ? pourWidth(hit.healedFor) : POUR_NARROW;
          const shown = (filled ? 1 : FAINT) * light;
          bandAlong(painter, [chest, head], width, HOLY_LIGHT, 0.35 * shown);
          bandAlong(painter, [chest, head], width * 0.3, HOLY_CORE, 0.8 * shown);
        }
        if (filled) {
          sharedAir(painter, frame, hit, index, INFUSE_RUN);
        }
      }
    },
    bounds: (x, y) => boxAround(x, y, 260, 120, 40),
    casterBounds: (hand) =>
      boxAround(hand.x, hand.y, POUR_WIDE, POUR_WIDE, HAND_TO_CHEST + POUR_WIDE),
  },
};

// --- Signet of Rejuvenation ---------------------------------------------------------------

/** The sign: a soft 4 u circle over the weapon hand, drawn clockwise as the cast fills, in place of the glow. */
export const SIGN_CAST: CastArt = {
  paintGround: none,
  paintAir(painter, frame) {
    const { beat } = frame;
    const run = beat.phase === "casting" ? (frame.reducedMotion ? 1 : beat.progress) : 1;
    const light =
      beat.phase === "casting"
        ? 1
        : beat.phase === "released"
          ? 1 - clamp01((frame.clock - beat.since) / 0.3)
          : 0;
    if (light <= 0 || run <= 0) {
      return;
    }
    const centre = { x: frame.hand.x, y: frame.hand.y - SIGN_UP };
    const steps = Math.max(1, Math.ceil(16 * run));
    const at = (step: number): Point => {
      const angle = -TURN / 4 + (TURN * run * step) / steps;
      return { x: centre.x + Math.cos(angle) * SIGN, y: centre.y + Math.sin(angle) * SIGN };
    };
    const points = Array.from({ length: steps + 1 }, (_, step) => at(step));
    bandAlong(painter, points, 2.2, HOLY_LIGHT, 0.45 * light);
    bandAlong(painter, points, 0.9, HOLY_CORE, 0.9 * light);
  },
};

/**
 * Signet of Rejuvenation (#5383): the ladder's bottom pour with Orison's
 * shape; its second heal event (`healed >= 2`) is the second breath, a
 * taller white core inside a wider pour and a bloom a size up.
 */
export const SIGNET_OF_REJUVENATION: SkillSignature = {
  cast: SIGN_CAST,
  impact: {
    life: () => HEAL_SECONDS,
    paintGround(painter, frame) {
      if (frame.age >= HEAL_SECONDS) {
        return;
      }
      for (const hit of healed(frame)) {
        targetPool(painter, frame, hit);
      }
    },
    paintAir(painter, frame) {
      if (frame.age >= HEAL_SECONDS) {
        return;
      }
      const k = beatOf(frame);
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.healed === 0) {
          continue;
        }
        const breath = hit.healed >= 2;
        const chest = chestOf(hit);
        pour(painter, chest, breath ? BREATH_POUR : POUR_NARROW, k, 1);
        if (breath) {
          const light = (k < 1 ? Math.min(1, k) : Math.max(0, 2 - k)) * 0.85;
          const high = POUR_HEIGHT * 1.3 * (0.6 + 0.4 * Math.min(1, k));
          taper(painter, chest, { x: chest.x, y: chest.y - high }, 2.6, 3.2, HOLY_CORE, light);
        }
        sharedAir(painter, frame, hit, index, BLOOM_BEAT / 2, breath ? BREATH_BLOOM : POUR_BLOOM);
      }
    },
    bounds: (x, y) => boxAround(x, y, 40, POUR_HEIGHT * 1.6 + 50, 20),
  },
};

// --- The resurrections ------------------------------------------------------------------

/** Where the vigil is: the floor at the Monk's hand reach, as the cast has no target. */
function vigilAt(frame: CastFrame): Point {
  return { x: frame.hand.x, y: frame.feet.y };
}

/** How far the cast is, 0..1, or `undefined` when it is not casting. Full under reduced motion. */
function castRun(frame: CastFrame): number | undefined {
  return frame.beat.phase === "casting"
    ? frame.reducedMotion
      ? 1
      : frame.beat.progress
    : undefined;
}

/** The vigil's pool gathering at `at` as the cast runs. */
function vigilPool(painter: SignaturePainter, at: Point, run: number): void {
  const radius = VIGIL_POOL * (0.3 + 0.7 * run);
  painter.fillStyle(HOLY_GLOW, 0.2 + 0.2 * run);
  painter.fillPoints(ellipse(at, radius, FLAT), true);
  painter.fillStyle(HOLY_LIGHT, 0.25 + 0.25 * run);
  painter.fillPoints(ellipse(at, radius * 0.5, FLAT), true);
}

/** The vigil's motes falling from `from` onto `to`, more as the cast runs; standing still under reduced motion. */
function vigilMotes(
  painter: SignaturePainter,
  frame: CastFrame,
  from: Point,
  to: Point,
  run: number,
): void {
  const count = 2 + Math.round((VIGIL_MOTES - 2) * run);
  for (let index = 0; index < count; index += 1) {
    const phase = noise(frame.seed, 800 + index);
    const t = frame.reducedMotion ? phase : (frame.clock * 0.9 + phase) % 1;
    const sway = (noise(frame.seed, 820 + index) - 0.5) * 6;
    mote(
      painter,
      { x: from.x + (to.x - from.x) * t + sway * (1 - t), y: from.y + (to.y - from.y) * t },
      1,
      0.9 * (1 - t * 0.5),
    );
  }
}

/** Restore Life's and Renew Life's vigil (and Rebirth's, #5395): the touch on the palm, motes falling from it, the pool gathering. */
export const VIGIL_CAST: CastArt = {
  paintGround(painter, frame) {
    const run = castRun(frame);
    if (run !== undefined) {
      vigilPool(painter, vigilAt(frame), run);
    }
  },
  paintAir(painter, frame) {
    const run = castRun(frame);
    if (run === undefined) {
      return;
    }
    lightPoint(painter, frame.hand, 2.5 + run, 0.8);
    vigilMotes(painter, frame, frame.hand, vigilAt(frame), run);
  },
};

/**
 * Resurrection Chant's cast: Word of Healing's two arcs from the mouth,
 * repeating, and the sky point 40 u over the floor at the hand reach with
 * the vigil's motes falling from it onto the pool.
 */
const CHANT_CAST: CastArt = {
  paintGround(painter, frame) {
    VIGIL_CAST.paintGround(painter, frame);
  },
  paintAir(painter, frame) {
    const run = castRun(frame);
    if (run === undefined) {
      return;
    }
    const spoken = frame.reducedMotion ? 1 : (frame.clock * 1.2) % 1;
    word(painter, headOver(frame.hand, frame.feet), spoken, false, 1 - 0.6 * spoken);
    const floor = vigilAt(frame);
    const sky = { x: floor.x, y: floor.y - SKY_UP };
    lightPoint(painter, sky, 2.4, 0.9);
    vigilMotes(painter, frame, sky, floor, run);
  },
};

/** The rise's beat: the column up by 0.3 s, standing, gone by its life. Full under reduced motion. */
function riseOf(frame: ImpactFrame): { up: number; light: number } {
  if (frame.reducedMotion) {
    return { up: 1, light: 1 };
  }
  return {
    up: easeOut(clamp01(frame.age / 0.3)),
    light: 1 - clamp01((frame.age - 0.8) / (RISE_SECONDS - 0.8)),
  };
}

/** The rise over a raised body: the column, its taller core, the 11 u bloom and the settle up the body. */
function riseAir(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  index: number,
  column: number,
): void {
  const { up, light } = riseOf(frame);
  if (light <= 0) {
    return;
  }
  const chest = chestOf(hit);
  const top = chest.y - COLUMN_HIGH * up;
  taper(painter, hit.at, { x: hit.at.x, y: top }, column, column * 1.1, HOLY_LIGHT, 0.3 * light);
  taper(
    painter,
    hit.at,
    { x: hit.at.x, y: top },
    column * 0.6,
    column * 0.6,
    HOLY_LIGHT,
    0.3 * light,
  );
  taper(
    painter,
    hit.at,
    { x: hit.at.x, y: top - 12 * up },
    COLUMN_CORE,
    COLUMN_CORE * 0.7,
    HOLY_CORE,
    0.85 * light,
  );
  const k = beatOf(frame, 0.15, 0.4);
  bloom(painter, chest, Math.min(1, k), light, RISE_BLOOM);
  if (!frame.reducedMotion && frame.age > 0.3) {
    holyMotes(
      painter,
      { x: hit.at.x, y: hit.at.y },
      8,
      hit.tall * 0.5,
      frame.seed * 37 + index,
      clamp01((frame.age - 0.3) / (RISE_SECONDS - 0.3)),
    );
  }
}

/** The rise's 12 u wave from the feet, at its full ring under reduced motion. */
function riseGround(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): void {
  const { light } = riseOf(frame);
  const run = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / 0.5));
  const radius = RISE_WAVE * (0.3 + 0.7 * run);
  floorBand(painter, hit.at, radius - 3, radius, HOLY_LIGHT, 0.45 * light);
  floorBand(painter, hit.at, radius - 1.8, radius - 1.2, HOLY_CORE, 0.8 * light);
}

/** A resurrection's land: the rise on each body it raised, its column `column` px across, and `more` for what else it does (#5395 reuses it). */
export function rising(
  more?: Pick<ImpactArt, "paintGround" | "paintAir">,
  reach = COLUMN,
  column = COLUMN,
): ImpactArt {
  return {
    life: () => RISE_SECONDS,
    paintGround(painter, frame) {
      if (frame.age >= RISE_SECONDS) {
        return;
      }
      for (const hit of raised(frame)) {
        riseGround(painter, frame, hit);
      }
      more?.paintGround(painter, frame);
    },
    paintAir(painter, frame) {
      if (frame.age >= RISE_SECONDS) {
        return;
      }
      more?.paintAir(painter, frame);
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.raised) {
          riseAir(painter, frame, hit, index, column);
        }
      }
    },
    bounds: (x, y) =>
      boxAround(x, y, reach + 20, Math.max(reach * FLAT, 0) + COLUMN_HIGH + 70, reach * FLAT + 20),
  };
}

/** Restore Life (#5383): the vigil at the hand, then the rise on the raised body. */
export const RESTORE_LIFE: SkillSignature = { cast: VIGIL_CAST, impact: rising() };

/**
 * Resurrection Chant (#5383): the chant and the sky point, then a 10 u pour
 * from the sky onto the raised body with the rise inside it.
 */
export const RESURRECTION_CHANT: SkillSignature = {
  cast: CHANT_CAST,
  impact: rising({
    paintGround: none,
    paintAir(painter, frame) {
      for (const hit of raised(frame)) {
        pour(painter, chestOf(hit), CHANT_POUR, beatOf(frame), 1);
      }
    },
  }),
};

/**
 * Renew Life (#5383): Restore Life's, and at the land the spill from the
 * raised body to earshot with a bloom on each body it healed.
 */
export const RENEW_LIFE: SkillSignature = {
  cast: VIGIL_CAST,
  impact: rising(
    {
      paintGround(painter, frame) {
        const origin = raised(frame)[0];
        if (origin !== undefined && frame.age < SPILL_SECONDS) {
          spillGround(painter, frame, origin.at, AREA_EARSHOT);
        }
      },
      paintAir(painter, frame) {
        const origin = raised(frame)[0];
        if (origin !== undefined && frame.age < SPILL_SECONDS) {
          spillAir(painter, frame, origin.at, AREA_EARSHOT);
        }
      },
    },
    AREA_EARSHOT,
  ),
};

export const HOLY_PARTY_SIGNATURES: SignatureTable = {
  // Healing Prayers: shared heals and resurrections (#5383).
  "monk.heal-area": HEAL_AREA,
  "monk.healing-ring": HEALING_RING,
  "monk.kareis-healing-circle": KAREIS_HEALING_CIRCLE,
  "monk.heal-party": HEAL_PARTY,
  "monk.light-of-deliverance": LIGHT_OF_DELIVERANCE,
  "monk.healing-burst": HEALING_BURST,
  "monk.healing-ribbon": HEALING_RIBBON,
  "monk.infuse-health": INFUSE_HEALTH,
  "monk.signet-of-rejuvenation": SIGNET_OF_REJUVENATION,
  "monk.restore-life": RESTORE_LIFE,
  "monk.resurrection-chant": RESURRECTION_CHANT,
  "monk.renew-life": RENEW_LIFE,
};
