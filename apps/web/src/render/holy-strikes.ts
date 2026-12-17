/**
 * Smiting Prayers' strikes and shot (#5331, ADR-0070), Monk slice 1 of
 * #5273 and the first of the Holy family: judgement from above. Light
 * falls onto a point in a narrow shaft, white at its heart in warm gold,
 * and lands in a crisp flash. It is clean: no soot, no dust, nothing left
 * on the ground but a fading ring. A smite is harder than a heal: narrow
 * shafts and hard edges. Holy never draws under the caster, which is the
 * elite sigil's place (#5274), and needs neither red nor blue.
 *
 * Every shaft, ring and bar keeps a warm dark edge as its outermost step,
 * which is what carries white-gold on the palest floors (the heavenly
 * ground); on a dark floor it costs nothing (the study, #5333).
 *
 * Every look is pure: the same frame paints the same shapes. Under reduced
 * motion each holds its impact beat: the full shaft standing, the ring at
 * full size, no motes drifting, the spear at its midpoint.
 */

import { RANGE_MELEE } from "@vibewars/game-core";
import { axesOf, chestOf, headOf, none, offset, tailOf } from "./air-strikes.js";
import { ageOf, boundsAround, capped, clamp01, easeOut } from "./fire-signatures.js";
import { noise } from "./meteor-shower.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import { ellipse } from "./water-strikes.js";

/** The Holy family's colours: a white core, the shaft's light and gold, and the warm edge. */
export const HOLY_CORE = 0xfffaf0;
export const HOLY_LIGHT = 0xffe9b0;
export const HOLY_GOLD = 0xe8c060;
/** The warm dark outline every shaft, ring, spike and line keeps, so it reads on pale floors. */
export const HOLY_EDGE = 0xa87a2a;
export const HOLY_MOTE = 0xffd978;
/** The ground glowing under a column. */
export const HOLY_GLOW = 0xf0d890;
/** Stonesoul Strike's tint, in its burst's rays only, on a deeper edge: never a fill. */
const JADE = 0xb9e3c4;
const JADE_DEEP = 0x6fae86;

/** A full turn, rad. */
const TURN = 2 * Math.PI;
/** How flat a mark on the ground lies: its depth for its width. */
const FLAT = 0.5;
/** How tall a ray falls from, world px: well over a body, under its bars. */
export const RAY_HEIGHT = 75;
/** The adjacent radius, world px: game-core's `AREA_ADJACENT`, a melee reach. */
const ADJACENT = RANGE_MELEE;

/** How long a strike's shaft takes to land, and to fade upward once landed, s. */
const LAND = 0.15;
const FADE = 0.25;
/** How long a strike plays, s: its ground ring outlasts the shaft a little. */
const STRIKE_LIFE = 0.6;

/** A ray's four steps out from the core: their share of its width, colour and alpha. */
const RAY_STEPS: readonly (readonly [number, number, number])[] = [
  [1, HOLY_EDGE, 0.55],
  [0.78, HOLY_GOLD, 0.8],
  [0.5, HOLY_LIGHT, 0.9],
  [0.22, HOLY_CORE, 1],
];
/** A ray's three bands up the shaft: from and to, a share of its height, and their alpha. */
const RAY_BANDS: readonly (readonly [number, number, number])[] = [
  [0, 0.45, 1],
  [0.45, 0.75, 0.6],
  [0.75, 1, 0.28],
];

/**
 * A ray's beat at `age` s, landing at `delay`: from 0.15 (the first thin
 * line) up to 1 (the full shaft) as it lands, then on toward 2 as it
 * fades; 0 before it falls. The full shaft under reduced motion.
 */
export function rayBeat(frame: ImpactFrame, delay = 0, land = LAND, fade = FADE): number {
  if (frame.reducedMotion) {
    return 1;
  }
  const age = frame.age - delay;
  if (age < 0) {
    return 0;
  }
  return age < land ? 0.15 + (0.85 * age) / land : Math.min(2, 1 + (age - land) / fade);
}

/** How strong a beat is: rising to 1 as it lands, 0 once it has faded to 2. */
function strength(k: number): number {
  return k > 1 ? Math.max(0, 2 - k) : Math.min(1, k);
}

/**
 * A shaft of light falling from above onto `at` (a feet point): `width`
 * px across at the bottom and `height` tall, widening a quarter to the
 * top and fading up it in three bands, so it reads as falling. `k` is its
 * beat (`rayBeat`). Bright where it lands: a flash on the ground and a
 * short flare up the shaft.
 */
export function holyRay(
  painter: SignaturePainter,
  at: Point,
  width: number,
  height: number,
  k: number,
  alpha = 1,
): void {
  const dim = alpha * (k > 1 ? Math.max(0, 2 - k) : 1);
  if (k <= 0 || dim <= 0) {
    return;
  }
  const on = Math.min(k, 1);
  const across = width * (0.25 + 0.75 * on);
  for (const [share, colour, stepAlpha] of RAY_STEPS) {
    const half = (across * share) / 2;
    for (const [from, to, bandAlpha] of RAY_BANDS) {
      painter.fillStyle(colour, stepAlpha * bandAlpha * dim);
      painter.fillPoints(
        [
          { x: at.x - half * (1 + 0.25 * from), y: at.y - height * from },
          { x: at.x + half * (1 + 0.25 * from), y: at.y - height * from },
          { x: at.x + half * (1 + 0.25 * to), y: at.y - height * to },
          { x: at.x - half * (1 + 0.25 * to), y: at.y - height * to },
        ],
        true,
      );
    }
  }
  const flash = on * dim;
  painter.fillStyle(HOLY_EDGE, 0.5 * flash);
  painter.fillPoints(ellipse(at, across * 1.1, 0.41), true);
  painter.fillStyle(HOLY_CORE, 0.95 * flash);
  painter.fillPoints(ellipse(at, across * 0.8, 0.4), true);
  painter.fillPoints(ellipse({ x: at.x, y: at.y - across * 0.3 }, across * 0.45, 1.33), true);
}

/** The crisp ring where a ray lands: flat on the ground, the warm edge outside, white inside. */
export function flashRing(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  alpha: number,
): void {
  if (alpha <= 0) {
    return;
  }
  painter.lineStyle(2.2, HOLY_EDGE, 0.6 * alpha);
  painter.strokePoints(ellipse(at, radius, FLAT), true);
  painter.lineStyle(1.3, HOLY_LIGHT, 0.9 * alpha);
  painter.strokePoints(ellipse(at, radius, FLAT), true);
  painter.lineStyle(0.6, HOLY_CORE, 0.9 * alpha);
  painter.strokePoints(ellipse(at, radius * 0.92, FLAT), true);
}

/** A ring pushed out round a body at its height: round, white-gold on the warm edge. */
function shockRing(painter: SignaturePainter, at: Point, radius: number, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  painter.lineStyle(2.6, HOLY_EDGE, 0.55 * alpha);
  painter.strokeCircle(at.x, at.y, radius);
  painter.lineStyle(1.5, HOLY_LIGHT, 0.9 * alpha);
  painter.strokeCircle(at.x, at.y, radius);
  painter.lineStyle(0.6, HOLY_CORE, 0.8 * alpha);
  painter.strokeCircle(at.x, at.y, radius - 1.2);
}

/** One gold mote at `at`, `size` px, on a half-step warm edge. */
function mote(painter: SignaturePainter, at: Point, size: number, alpha: number): void {
  painter.fillStyle(HOLY_EDGE, 0.35 * alpha);
  painter.fillCircle(at.x, at.y, size * 1.6);
  painter.fillStyle(HOLY_MOTE, 0.95 * alpha);
  painter.fillCircle(at.x, at.y, size);
}

/**
 * `count` small gold motes drifting up from `at` inside a column `reach`
 * px across and fading, `k` 0..1 through their rise: just born at 0, high
 * and faint at 1.
 */
export function holyMotes(
  painter: SignaturePainter,
  at: Point,
  count: number,
  reach: number,
  seed: number,
  k: number,
  alpha = 1,
): void {
  for (let index = 0; index < count; index += 1) {
    const rise = (0.2 + 0.8 * noise(seed, 700 + index)) * k;
    const shown = alpha * (1 - rise * 0.7) * (1 - k);
    if (shown <= 0) {
      continue;
    }
    mote(
      painter,
      {
        x: at.x + (noise(seed, 720 + index) - 0.5) * reach * 2,
        y: at.y - rise * reach * 2.2 - 3 * noise(seed, 740 + index),
      },
      1.1 + 0.6 * noise(seed, 760 + index),
      shown,
    );
  }
}

/** The flash pinning a knocked body to the ground: a white burst with four short rays. */
function pinFlash(painter: SignaturePainter, feet: Point, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  const at = { x: feet.x, y: feet.y - 2 };
  painter.fillStyle(HOLY_EDGE, 0.45 * alpha);
  painter.fillCircle(at.x, at.y, 7);
  painter.fillStyle(HOLY_LIGHT, 0.9 * alpha);
  painter.fillCircle(at.x, at.y, 5);
  painter.fillStyle(HOLY_CORE, alpha);
  painter.fillCircle(at.x, at.y, 2.6);
  for (let index = 0; index < 4; index += 1) {
    const angle = (index / 4) * TURN + TURN / 8;
    const tip = { x: at.x + Math.cos(angle) * 13, y: at.y + Math.sin(angle) * 7 };
    painter.lineStyle(2.2, HOLY_EDGE, 0.5 * alpha);
    painter.lineBetween(at.x, at.y, tip.x, tip.y);
    painter.lineStyle(1, HOLY_CORE, 0.9 * alpha);
    painter.lineBetween(at.x, at.y, tip.x, tip.y);
  }
}

/** How a strike's ground ring fades: full as its shaft lands, gone by the strike's end. */
function ringFade(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : 1 - clamp01((frame.age - LAND) / (STRIKE_LIFE - LAND));
}

/** A strike's ray and ring, ground and air, at each body, and a plain life. */
interface Ray {
  readonly width: number;
  readonly height: number;
  readonly ring: number;
}

/** A strike whose ray lands on each body: `extraAir` adds what bursts over each. */
function smite(
  ray: Ray,
  extraGround: (painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit) => void,
  extraAir: (painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit, index: number) => void,
): ImpactArt {
  return {
    life: () => STRIKE_LIFE,
    paintGround(painter, frame) {
      for (const hit of frame.hits) {
        flashRing(painter, hit.at, ray.ring, ringFade(frame));
        extraGround(painter, frame, hit);
      }
    },
    paintAir(painter, frame) {
      for (const [index, hit] of frame.hits.entries()) {
        holyRay(painter, hit.at, ray.width, ray.height, rayBeat(frame));
        extraAir(painter, frame, hit, index);
      }
    },
    bounds: boundsAround,
  };
}

// --- Smite --------------------------------------------------------------

/** How late Smite's second, thinner ray lands on a bonus, s, and how far to the side, px. */
const DOUBLE_DELAY = 0.08;
const DOUBLE_SIDE = 5;

/** Smite (#5331): a ray onto the foe; on the bonus a second, thinner one right after it. */
export const SMITE: SkillSignature = capped({
  impact: smite({ width: 6, height: RAY_HEIGHT, ring: 14 }, none, (painter, frame, hit) => {
    if (hit.damage >= 2) {
      const at = { x: hit.at.x + DOUBLE_SIDE, y: hit.at.y + 1 };
      holyRay(painter, at, 3.5, RAY_HEIGHT, rayBeat(frame, DOUBLE_DELAY));
    }
  }),
});

// --- Banish -------------------------------------------------------------

/** Banish's push: its ring grows from and to, px, over its seconds; twice it on a summoned foe. */
const BANISH_FROM = 15;
const BANISH_TO = 24;
const BANISH_SECONDS = 0.25;

/** Banish (#5331): a ray and a ring driven out from the body; twice the ring on a summoned foe. */
export const BANISH: SkillSignature = capped({
  impact: smite({ width: 6, height: RAY_HEIGHT, ring: 14 }, none, (painter, frame, hit) => {
    const t = frame.reducedMotion ? 1 : clamp01((frame.age - LAND * 0.5) / BANISH_SECONDS);
    if (!frame.reducedMotion && frame.age < LAND * 0.5) {
      return;
    }
    const scale = hit.damage >= 2 ? 2 : 1;
    const radius = (BANISH_FROM + (BANISH_TO - BANISH_FROM) * easeOut(t)) * scale;
    const alpha = frame.reducedMotion ? 0.8 : 1 - t;
    shockRing(painter, chestOf(hit), radius, alpha);
    if (scale === 2) {
      shockRing(painter, chestOf(hit), radius * 0.72, alpha * 0.45);
    }
  }),
});

// --- Spear of Light -----------------------------------------------------

/** The spear's length and its tail's, px, how many motes it sheds, and how wide it is. */
const SPEAR_LENGTH = 20;
const SPEAR_TAIL = 12;
const SPEAR_MOTES = 6;
const SPEAR_WIDTH = 2.2;
/** Its splinters: how many, how far they fly, px, and for how long, s. */
const SPLINTERS = 9;
const SPLINTER_REACH = 18;
const SPLINTER_SECONDS = 0.3;
/** On the bonus, its short ray drops as the splinters fade, s. */
const SPEAR_RAY_DELAY = 0.12;

/** A slim spear of light, `width` of its half-width at each step, as a tapered quad from its tip. */
function spearShape(at: Point, axes: ReturnType<typeof axesOf>, width: number): Point[] {
  const mid = SPEAR_LENGTH * 0.3;
  return [
    at,
    offset(at, axes, mid, SPEAR_WIDTH * width),
    offset(at, axes, SPEAR_LENGTH, SPEAR_WIDTH * width * 0.38),
    offset(at, axes, SPEAR_LENGTH, -SPEAR_WIDTH * width * 0.38),
    offset(at, axes, mid, -SPEAR_WIDTH * width),
  ];
}

/** Spear of Light (#5331): a slim spear of light shedding motes; it shatters into light splinters. */
export const SPEAR_OF_LIGHT: SkillSignature = capped({
  projectile: {
    paintGround(painter, frame) {
      // A long thin shot casts a long thin shadow.
      const axes = axesOf(frame.heading);
      const from = offset(frame.at, axes, 0, 0);
      const to = offset(frame.at, axes, SPEAR_LENGTH, 0);
      painter.lineStyle(2, 0x000000, 0.25);
      painter.lineBetween(from.x - 3, from.y + 8, to.x - 3, to.y + 8);
    },
    paintAir(painter, frame) {
      const axes = axesOf(frame.heading);
      for (const [width, colour, alpha] of [
        [1.3, HOLY_EDGE, 0.6],
        [0.9, HOLY_LIGHT, 0.95],
        [0.4, HOLY_CORE, 1],
      ] as const) {
        painter.fillStyle(colour, alpha);
        painter.fillPoints(spearShape(frame.at, axes, width), true);
      }
      // A short bright tail, as long as it has flown, and the motes it sheds.
      const tail = offset(frame.at, axes, SPEAR_LENGTH, 0);
      const reach = frame.reducedMotion ? SPEAR_TAIL : tailOf(frame, SPEAR_LENGTH + SPEAR_TAIL);
      const end = offset(frame.at, axes, Math.max(SPEAR_LENGTH, reach), 0);
      painter.lineStyle(1.4, HOLY_GOLD, 0.5);
      painter.lineBetween(tail.x, tail.y, end.x, end.y);
      const drift = frame.reducedMotion ? 0 : frame.clock * 3;
      for (let index = 0; index < SPEAR_MOTES; index += 1) {
        const share = (noise(frame.seed, 800 + index) + drift) % 1;
        const at = offset(
          tail,
          axes,
          share * SPEAR_LENGTH * 0.8,
          (noise(frame.seed, 820 + index) - 0.5) * 7,
        );
        painter.fillStyle(HOLY_MOTE, 0.9 * (1 - share * 0.6));
        painter.fillCircle(at.x, at.y, 1.2);
      }
    },
  },
  impact: {
    life: () => STRIKE_LIFE,
    paintGround(painter, frame) {
      for (const hit of frame.hits) {
        if (hit.damage >= 2) {
          flashRing(painter, hit.at, 10, ringFade(frame));
        }
      }
    },
    paintAir(painter, frame) {
      const age = ageOf(frame);
      const t = frame.reducedMotion ? 0.5 : clamp01(age / SPLINTER_SECONDS);
      for (const [index, hit] of frame.hits.entries()) {
        const chest = chestOf(hit);
        const seed = frame.seed * 31 + index;
        const alpha = 1 - t;
        if (alpha > 0) {
          painter.fillStyle(HOLY_LIGHT, 0.8 * alpha);
          painter.fillCircle(chest.x, chest.y, 6 * (1 - t * 0.5));
          painter.fillStyle(HOLY_CORE, alpha);
          painter.fillCircle(chest.x, chest.y, 3 * (1 - t * 0.5));
          const out = easeOut(t);
          for (let splinter = 0; splinter < SPLINTERS; splinter += 1) {
            const angle = (splinter / SPLINTERS) * TURN + (noise(seed, 840 + splinter) - 0.5) * 0.5;
            const along = { x: Math.cos(angle), y: Math.sin(angle) };
            const across = { x: -along.y, y: along.x };
            const near = SPLINTER_REACH * (0.25 + 0.3 * noise(seed, 860 + splinter) + 0.4 * out);
            const far = near + SPLINTER_REACH * (0.35 + 0.15 * noise(seed, 880 + splinter));
            const base = { x: chest.x + along.x * near, y: chest.y + along.y * near };
            const tip = { x: chest.x + along.x * far, y: chest.y + along.y * far };
            const wide = 1.1 + 0.8 * noise(seed, 900 + splinter);
            for (const [width, colour, shown] of [
              [1.5, HOLY_EDGE, 0.55],
              [1, HOLY_CORE, 0.95],
            ] as const) {
              painter.fillStyle(colour, shown * alpha);
              painter.fillTriangle(
                tip.x,
                tip.y,
                base.x + across.x * wide * width,
                base.y + across.y * wide * width,
                base.x - across.x * wide * width,
                base.y - across.y * wide * width,
              );
            }
          }
        }
        if (hit.damage >= 2) {
          const k = rayBeat(frame, SPEAR_RAY_DELAY);
          holyRay(painter, hit.at, 4, RAY_HEIGHT * 0.8, k);
        }
      }
    },
    bounds: boundsAround,
  },
});

// --- Word of Censure ----------------------------------------------------

/** The censure's bar: its length, how far over the head it is stamped, px, and when, s. */
const RUNE_LENGTH = 16;
const RUNE_OVER = 7;
const RUNE_FROM = 0.12;

/**
 * Word of Censure's rune line: a short straight bar with end ticks,
 * stamped between the head and the name, so it covers neither.
 */
function runeLine(painter: SignaturePainter, hit: ImpactHit, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  const head = headOf(hit);
  const y = head.y - RUNE_OVER;
  const half = RUNE_LENGTH / 2;
  for (const [width, colour, shown] of [
    [3.4, HOLY_EDGE, 0.55],
    [2, HOLY_LIGHT, 0.95],
    [0.8, HOLY_CORE, 0.9],
  ] as const) {
    painter.lineStyle(width, colour, shown * alpha);
    painter.lineBetween(head.x - half, y, head.x + half, y);
  }
  for (const x of [head.x - half, head.x + half]) {
    painter.lineStyle(2.6, HOLY_EDGE, 0.55 * alpha);
    painter.lineBetween(x, y - 3, x, y + 3);
    painter.lineStyle(1.2, HOLY_CORE, 0.9 * alpha);
    painter.lineBetween(x, y - 3, x, y + 3);
  }
}

/** Word of Censure (#5331): a heavy ray, then a rune line stamped over the head: censured. */
export const WORD_OF_CENSURE: SkillSignature = capped({
  impact: smite({ width: 10, height: RAY_HEIGHT, ring: 16 }, none, (painter, frame, hit) => {
    // Stamped as the shaft dims, then alone until the cap.
    const alpha = frame.reducedMotion
      ? 1
      : frame.age < RUNE_FROM
        ? 0
        : Math.min(1, (frame.age - RUNE_FROM) / 0.05) * (1 - clamp01((frame.age - 0.45) / 0.15));
    runeLine(painter, hit, alpha);
  }),
});

// --- Bane Signet --------------------------------------------------------

/** Bane Signet (#5331): a broad short shaft like a hammer blow, a shock ring; bigger on a knockdown. */
export const BANE_SIGNET: SkillSignature = capped({
  impact: smite(
    { width: 14, height: 45, ring: 12 },
    (painter, frame, hit) => {
      if (hit.knocked) {
        flashRing(painter, hit.at, 24, ringFade(frame) * 0.8);
      }
    },
    (painter, frame, hit) => {
      const t = frame.reducedMotion ? 1 : clamp01((frame.age - LAND * 0.5) / FADE);
      const alpha = frame.reducedMotion ? 0.7 : frame.age < LAND * 0.5 ? 0 : 1 - t;
      const radius = (hit.knocked ? 30 : 20) * (0.6 + 0.4 * easeOut(t));
      shockRing(painter, chestOf(hit), radius, alpha);
      if (hit.knocked) {
        pinFlash(painter, hit.at, frame.reducedMotion ? 1 : 1 - clamp01((frame.age - LAND) / 0.3));
      }
    },
  ),
});

// --- Castigation Signet -------------------------------------------------

/** The energy's motes: how many, how long they fly to the hand, how long it lights, s, and how high they arc, px. */
const THREAD_MOTES = 10;
const THREAD_SECONDS = 0.3;
const HAND_LIGHT = 0.1;
const THREAD_ARC = 14;

/** Castigation Signet (#5331): a ray; on energy, a thread of gold motes flies from the foe to the caster. */
export const CASTIGATION_SIGNET: SkillSignature = capped({
  impact: smite({ width: 6, height: RAY_HEIGHT, ring: 14 }, none, (painter, frame, hit, index) => {
    const hand = frame.caster;
    if (!frame.energy || hand === undefined || index !== 0) {
      return;
    }
    const chest = chestOf(hit);
    const k = frame.reducedMotion ? 1 : clamp01((frame.age - LAND) / THREAD_SECONDS);
    for (let step = 0; step < THREAD_MOTES; step += 1) {
      const start = (step + 0.6 * noise(frame.seed, 940 + step)) / THREAD_MOTES;
      // Under reduced motion the motes stand on the arc; in motion they fly along it.
      const t = frame.reducedMotion ? start : Math.min(1, start * k * 1.2);
      if (!frame.reducedMotion && (k <= 0 || t >= 1)) {
        continue;
      }
      mote(
        painter,
        {
          x: chest.x + (hand.x - chest.x) * t,
          y: chest.y + (hand.y - chest.y) * t - Math.sin(t * Math.PI) * THREAD_ARC,
        },
        1 + (1 - t) * 0.6,
        1,
      );
    }
    const lit = frame.age - LAND - THREAD_SECONDS;
    if (!frame.reducedMotion && lit >= 0 && lit < HAND_LIGHT) {
      painter.fillStyle(HOLY_LIGHT, 0.8 * (1 - lit / HAND_LIGHT));
      painter.fillCircle(hand.x, hand.y, 4);
      painter.fillStyle(HOLY_CORE, 1 - lit / HAND_LIGHT);
      painter.fillCircle(hand.x, hand.y, 2);
    }
  }),
});

// --- Signet of Judgment -------------------------------------------------

/** How long Signet of Judgment's pillar takes to land and to fade, s. */
const PILLAR_LAND = 0.12;
const PILLAR_FADE = 0.3;

/**
 * Signet of Judgment (#5331): a wide pillar slams down on the foe with a
 * ring out to the adjacent reach; each other foe a small ray, each one
 * knocked down pinned by a flash. The biggest strike of the slice, and
 * still no shake: smiting is crisp, not heavy.
 */
export const SIGNET_OF_JUDGMENT: SkillSignature = capped({
  impact: {
    life: () => STRIKE_LIFE,
    paintGround(painter, frame) {
      const first = frame.hits[0];
      if (first === undefined) {
        return;
      }
      const fade = ringFade(frame);
      painter.fillStyle(HOLY_GLOW, 0.35 * fade);
      painter.fillPoints(ellipse(first.at, 22, FLAT), true);
      flashRing(painter, first.at, ADJACENT, fade);
    },
    paintAir(painter, frame) {
      const k = rayBeat(frame, 0, PILLAR_LAND, PILLAR_FADE);
      for (const [index, hit] of frame.hits.entries()) {
        if (index === 0) {
          holyRay(painter, hit.at, 18, RAY_HEIGHT, k);
        } else {
          holyRay(painter, hit.at, 3.5, 50, k);
        }
        if (hit.knocked) {
          pinFlash(painter, hit.at, strength(k));
        }
      }
    },
    bounds: boundsAround,
  },
});

// --- Holy Strike and Stonesoul Strike -----------------------------------

/** The palm's burst: how many rays, how far they reach sideways, px, and how long it flashes, s. */
const PALM_RAYS = 6;
const PALM_REACH = 18;
const PALM_SECONDS = 0.3;

/** A touch strike: a palm flash at the chest with rays bursting sideways, `tint` on their body. */
function palmStrike(tint: { body: number; edge: number }): ImpactArt {
  return {
    life: () => STRIKE_LIFE,
    paintGround: none,
    paintAir(painter, frame) {
      const t = frame.reducedMotion ? 0.5 : clamp01(frame.age / PALM_SECONDS);
      const grow = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / (PALM_SECONDS * 0.5)));
      const alpha = frame.reducedMotion ? 1 : 1 - clamp01((t - 0.5) * 2);
      for (const [index, hit] of frame.hits.entries()) {
        const chest = chestOf(hit);
        const seed = frame.seed * 31 + index;
        if (alpha > 0) {
          painter.fillStyle(HOLY_EDGE, 0.5 * alpha);
          painter.fillCircle(chest.x, chest.y, 7 * grow);
          painter.fillStyle(HOLY_LIGHT, 0.9 * alpha);
          painter.fillCircle(chest.x, chest.y, 5.2 * grow);
          painter.fillStyle(HOLY_CORE, alpha);
          painter.fillCircle(chest.x, chest.y, 2.6 * grow);
          for (let ray = 0; ray < PALM_RAYS; ray += 1) {
            // Sideways: the rays fan left and right, flat, never up and down.
            const side = ray % 2 === 0 ? 0 : Math.PI;
            const angle =
              side + (Math.floor(ray / 2) - 1) * 0.45 + (noise(seed, 960 + ray) - 0.5) * 0.3;
            const reach = PALM_REACH * (0.7 + 0.3 * noise(seed, 980 + ray)) * grow;
            const base = { x: chest.x + Math.cos(angle) * 5, y: chest.y + Math.sin(angle) * 5 };
            const tip = {
              x: chest.x + Math.cos(angle) * reach,
              y: chest.y + Math.sin(angle) * reach,
            };
            painter.lineStyle(2.4, tint.edge, 0.55 * alpha);
            painter.lineBetween(base.x, base.y, tip.x, tip.y);
            painter.lineStyle(1.3, tint.body, 0.95 * alpha);
            painter.lineBetween(base.x, base.y, tip.x, tip.y);
            const core = PALM_REACH * 0.5 * grow;
            painter.lineStyle(0.6, HOLY_CORE, 0.9 * alpha);
            painter.lineBetween(
              base.x,
              base.y,
              chest.x + Math.cos(angle) * core,
              chest.y + Math.sin(angle) * core,
            );
          }
        }
        if (hit.damage >= 2) {
          holyRay(painter, hit.at, 5, RAY_HEIGHT * 0.9, rayBeat(frame));
        }
      }
    },
    bounds: boundsAround,
  };
}

/** Holy Strike (#5331): a gold-white palm flash; on a foe knocked down, a ray from above joins it. */
export const HOLY_STRIKE: SkillSignature = capped({
  impact: palmStrike({ body: HOLY_LIGHT, edge: HOLY_EDGE }),
});

/** Stonesoul Strike (#5331): Holy Strike's look, its burst's rays tinted pale jade. */
export const STONESOUL_STRIKE: SkillSignature = capped({
  impact: palmStrike({ body: JADE, edge: JADE_DEEP }),
});
