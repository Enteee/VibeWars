/**
 * Death Magic, the chills (#5413, ADR-0070): the Necromancer's cold, after
 * `docs/art/5273-dark-chill-study.md`. Cold is smoke that stiffens, and the
 * test is told by where the cue lands:
 *
 * - **The rime star**: a deep smoke blot at the chest with six straight
 *   pale spines, white at the tips, still and symmetric where the body
 *   burst tumbles. Every chill lands it, one per damage event; the second
 *   is **the echo**, the same star deeper, 100 ms behind.
 * - **The clot after it**: a passed test is the condition's clot landing
 *   after the star, in its cue colour, never a second colour on the star.
 * - **The cold motes**: Deathly Swarm's seven pale beads in a loose cloud
 *   over a deep three-disc trail, and the small star they splash into.
 * - **The vile palm**: Blood's dark palm flash with a bile bruise ring.
 * - **The discord**: two half rings round the chest that do not meet, the
 *   hex's violet left and the condition's cue right, out of phase, a white
 *   split growing between them over a small body burst.
 * - **The miasma**: three flat olive-grey wisps over the hex pool, lit on
 *   top in the disease cue's olive, while Vile Miasma is worn.
 *
 * A bonus look comes only from what the frame carries (`damage` events,
 * `applied`, `healed`, `targeted`, `firstCondition`), never from amounts.
 * Under reduced motion the star stands at full spines, the clots at their
 * final blot, the swarm is a pale line from hand to chest, and nothing
 * drifts.
 */

import { AREA_IN_THE_AREA } from "@vibewars/game-core";
import { axesOf, none, offset, paintShotShadow, tailOf } from "./air-strikes.js";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { HEX_COLOUR } from "./body-rings.js";
import { chestOf } from "./dark-curses.js";
import {
  clotBeat,
  clotFade,
  colourOf,
  flankOf,
  handBounds,
  paintClot,
  paintPlague,
} from "./dark-rot.js";
import { burst, darkPalm } from "./dark-steals.js";
import {
  airFade,
  DARK_DEEP,
  DARK_GREEN,
  DARK_GREEN_DEEP,
  DARK_PULSE,
  DARK_RIM,
  DARK_SMOKE,
  darkPulse,
  hitSeed,
  lifeThread,
  MAROON,
  seeded,
  threadBeat,
  type ThreadLook,
} from "./dark-strikes.js";
import { DARK_CAST, hex, POOL_DROP, wearerOf } from "./dark-statuses.js";
import { AIR_CAP, boundsAround, capped, clamp01, easeOut } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyFrame,
  Point,
  ProjectileArt,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";

/** The star's white tips, and the Dark grey a half ring takes with no condition to show. */
const WHITE = 0xffffff;
const DARK_GREY = 0x8a8594;
/** The miasma's wisps: olive-grey smoke. */
const MIASMA = 0x6f6c4c;

// --- The rime star ---------------------------------------------------------------------

/** How long the star grows, s, when it starts to go, and how long it takes to. */
const STAR_GROW = 0.1;
const STAR_HOLD = 0.25;
const STAR_GO = 0.2;
/** How far behind the one before each further star lands, s: the echo's 100 ms. */
export const ECHO_DELAY = 0.1;
/** The star's blot and its spines, px at scale 1. */
const STAR_BLOT = 3.2;
const STAR_SPINE = 6.5;
const SPINES = 6;

/** How far a star `delay` s into the strike has grown, and how much of it is left; both 0 before it lands. */
export function starBeat(frame: ImpactFrame, delay: number): { k: number; alpha: number } {
  if (frame.reducedMotion) {
    return { k: 1, alpha: 1 };
  }
  const age = frame.age - delay;
  if (age < 0) {
    return { k: 0, alpha: 0 };
  }
  return {
    k: easeOut(clamp01(age / STAR_GROW)),
    alpha: 1 - clamp01((age - STAR_HOLD) / STAR_GO),
  };
}

/**
 * The rime star at `at`, `scale` of its size, `k` of its spines grown: a
 * deep blot under a smoke halo, six straight pale spines, white tipped.
 * `deep` is the echo: the blot darker and wider, the spines the rim's.
 */
export function paintRimeStar(
  painter: SignaturePainter,
  at: Point,
  scale: number,
  k: number,
  alpha: number,
  deep = false,
): void {
  if (alpha <= 0 || k <= 0) {
    return;
  }
  const blot = STAR_BLOT * scale * (deep ? 1.2 : 1);
  painter.fillStyle(DARK_SMOKE, 0.45 * alpha);
  painter.fillCircle(at.x, at.y, blot * 1.7);
  painter.fillStyle(DARK_DEEP, (deep ? 1 : 0.9) * alpha);
  painter.fillCircle(at.x, at.y, blot);
  const reach = blot + STAR_SPINE * scale * k;
  for (let spine = 0; spine < SPINES; spine += 1) {
    const angle = -Math.PI / 2 + (spine / SPINES) * Math.PI * 2;
    const root = { x: at.x + Math.cos(angle) * blot * 0.6, y: at.y + Math.sin(angle) * blot * 0.6 };
    const tip = { x: at.x + Math.cos(angle) * reach, y: at.y + Math.sin(angle) * reach };
    painter.lineStyle(1.8 * scale, DARK_DEEP, 0.7 * alpha);
    painter.lineBetween(root.x, root.y, tip.x, tip.y);
    painter.lineStyle(0.9 * scale, deep ? DARK_RIM : DARK_PULSE, alpha);
    painter.lineBetween(root.x, root.y, tip.x, tip.y);
    painter.fillStyle(deep ? DARK_PULSE : WHITE, alpha);
    painter.fillCircle(tip.x, tip.y, 0.8 * scale);
  }
}

/** The chest of the body `hit` struck: where every chill lands. */
function chestAt(frame: ImpactFrame, hit: ImpactHit): Point {
  return chestOf(wearerOf(frame, hit));
}

/** The hits a chill damaged: a body it only touched draws no star. */
function damaged(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.damage > 0);
}

/** One star per damage event on `hit` at `at`, each `ECHO_DELAY` behind the one before: the echo is the second. */
function paintStars(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  at: Point,
): void {
  for (let event = 0; event < hit.damage; event += 1) {
    const beat = starBeat(frame, event * ECHO_DELAY);
    // Under reduced motion the echo stands a step behind, not a beat.
    const shifted = frame.reducedMotion ? { x: at.x - 2 * event, y: at.y - event } : at;
    paintRimeStar(painter, shifted, 1, beat.k, beat.alpha, event > 0);
  }
}

// --- The clot after it -----------------------------------------------------------------

/** When a clot lands after the star, s. */
const CLOT_AFTER = 0.12;

/** `statusId`'s clot at `at` on a body given it, landing `delay` s into the strike and playing `pace` times as fast. */
function paintClotAfter(
  painter: SignaturePainter,
  frame: ImpactFrame,
  at: Point,
  statusId: string,
  delay: number,
  pace: number,
): void {
  const late = { ...frame, age: (frame.age - delay) * pace };
  if (!frame.reducedMotion && late.age < 0) {
    return;
  }
  paintClot(painter, at, colourOf(statusId), clotBeat(late), clotFade(late));
}

/** Where a fallen body lies: its ellipse on the floor, a little above the feet. */
function fallenAt(hit: ImpactHit): Point {
  return { x: hit.at.x, y: hit.at.y - 2 };
}

/** A chill strike playing to the air cap, drawn by `paint` on the air layer alone. */
function chill(
  paint: (painter: SignaturePainter, frame: ImpactFrame) => void,
  more: Partial<ImpactArt> = {},
): SkillSignature {
  return capped({
    cast: DARK_CAST,
    impact: {
      life: () => AIR_CAP,
      paintGround: none,
      paintAir: paint,
      bounds: boundsAround,
      ...more,
    },
  });
}

/** Deathly Chill (#5413): one star per damage event, the second the echo. It never reads the amount. */
export const DEATHLY_CHILL = chill((painter, frame) => {
  for (const hit of damaged(frame)) {
    paintStars(painter, frame, hit, chestAt(frame, hit));
  }
});

/** Fetid Ground (#5413): the star; poisoned, the foe was down, and star and clot sit on the fallen ellipse. */
export const FETID_GROUND = chill((painter, frame) => {
  for (const hit of damaged(frame)) {
    const down = hit.applied.includes("poison");
    paintStars(painter, frame, hit, down ? fallenAt(hit) : chestAt(frame, hit));
    if (down) {
      paintClotAfter(painter, frame, fallenAt(hit), "poison", CLOT_AFTER, 1);
    }
  }
});

/** Toxic Chill (#5413, elite): the star; Poison's clot after it on the flank when it took. */
export const TOXIC_CHILL = chill((painter, frame) => {
  for (const hit of damaged(frame)) {
    paintStars(painter, frame, hit, chestAt(frame, hit));
    if (hit.applied.includes("poison")) {
      paintClotAfter(painter, frame, flankOf(wearerOf(frame, hit)), "poison", CLOT_AFTER, 1);
    }
  }
});

/** Bitter Chill (#5413): the star. Its instant recharge is the skill bar's, and draws nothing. */
export const BITTER_CHILL = chill((painter, frame) => {
  for (const hit of damaged(frame)) {
    paintStars(painter, frame, hit, chestAt(frame, hit));
  }
});

// --- Taste of Pain ---------------------------------------------------------------------

/** The taste's thread: Blood's, with no droplet riding it. */
const TASTE: ThreadLook = { width: 2.4, amp: 3.5, sag: 3, drops: 0 };
const TASTE_SECONDS = 0.25;
const TASTE_PULSE = 6;

/**
 * Taste of Pain (#5413): healed, Blood's life thread from the target's chest
 * to the hand, a deep bead where it starts; with the target out of sight,
 * the pulse at the hand alone. No heal, the test failed: nothing.
 */
export const TASTE_OF_PAIN = chill(
  (painter, frame) => {
    if (frame.caster === undefined || !frame.hits.some((hit) => hit.healed > 0)) {
      return;
    }
    const beat = threadBeat(frame, 0, TASTE_SECONDS);
    const target = frame.hits.find((hit) => hit.targeted);
    if (target !== undefined) {
      const from = chestAt(frame, target);
      painter.fillStyle(DARK_DEEP, 0.95 * beat.alpha);
      painter.fillCircle(from.x, from.y, 2.2);
      painter.fillStyle(MAROON, 0.8 * beat.alpha);
      painter.fillCircle(from.x - 0.5, from.y - 0.6, 1);
      lifeThread(painter, from, frame.caster, hitSeed(frame, 0), beat, TASTE);
    }
    darkPulse(painter, frame.caster, TASTE_PULSE, beat.pulse);
  },
  { emptyTarget: true, casterBounds: handBounds },
);

// --- Vile Touch ------------------------------------------------------------------------

const PALM_PRESS = 0.08;
const BRUISE = 6.5;

/** Vile Touch (#5413): the vile palm at the chest, no star. */
export const VILE_TOUCH = chill((painter, frame) => {
  const k = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / PALM_PRESS));
  const alpha = airFade(frame);
  for (const hit of damaged(frame)) {
    const chest = chestAt(frame, hit);
    darkPalm(painter, chest, k, MAROON, alpha);
    painter.lineStyle(2.2, DARK_GREEN_DEEP, 0.7 * alpha);
    painter.strokeCircle(chest.x, chest.y, BRUISE * k);
    painter.lineStyle(1, DARK_GREEN, 0.9 * alpha);
    painter.strokeCircle(chest.x, chest.y, BRUISE * k);
  }
});

// --- Virulence -------------------------------------------------------------------------

/**
 * When the clots land on the chest, as the thread's first mote rides in, s,
 * how much faster than a clot they play, so they are gone by the air cap,
 * and how far apart they fan, px.
 */
const VIRULENCE_CLOTS_AT = 0.26;
const VIRULENCE_CLOT_PACE = 1.25;
const CLOT_FAN = 5.5;

/**
 * Virulence (#5413, elite): the plague thread from the hand with one mote
 * per condition it gave, then one clot each fanned on the chest in the
 * order given. No condition on the foe, no hit: nothing.
 */
export const VIRULENCE = chill((painter, frame) => {
  const target = frame.hits.find((hit) => hit.applied.length > 0);
  if (target === undefined) {
    return;
  }
  const chest = chestAt(frame, target);
  if (frame.caster !== undefined) {
    paintPlague(painter, frame, frame.caster, chest, target.applied.map(colourOf), 0, false);
  }
  const middle = (target.applied.length - 1) / 2;
  for (const [index, statusId] of target.applied.entries()) {
    const at = { x: chest.x + (index - middle) * CLOT_FAN, y: chest.y };
    paintClotAfter(painter, frame, at, statusId, VIRULENCE_CLOTS_AT, VIRULENCE_CLOT_PACE);
  }
});

// --- Deathly Swarm ---------------------------------------------------------------------

/** The cloud's beads and how loose it is, px; the trail's discs and how far back they run. */
const MOTES = 7;
const CLOUD = 4.5;
const TRAIL = 3;
const TRAIL_LENGTH = 14;

/** Deathly Swarm's flight: the cold motes, or a pale line from the hand under reduced motion. */
const SWARM_FLIGHT: ProjectileArt = {
  paintGround(painter, frame) {
    paintShotShadow(painter, frame, 3);
  },
  paintAir(painter, frame) {
    if (frame.reducedMotion) {
      painter.lineStyle(2, DARK_DEEP, 0.6);
      painter.lineBetween(frame.from.x, frame.from.y, frame.at.x, frame.at.y);
      painter.lineStyle(1, DARK_PULSE, 0.9);
      painter.lineBetween(frame.from.x, frame.from.y, frame.at.x, frame.at.y);
      return;
    }
    const axes = axesOf(frame.heading);
    const trail = tailOf(frame, TRAIL_LENGTH);
    for (let disc = 0; disc < TRAIL; disc += 1) {
      const at = offset(frame.at, axes, (trail * (disc + 1)) / TRAIL, 0);
      painter.fillStyle(DARK_DEEP, 0.55 * (1 - disc / TRAIL));
      painter.fillCircle(at.x, at.y, 3 - disc * 0.6);
    }
    const rnd = seeded(frame.seed);
    for (let mote = 0; mote < MOTES; mote += 1) {
      const turn = frame.clock * (3 + rnd() * 2) + rnd() * Math.PI * 2;
      const at = offset(frame.at, axes, Math.cos(turn) * CLOUD, Math.sin(turn) * CLOUD * 0.8);
      painter.fillStyle(DARK_DEEP, 0.6);
      painter.fillCircle(at.x + 0.4, at.y + 0.5, 1.3);
      painter.fillStyle(DARK_PULSE, 0.95);
      painter.fillCircle(at.x, at.y, 1.1);
    }
  },
};

/**
 * When the splash leaves the struck chest and how long its beads take to
 * reach the next, s, so its small star has gone by the air cap; and that
 * star's scale.
 */
const SPLASH_AT = 0.04;
const SPLASH_SECONDS = 0.08;
const SPLASH_STAR = 0.6;
const SPLASH_BEADS = 3;

/** A strike's box out to its splash: every foe within `AREA_IN_THE_AREA`, r+6 round each. */
export function swarmBounds(x: number, y: number): Box {
  const reach = AREA_IN_THE_AREA + ACTOR_RADIUS + 6;
  return {
    left: x - reach,
    top: y - reach - 2 * ACTOR_RADIUS - 6,
    right: x + reach,
    bottom: y + reach,
  };
}

/**
 * Deathly Swarm (#5413): the star on the targeted hit and, from its chest,
 * three beads strung to every other foe it damaged, each landing as the
 * small star. A dodge has no hit and plays nothing.
 */
export const DEATHLY_SWARM: SkillSignature = {
  ...chill(
    (painter, frame) => {
      const struck = damaged(frame);
      const target = struck.find((hit) => hit.targeted) ?? struck[0];
      if (target === undefined) {
        return;
      }
      const from = chestAt(frame, target);
      paintStars(painter, frame, target, from);
      const t = frame.reducedMotion ? 1 : clamp01((frame.age - SPLASH_AT) / SPLASH_SECONDS);
      const alpha = airFade(frame);
      for (const hit of struck) {
        if (hit === target || t <= 0) {
          continue;
        }
        const to = chestAt(frame, hit);
        for (let bead = 0; bead < SPLASH_BEADS; bead += 1) {
          const s = t * (1 - bead * 0.18);
          if (s <= 0 || (t >= 1 && !frame.reducedMotion)) {
            continue;
          }
          const at = { x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * s };
          painter.fillStyle(DARK_DEEP, 0.6 * alpha);
          painter.fillCircle(at.x + 0.4, at.y + 0.5, 1.2);
          painter.fillStyle(DARK_PULSE, 0.95 * alpha);
          painter.fillCircle(at.x, at.y, 1);
        }
        const landed = starBeat(frame, SPLASH_AT + SPLASH_SECONDS);
        paintRimeStar(painter, to, SPLASH_STAR, landed.k, landed.alpha);
      }
    },
    { bounds: swarmBounds },
  ),
  projectile: SWARM_FLIGHT,
};

// --- Discord ---------------------------------------------------------------------------

/** The discord's rings round the chest, px; how far out of phase they slide, px; and its burst. */
const DISCORD_RING = 8;
const DISCORD_SLIDE = 1.6;
const DISCORD_BURST = 4;
const DISCORD_GROW = 0.2;

/** Half a ring round `at` from `from` to `to` rad, lifted `lift` px. */
function halfRing(
  painter: SignaturePainter,
  at: Point,
  from: number,
  to: number,
  lift: number,
  colour: number,
  alpha: number,
): void {
  const points: Point[] = [];
  for (let step = 0; step <= 10; step += 1) {
    const angle = from + ((to - from) * step) / 10;
    points.push({
      x: at.x + Math.cos(angle) * DISCORD_RING,
      y: at.y + Math.sin(angle) * DISCORD_RING * 0.75 - lift,
    });
  }
  painter.lineStyle(2.6, DARK_DEEP, 0.6 * alpha);
  painter.strokePoints(points, false);
  painter.lineStyle(1.5, colour, 0.95 * alpha);
  painter.strokePoints(points, false);
}

/**
 * Discord (#5413, elite): on a hit, the two half rings that do not meet,
 * violet left and the first condition's cue right (the Dark grey with none
 * read), sliding apart, the white split between them, the burst inside.
 */
export const DISCORD = chill((painter, frame) => {
  const alpha = airFade(frame);
  const k = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / DISCORD_GROW));
  const phase = frame.reducedMotion ? 1 : Math.sin(frame.age * 18);
  for (const [index, hit] of damaged(frame).entries()) {
    const chest = chestAt(frame, hit);
    burst(painter, chest, DISCORD_BURST, seeded(hitSeed(frame, index)), alpha);
    const gap = 0.35;
    halfRing(
      painter,
      chest,
      Math.PI / 2 + gap,
      (Math.PI * 3) / 2 - gap,
      DISCORD_SLIDE * phase,
      HEX_COLOUR,
      alpha,
    );
    const right = hit.firstCondition === undefined ? DARK_GREY : colourOf(hit.firstCondition);
    halfRing(
      painter,
      chest,
      -Math.PI / 2 + gap,
      Math.PI / 2 - gap,
      -DISCORD_SLIDE * phase,
      right,
      alpha,
    );
    const split = DISCORD_RING * 0.9 * k;
    painter.lineStyle(1, WHITE, 0.9 * alpha);
    painter.lineBetween(chest.x, chest.y - split, chest.x, chest.y + split * 0.75);
  }
});

// --- Vile Miasma -----------------------------------------------------------------------

const WISPS = 3;
/** How far a wisp drifts, px, and how fast, rad/s. */
const WISP_DRIFT = 1.5;
const WISP_TURN = 1.2;

/** One flat wisp: a thin ellipse of `width` and `height` round `at`, lit along its top. */
function paintWisp(
  painter: SignaturePainter,
  at: Point,
  width: number,
  height: number,
  lit: number,
  alpha: number,
): void {
  const body: Point[] = [];
  const top: Point[] = [];
  for (let step = 0; step < 12; step += 1) {
    const angle = (step / 12) * Math.PI * 2;
    const point = { x: at.x + Math.cos(angle) * width, y: at.y + Math.sin(angle) * height };
    body.push(point);
    if (Math.sin(angle) < 0) {
      top.push(point);
    }
  }
  painter.fillStyle(MIASMA, 0.7 * alpha);
  painter.fillPoints(body, true);
  painter.lineStyle(0.8, lit, 0.9 * alpha);
  painter.strokePoints(top, false);
}

/** The miasma: three flat wisps lying over the hex pool, drifting a little, still under reduced motion. */
export function paintMiasma(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const pool = { x: frame.at.x, y: frame.at.y + POOL_DROP * frame.radius };
  const lit = colourOf("disease");
  for (let wisp = 0; wisp < WISPS; wisp += 1) {
    const drift = frame.reducedMotion
      ? 0
      : Math.sin(frame.clock * WISP_TURN + wisp * 2.1) * WISP_DRIFT;
    const at = {
      x: pool.x + (wisp - 1) * frame.radius * 0.45 + drift,
      y: pool.y + (wisp === 1 ? -1.5 : 1),
    };
    paintWisp(painter, at, frame.radius * 0.42 * formed, 1.6, lit, alpha);
  }
}

/** The hex's mark over the body: the miasma lies under it, on the pool, so there is none. */
function bare(): void {
  // The miasma is drawn with the pool.
}

/** Vile Miasma (#5413): the star on every hit; worn, the renderer's hex with the miasma over the pool. */
export const VILE_MIASMA: SkillSignature = {
  ...chill((painter, frame) => {
    for (const hit of damaged(frame)) {
      paintStars(painter, frame, hit, chestAt(frame, hit));
    }
  }),
  onBody: hex(bare, { under: paintMiasma }),
};
