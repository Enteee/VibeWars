/**
 * Fire Magic's strikes and shots (#5279, ADR-0070), slice 1 of #5273: a
 * look per skill, chosen from its name and description, in the fire
 * family's language: ember orange, a white-hot core, soot, licks,
 * bursts, rising embers and scorch. Red and blue never large.
 *
 * Every look is pure: it paints through a `SignaturePainter` from the
 * frame it is given, so the same frame paints the same shapes. Under
 * reduced motion each one holds a still frame: no trail, no flicker.
 */

import { blob, METEOR_SHOWER, noise, paintEmberRim } from "./meteor-shower.js";
import type {
  CastArt,
  CastFrame,
  GroundPulseFrame,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  ProjectileArt,
  ProjectileFrame,
  SignaturePainter,
  SkillSignature,
} from "./skill-signatures.js";
import type { Box } from "./graphics-cull.js";

/** The fire family's colours (`visual-style.md` §1): the danger pair, a white heart, soot. */
export const FIRE = 0xff8a3d;
export const GOLD = 0xffd23d;
export const PALE = 0xffe890;
export const WHITE = 0xffffff;
export const EMBER = 0xd2541c;
export const SOOT = 0x140e0a;
export const SMOKE = 0x4a4038;
export const CRUST = 0x2a1810;
export const SHADOW = 0x000000;
/** Mind Burn's bonus heart: a violet tinge, small. */
const VIOLET = 0xb070ff;
/** Energy coming back: blue-white motes, never a large blue. */
const MOTE = 0xcfe6ff;

/** The age a look holds under reduced motion, s: its brightest moment. */
export const STILL_AGE = 0.05;
/**
 * Under reduced motion, how long a strike shows its held air art, s: a
 * still flash, after which only its ground art stays.
 */
export const STILL_FLASH = 0.15;
/** The longest any air art lies over a body, s (ADR-0070, the study's cap). */
export const AIR_CAP = 0.6;
/** The least radius a strike's burst is drawn at, world px: a body and a half. */
export const BODY_BURST = 22;
/** The margin past a strike's radius any look may paint, world px. */
const REACH = 70;

export const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));
/** Quick out, slow in: a burst's growth. */
export const easeOut = (t: number): number => 1 - (1 - t) ** 2;

/**
 * `signature` with its strike's air art held to the over-body cap: none
 * past `AIR_CAP`, nor past the still flash under reduced motion, where
 * its held age would otherwise keep it over the body for its whole life.
 */
export function capped(signature: SkillSignature): SkillSignature {
  const impact = signature.impact;
  if (impact === undefined) {
    return signature;
  }
  return {
    ...signature,
    impact: {
      ...impact,
      paintAir(painter, frame) {
        if (frame.age < (frame.reducedMotion ? STILL_FLASH : AIR_CAP)) {
          impact.paintAir(painter, frame);
        }
      },
    },
  };
}

/** The age a strike is drawn at: held still under reduced motion. */
export function ageOf(frame: ImpactFrame): number {
  return frame.reducedMotion ? STILL_AGE : frame.age;
}

/** A strike's box: its radius out, and `REACH` past it. */
export function boundsAround(x: number, y: number, radius: number): Box {
  const reach = Math.max(radius, BODY_BURST) * 1.6 + REACH;
  return { left: x - reach, top: y - reach * 2, right: x + reach, bottom: y + reach };
}

/** Nothing on this layer. */
function none(): void {
  // A look that only paints the other layer.
}

/** A burst the size of a whole area lies on the ground at this strength: the bodies in it stay seen. */
export const AREA_BURST = 0.55;
/** The hot heart a strike bursts into over the bodies, at most this radius, world px. */
export const HEART = 16;

/**
 * A fire burst `t` 0..1 through: four discs from ember to a white heart,
 * swelling to `radius` fast and fading as they go.
 */
export function paintBurst(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  t: number,
  colours: readonly number[] = [FIRE, GOLD, PALE, WHITE],
  strength = 1,
): void {
  const grown = radius * (0.45 + 0.55 * easeOut(clamp01(t * 2.2)));
  const fade = (1 - clamp01(t)) * strength;
  const shares = [1, 0.75, 0.5, 0.25];
  const strengths = [0.45, 0.65, 0.85, 0.95];
  for (const [index, colour] of colours.entries()) {
    painter.fillStyle(colour, (strengths[index] ?? 1) * fade);
    painter.fillCircle(at.x, at.y, grown * (shares[index] ?? 1));
  }
}

/** A shock ring `t` 0..1 through, running out from `from` to `to` px and thinning. */
export function paintRing(
  painter: SignaturePainter,
  at: Point,
  from: number,
  to: number,
  t: number,
  colour = PALE,
): void {
  const out = easeOut(clamp01(t));
  painter.lineStyle(1 + 2.5 * (1 - out), colour, 0.8 * (1 - out));
  painter.strokeCircle(at.x, at.y, from + (to - from) * out);
}

/**
 * `count` embers thrown up from within `spread` of `at`, `t` 0..1 through
 * their life: each rises and drifts, cooling from gold to ember as it goes.
 */
export function paintEmbers(
  painter: SignaturePainter,
  at: Point,
  spread: number,
  count: number,
  t: number,
  seed: number,
  rise = 34,
): void {
  for (let index = 0; index < count; index += 1) {
    const angle = 2 * Math.PI * noise(seed, 500 + index);
    const out = spread * (0.3 + 0.7 * noise(seed, 520 + index)) * (0.4 + 0.6 * easeOut(t));
    const up = rise * (0.5 + 0.5 * noise(seed, 540 + index)) * t;
    const x = at.x + Math.cos(angle) * out;
    const y = at.y + Math.sin(angle) * out * 0.6 - up;
    painter.fillStyle(t < 0.5 ? GOLD : EMBER, 1 - t);
    painter.fillCircle(x, y, 1 + noise(seed, 560 + index));
  }
}

/** A flame tongue standing on `base`, `height` tall and `width` wide at its root, at `alpha`. */
export function paintTongue(
  painter: SignaturePainter,
  base: Point,
  height: number,
  width: number,
  alpha: number,
  lean = 0,
): void {
  const tip = { x: base.x + lean, y: base.y - height };
  painter.fillStyle(FIRE, 0.8 * alpha);
  painter.fillTriangle(base.x - width, base.y, base.x + width, base.y, tip.x, tip.y);
  painter.fillStyle(GOLD, 0.9 * alpha);
  painter.fillTriangle(
    base.x - width * 0.5,
    base.y,
    base.x + width * 0.5,
    base.y,
    base.x + lean * 0.6,
    base.y - height * 0.6,
  );
  painter.fillStyle(FIRE, 0.8 * alpha);
  painter.fillCircle(base.x, base.y, width);
}

/** A soft scorch on the ground, `radius` across, at `alpha`: two soot blobs, the outer rimmed in ember. */
export function paintScorch(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  alpha: number,
  seed: number,
): void {
  for (const [index, share] of [1, 0.6].entries()) {
    const outline = blob(at, radius * share, 10, noise(seed, 600 + index), seed + index);
    painter.fillStyle(SOOT, 0.3 * alpha);
    painter.fillPoints(outline, true);
    if (index === 0) {
      paintEmberRim(painter, outline, alpha, seed);
    }
  }
}

/** A shot's shadow on the ground under it. */
function paintShotShadow(painter: SignaturePainter, frame: ProjectileFrame, radius: number): void {
  painter.fillStyle(SHADOW, 0.28);
  painter.fillCircle(frame.at.x + 3, frame.at.y + 5, radius);
}

/** The unit vector back along a shot's flight, and the one across it. */
function axesOf(heading: number): { back: Point; side: Point } {
  return {
    back: { x: -Math.cos(heading), y: -Math.sin(heading) },
    side: { x: -Math.sin(heading), y: Math.cos(heading) },
  };
}

/** `at` moved `along` px back down the flight and `across` px to its side. */
function offset(
  at: Point,
  axes: { back: Point; side: Point },
  along: number,
  across: number,
): Point {
  return {
    x: at.x + axes.back.x * along + axes.side.x * across,
    y: at.y + axes.back.y * along + axes.side.y * across,
  };
}

/** How far a cast is, 0..1, and how bright it shows: dim when stopped short, a flash on release. */
function castPower(frame: CastFrame): { grow: number; flash: number; fade: number } {
  const { beat, clock } = frame;
  if (beat.phase === "casting") {
    return { grow: frame.reducedMotion ? 1 : beat.progress, flash: 0, fade: 1 };
  }
  const since = clock - beat.since;
  if (beat.phase === "released") {
    const t = frame.reducedMotion ? 0 : clamp01(since / 0.15);
    return { grow: 1, flash: 1 - t, fade: 1 - t };
  }
  return { grow: beat.progress, flash: 0, fade: 1 - clamp01(since / 0.2) };
}

/** The flicker phase of a look at `clock`: still under reduced motion. */
export function flicker(clock: number, reducedMotion: boolean, rate = 9): number {
  return reducedMotion ? 0 : clock * rate;
}

// --- Fireball -----------------------------------------------------------

const FIREBALL_RADIUS = 5.5;

/** A roiling ball of fire `radius` across at `at`: lumps round its rim churning at `phase`. */
function paintFireball(painter: SignaturePainter, at: Point, radius: number, phase: number): void {
  painter.fillStyle(EMBER, 0.35);
  painter.fillCircle(at.x, at.y, radius * 1.7);
  for (let lump = 0; lump < 6; lump += 1) {
    const angle = (2 * Math.PI * lump) / 6 + phase * 0.7;
    const reach = radius * (0.65 + 0.2 * Math.sin(phase * 1.9 + lump * 2.1));
    painter.fillStyle(FIRE, 0.9);
    painter.fillCircle(
      at.x + Math.cos(angle) * reach,
      at.y + Math.sin(angle) * reach,
      radius * 0.55,
    );
  }
  painter.fillStyle(GOLD, 1);
  painter.fillCircle(at.x, at.y, radius * 0.8);
  painter.fillStyle(PALE, 1);
  painter.fillCircle(at.x - radius * 0.2, at.y - radius * 0.25, radius * 0.5);
  painter.fillStyle(WHITE, 1);
  painter.fillCircle(at.x - radius * 0.2, at.y - radius * 0.25, radius * 0.22);
}

const FIREBALL_CAST: CastArt = {
  paintGround: none,
  paintAir(painter, frame) {
    const { grow, flash, fade } = castPower(frame);
    const phase = flicker(frame.clock, frame.reducedMotion);
    paintFireball(painter, frame.hand, (1.5 + 4 * grow) * (0.5 + 0.5 * fade), phase);
    if (flash > 0) {
      paintBurst(painter, frame.hand, 14, 1 - flash);
    }
  },
};

const FIREBALL_SHOT: ProjectileArt = {
  paintGround(painter, frame) {
    paintShotShadow(painter, frame, FIREBALL_RADIUS);
  },
  paintAir(painter, frame) {
    const axes = axesOf(frame.heading);
    const flown = Math.hypot(frame.at.x - frame.from.x, frame.at.y - frame.from.y);
    if (!frame.reducedMotion) {
      // The smoke trail: puffs swelling and thinning behind it, embers in them.
      for (let puff = 1; puff <= 8; puff += 1) {
        const along = puff * 5;
        if (along > flown) {
          break;
        }
        const drift = Math.sin(frame.clock * 7 + puff) * 1.5;
        const at = offset(frame.at, axes, along, drift);
        painter.fillStyle(SMOKE, 0.45 * (1 - puff / 9));
        painter.fillCircle(at.x, at.y - puff * 0.6, 2 + puff * 0.55);
        if (puff % 2 === 1) {
          painter.fillStyle(GOLD, 1 - puff / 9);
          painter.fillCircle(at.x + drift, at.y, 0.9);
        }
      }
    }
    paintFireball(
      painter,
      frame.at,
      FIREBALL_RADIUS,
      flicker(frame.clock, frame.reducedMotion, 14),
    );
  },
};

const FIREBALL_IMPACT: ImpactArt = {
  life: () => 0.8,
  paintGround(painter, frame) {
    const age = ageOf(frame);
    const radius = Math.max(frame.radius, BODY_BURST);
    paintScorch(painter, frame.at, radius * 0.8, 1 - age / 0.8, frame.seed);
    paintBurst(painter, frame.at, radius, age / 0.35, undefined, AREA_BURST);
  },
  paintAir(painter, frame) {
    const age = ageOf(frame);
    const radius = Math.max(frame.radius, BODY_BURST);
    paintBurst(painter, frame.at, Math.min(HEART, radius * 0.4), age / 0.3);
    if (!frame.reducedMotion) {
      paintRing(painter, frame.at, radius * 0.6, radius * 1.4, age / 0.4);
    }
    paintEmbers(painter, frame.at, radius, 14, age / 0.45, frame.seed);
  },
  bounds: boundsAround,
};

export const FIREBALL: SkillSignature = capped({
  cast: FIREBALL_CAST,
  projectile: FIREBALL_SHOT,
  impact: FIREBALL_IMPACT,
});

// --- Flare --------------------------------------------------------------

const FLARE_STREAK = 26;

export const FLARE: SkillSignature = capped({
  cast: {
    paintGround: none,
    paintAir(painter, frame) {
      // A quick flick, no build-up: a spark in the fingers, a pop as it goes.
      const { flash, fade } = castPower(frame);
      painter.fillStyle(GOLD, 0.9 * fade);
      painter.fillCircle(frame.hand.x, frame.hand.y, 2);
      painter.fillStyle(WHITE, fade);
      painter.fillCircle(frame.hand.x, frame.hand.y, 1);
      if (flash > 0) {
        paintRing(painter, frame.hand, 2, 9, 1 - flash, WHITE);
      }
    },
  },
  projectile: {
    paintGround(painter, frame) {
      paintShotShadow(painter, frame, 2);
    },
    paintAir(painter, frame) {
      const axes = axesOf(frame.heading);
      const flown = Math.hypot(frame.at.x - frame.from.x, frame.at.y - frame.from.y);
      const length = frame.reducedMotion ? 6 : Math.min(FLARE_STREAK, flown);
      const tail = offset(frame.at, axes, length, 0);
      const left = offset(frame.at, axes, 0, 1.8);
      const right = offset(frame.at, axes, 0, -1.8);
      painter.fillStyle(FIRE, 0.6);
      painter.fillTriangle(left.x, left.y, right.x, right.y, tail.x, tail.y);
      painter.lineStyle(1.2, PALE, 1);
      painter.lineBetween(
        frame.at.x,
        frame.at.y,
        (frame.at.x + tail.x) / 2,
        (frame.at.y + tail.y) / 2,
      );
      painter.fillStyle(WHITE, 1);
      painter.fillCircle(frame.at.x, frame.at.y, 1.8);
    },
  },
  impact: {
    life: () => 0.3,
    paintGround: none,
    paintAir(painter, frame) {
      const age = ageOf(frame);
      const t = age / 0.3;
      // A small, sharp pop: a four-point spark round a white heart.
      for (const hit of frame.hits) {
        const at = { x: hit.at.x, y: hit.at.y - hit.tall * 0.5 };
        const reach = 10 * (0.5 + 0.5 * easeOut(clamp01(t * 3)));
        painter.fillStyle(GOLD, 1 - t);
        for (let ray = 0; ray < 4; ray += 1) {
          const angle = Math.PI / 4 + (ray * Math.PI) / 2;
          const across = { x: -Math.sin(angle) * 1.6, y: Math.cos(angle) * 1.6 };
          painter.fillTriangle(
            at.x + across.x,
            at.y + across.y,
            at.x - across.x,
            at.y - across.y,
            at.x + Math.cos(angle) * reach,
            at.y + Math.sin(angle) * reach,
          );
        }
        painter.fillStyle(WHITE, 1 - t);
        painter.fillCircle(at.x, at.y, 3);
      }
      // Overcast: it strikes adjacent, and the pop widens into a ring.
      if (frame.hits.length > 1) {
        paintRing(painter, frame.at, 6, Math.max(frame.radius, 34), t, GOLD);
      }
    },
    bounds: boundsAround,
  },
});

// --- Lava Arrows --------------------------------------------------------

/** How high a lava arrow's arc rises over its flight, a share of the distance. */
const LAVA_ARC = 0.18;
const LAVA_COOL_SECONDS = 0.8;

/** Where a lava arrow is in the air, `t` 0..1 along its arc from `from` to `to`. */
function lavaAt(from: Point, to: Point, t: number): Point {
  const lift = Math.hypot(to.x - from.x, to.y - from.y) * LAVA_ARC * 4 * t * (1 - t);
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t - lift };
}

/** A colour `t` 0..1 of the way from `from` to `to`. */
function mix(from: number, to: number, t: number): number {
  const channel = (shift: number): number => {
    const a = (from >> shift) & 0xff;
    const b = (to >> shift) & 0xff;
    return Math.round(a + (b - a) * clamp01(t)) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}

export const LAVA_ARROWS: SkillSignature = capped({
  projectile: {
    paintGround(painter, frame) {
      paintShotShadow(painter, frame, 3);
    },
    paintAir(painter, frame) {
      const head = lavaAt(frame.from, frame.to, frame.t);
      const ahead = lavaAt(frame.from, frame.to, Math.min(1, frame.t + 0.02));
      const heading =
        ahead.x === head.x && ahead.y === head.y
          ? frame.heading
          : Math.atan2(ahead.y - head.y, ahead.x - head.x);
      const axes = axesOf(heading);
      if (!frame.reducedMotion) {
        // Glowing drops shed along the arc, falling away and cooling.
        for (let drop = 1; drop <= 5; drop += 1) {
          const back = frame.t - drop * 0.035;
          if (back <= 0) {
            break;
          }
          const at = lavaAt(frame.from, frame.to, back);
          painter.fillStyle(mix(GOLD, EMBER, drop / 5), 1 - drop / 6);
          painter.fillCircle(at.x, at.y + drop * drop * 0.5, 1.3);
        }
      }
      // A molten arrowhead: a dark crust, glowing at its edge and heart.
      const tip = offset(head, axes, -8, 0);
      const left = offset(head, axes, 4, 4.5);
      const right = offset(head, axes, 4, -4.5);
      painter.fillStyle(FIRE, 0.45);
      painter.fillCircle(head.x, head.y, 6.5);
      painter.fillStyle(CRUST, 1);
      painter.fillTriangle(tip.x, tip.y, left.x, left.y, right.x, right.y);
      painter.lineStyle(1, FIRE, 1);
      painter.strokePoints([tip, left, right], true);
      painter.fillStyle(GOLD, 1);
      painter.fillCircle(head.x, head.y, 1.4);
    },
  },
  impact: {
    life: () => LAVA_COOL_SECONDS,
    paintGround(painter, frame) {
      const t = ageOf(frame) / LAVA_COOL_SECONDS;
      // A splat of lava where each arrow struck, cooling orange to black.
      for (const [index, hit] of frame.hits.entries()) {
        const seed = frame.seed + 31 * index;
        const colour = mix(FIRE, CRUST, t);
        const fade = 1 - clamp01((t - 0.7) / 0.3);
        painter.fillStyle(colour, fade);
        painter.fillPoints(
          blob({ x: hit.at.x, y: hit.at.y + 2 }, 7, 9, noise(seed, 1), seed),
          true,
        );
        for (let drop = 0; drop < 5; drop += 1) {
          const angle = 2 * Math.PI * noise(seed, 10 + drop);
          const out = 9 + 5 * noise(seed, 20 + drop);
          painter.fillCircle(
            hit.at.x + Math.cos(angle) * out,
            hit.at.y + 2 + Math.sin(angle) * out * 0.6,
            1.2 + noise(seed, 30 + drop),
          );
        }
        painter.fillStyle(GOLD, (1 - t) * fade);
        painter.fillCircle(hit.at.x, hit.at.y + 2, 3 * (1 - t));
      }
    },
    paintAir(painter, frame) {
      const t = ageOf(frame) / 0.25;
      for (const hit of frame.hits) {
        if (t < 1) {
          paintBurst(painter, { x: hit.at.x, y: hit.at.y - 2 }, 10, t);
        }
      }
    },
    bounds: boundsAround,
  },
});

// --- Meteor -------------------------------------------------------------

/** How long a Meteor's scorch lies, s, the last second of it fading. */
const METEOR_SCORCH_SECONDS = 3;
/** A Meteor's strike radius when it names no area: it hits adjacent foes. */
const ADJACENT = 30;

/** Under reduced motion, the age a Meteor's scorch holds once its still flash is over, s. */
const COOLED = 1.5;

/** A Meteor strike as one pulse of the #5272 fall: it lands as the strike's frame. */
function meteorFrame(frame: ImpactFrame): GroundPulseFrame {
  return {
    x: frame.at.x,
    y: frame.at.y,
    radius: Math.max(frame.radius, ADJACENT),
    // Under reduced motion: the still flash, then the scorch, cooled.
    clock: frame.reducedMotion ? (frame.age < STILL_FLASH ? 0 : COOLED) : frame.age,
    startedAt: 0,
    endsAt: METEOR_SCORCH_SECONDS,
    pulses: [0],
    reducedMotion: frame.reducedMotion,
    seed: frame.seed,
  };
}

export const METEOR: SkillSignature = capped({
  impact: {
    life: () => METEOR_SCORCH_SECONDS,
    paintGround(painter, frame) {
      const pulse = meteorFrame(frame);
      const fade = clamp01(METEOR_SCORCH_SECONDS - frame.age);
      if (fade < 1) {
        METEOR_SHOWER.paintAftermath(painter, pulse, fade);
      } else {
        METEOR_SHOWER.paintGround(painter, pulse);
      }
      METEOR_SHOWER.paintBurst(painter, pulse);
    },
    paintAir(painter, frame) {
      METEOR_SHOWER.paintAir(painter, meteorFrame(frame));
    },
    shake: METEOR_SHOWER.shake,
    bounds: boundsAround,
  },
});

// --- Immolate -----------------------------------------------------------

/** How long Immolate's pillar stands, s, and its peak height, world px: under the body. */
const PILLAR_SECONDS = 0.3;
const PILLAR_HEIGHT = 55;
/** How long its embers take to rise and die, s: air art. */
const IMMOLATE_EMBER_SECONDS = 0.5;

export const IMMOLATE: SkillSignature = capped({
  impact: {
    life: (frame) => Math.max(IMMOLATE_EMBER_SECONDS, frame.burnSeconds),
    paintGround(painter, frame) {
      // Flame licks round the feet for as long as it burns, under the body.
      const fade = clamp01(Math.max(IMMOLATE_EMBER_SECONDS, frame.burnSeconds) - frame.age);
      const phase = flicker(frame.age, frame.reducedMotion, 11);
      for (const hit of frame.hits) {
        for (let lick = 0; lick < 5; lick += 1) {
          const angle = (2 * Math.PI * lick) / 5 + 0.4;
          const base = {
            x: hit.at.x + Math.cos(angle) * 15,
            y: hit.at.y + Math.sin(angle) * 6,
          };
          const height = 7 + 3 * Math.sin(phase + lick * 1.7);
          paintTongue(painter, base, height, 2.2, fade, Math.sin(phase * 0.7 + lick));
        }
      }
      // A pillar of flame bursting up behind the body, held as a still flash under reduced motion.
      const t = ageOf(frame) / PILLAR_SECONDS;
      if (t >= 1 || frame.age >= (frame.reducedMotion ? STILL_FLASH : PILLAR_SECONDS)) {
        return;
      }
      for (const hit of frame.hits) {
        const height = PILLAR_HEIGHT * easeOut(clamp01(t * 2.5));
        const width = 8 * (1 - 0.4 * t);
        paintTongue(painter, hit.at, height, width, 1 - t * t);
        paintTongue(painter, hit.at, height * 0.7, width * 0.5, 1 - t);
      }
    },
    paintAir(painter, frame) {
      const t = ageOf(frame) / IMMOLATE_EMBER_SECONDS;
      if (t >= 1) {
        return;
      }
      for (const hit of frame.hits) {
        const from = { x: hit.at.x, y: hit.at.y - PILLAR_HEIGHT * 0.6 };
        paintEmbers(painter, from, 8, 9, t, frame.seed, 20);
      }
    },
    bounds: boundsAround,
  },
});

// --- Searing Flames -----------------------------------------------------

/** How long Searing Flames' flames rise round each foe, s: a fresh burn's 400 ms. */
const SEARING_SECONDS = 0.4;

/** Flames rising round one foe, `t` 0..1 through: white-hot on a foe that already burned. */
function paintSearing(
  painter: SignaturePainter,
  hit: ImpactHit,
  t: number,
  phase: number,
  seed: number,
): void {
  // Damaged means it was already burning; a fresh burn only sets it alight.
  const hot = hit.damage > 0;
  const size = hot ? 1.4 : 1;
  const fade = 1 - t * t;
  const rise = easeOut(clamp01(t * 2));
  for (let flame = 0; flame < 6; flame += 1) {
    const angle = (2 * Math.PI * flame) / 6 + noise(seed, flame);
    const base = { x: hit.at.x + Math.cos(angle) * 12, y: hit.at.y + Math.sin(angle) * 5 };
    const height = (10 + 5 * Math.sin(phase + flame)) * size * rise;
    paintTongue(painter, base, height, 2.5 * size, fade);
  }
  if (hot) {
    paintBurst(painter, { x: hit.at.x, y: hit.at.y - hit.tall * 0.5 }, 18, t, [
      GOLD,
      PALE,
      WHITE,
      WHITE,
    ]);
  }
}

export const SEARING_FLAMES: SkillSignature = capped({
  impact: {
    life: () => SEARING_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      const t = ageOf(frame) / SEARING_SECONDS;
      const phase = flicker(frame.age, frame.reducedMotion, 12);
      for (const [index, hit] of frame.hits.entries()) {
        paintSearing(painter, hit, t, phase, frame.seed + index);
      }
    },
    bounds: boundsAround,
  },
});

// --- Rodgort's Invocation -----------------------------------------------

const VORTEX_SECONDS = 0.6;
const RODGORT_SECONDS = 1;
/** How long its embers take to rise and die, s: air art. */
const RODGORT_EMBER_SECONDS = 0.5;
const GLYPH_RADIUS = 18;

/** A fire glyph ring at `at`: two circles and six rune marks, turned `spin`, at `alpha`. */
function paintGlyph(painter: SignaturePainter, at: Point, spin: number, alpha: number): void {
  painter.lineStyle(2, FIRE, 0.9 * alpha);
  painter.strokeCircle(at.x, at.y, GLYPH_RADIUS);
  painter.lineStyle(1.2, GOLD, 0.85 * alpha);
  painter.strokeCircle(at.x, at.y, GLYPH_RADIUS * 0.72);
  painter.fillStyle(GOLD, 0.9 * alpha);
  for (let rune = 0; rune < 6; rune += 1) {
    const angle = spin + (2 * Math.PI * rune) / 6;
    const mid = GLYPH_RADIUS * 0.86;
    const x = at.x + Math.cos(angle) * mid;
    const y = at.y + Math.sin(angle) * mid * 0.55;
    painter.fillTriangle(x - 2, y + 1.5, x + 2, y + 1.5, x, y - 2.5);
  }
}

/** The vortex's tiers, from the ground up: each a ring of licks `radius` out, `lift` up. */
const VORTEX_TIERS: readonly { readonly radius: number; readonly lift: number }[] = [
  { radius: 30, lift: 0 },
  { radius: 21, lift: 16 },
  { radius: 12, lift: 32 },
];
/** How far each tier is turned past the one under it, rad. */
const VORTEX_TURN = 0.6;
const VORTEX_LICKS = 6;

/** A flame vortex twisting up over `at`, `t` 0..1 through: three tiers of licks, rising and spinning. */
function paintVortex(painter: SignaturePainter, at: Point, t: number): void {
  const rise = easeOut(clamp01(t * 2));
  const fade = 1 - clamp01((t - 0.7) / 0.3);
  for (const [tier, { radius, lift }] of VORTEX_TIERS.entries()) {
    for (let lick = 0; lick < VORTEX_LICKS; lick += 1) {
      const angle = (2 * Math.PI * lick) / VORTEX_LICKS + tier * VORTEX_TURN + t * 9;
      const base = {
        x: at.x + Math.cos(angle) * radius,
        y: at.y + Math.sin(angle) * radius * 0.45 - lift * rise,
      };
      paintTongue(painter, base, 12 * rise, 2.4, fade, -Math.sin(angle) * 4);
    }
  }
}

export const RODGORTS_INVOCATION: SkillSignature = capped({
  cast: {
    paintGround(painter, frame) {
      const { grow, flash, fade } = castPower(frame);
      const spin = flicker(frame.clock, frame.reducedMotion, 0.8);
      paintGlyph(painter, frame.feet, spin, (0.3 + 0.7 * grow) * fade + flash);
    },
    paintAir: none,
  },
  impact: {
    life: () => RODGORT_SECONDS,
    paintGround(painter, frame) {
      // The vortex collapses into a ring of fire on the ground.
      const age = ageOf(frame);
      if (age < VORTEX_SECONDS * 0.7) {
        return;
      }
      const t = clamp01((age - VORTEX_SECONDS * 0.7) / (RODGORT_SECONDS - VORTEX_SECONDS * 0.7));
      const radius = Math.max(frame.radius, BODY_BURST);
      const phase = flicker(frame.age, frame.reducedMotion, 10);
      painter.lineStyle(3, FIRE, 0.8 * (1 - t));
      painter.strokeCircle(frame.at.x, frame.at.y, radius);
      for (let flame = 0; flame < 10; flame += 1) {
        const angle = (2 * Math.PI * flame) / 10;
        const base = {
          x: frame.at.x + Math.cos(angle) * radius,
          y: frame.at.y + Math.sin(angle) * radius,
        };
        paintTongue(painter, base, 8 + 3 * Math.sin(phase + flame), 2.4, 1 - t);
      }
    },
    paintAir(painter, frame) {
      const age = frame.reducedMotion ? VORTEX_SECONDS * 0.5 : frame.age;
      if (age < VORTEX_SECONDS) {
        paintVortex(painter, frame.at, age / VORTEX_SECONDS);
      }
      const radius = Math.max(frame.radius, BODY_BURST);
      paintEmbers(painter, frame.at, radius, 10, age / RODGORT_EMBER_SECONDS, frame.seed, 50);
    },
    bounds: boundsAround,
  },
});

// --- Mind Burn and Mind Blast -------------------------------------------

const HEAD_BURST_SECONDS = 0.5;

/** A body's head: up its height from its feet. */
function headOf(hit: ImpactHit): Point {
  return { x: hit.at.x, y: hit.at.y - hit.tall };
}

/**
 * Motes streaming back from `from` to the caster, `t` 0..1 through:
 * small blue-white sparks, each a little behind the last.
 */
function paintMotes(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  t: number,
  seed: number,
): void {
  for (let mote = 0; mote < 6; mote += 1) {
    const along = clamp01(t * 1.4 - mote * 0.08);
    if (along <= 0 || along >= 1) {
      continue;
    }
    const sway = Math.sin(along * Math.PI) * 10 * (noise(seed, 700 + mote) - 0.5);
    painter.fillStyle(MOTE, 1 - along * 0.5);
    painter.fillCircle(
      from.x + (to.x - from.x) * along + sway,
      from.y + (to.y - from.y) * along - Math.sin(along * Math.PI) * 8,
      1.4,
    );
  }
}

export const MIND_BURN: SkillSignature = capped({
  impact: {
    life: () => HEAD_BURST_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      const t = ageOf(frame) / HEAD_BURST_SECONDS;
      for (const [index, hit] of frame.hits.entries()) {
        // The energy bonus shows as a second damage event, or a burn.
        const bonus = hit.damage >= 2 || hit.burned;
        const head = headOf(hit);
        paintBurst(painter, head, bonus ? 24 : 12, t);
        if (bonus) {
          painter.fillStyle(VIOLET, 0.8 * (1 - t));
          painter.fillCircle(head.x, head.y, 4 * (1 - 0.5 * t));
        }
        paintEmbers(painter, head, bonus ? 16 : 9, bonus ? 12 : 7, t, frame.seed + index, 22);
      }
    },
    bounds: boundsAround,
  },
});

export const MIND_BLAST: SkillSignature = capped({
  impact: {
    life: () => 0.7,
    paintGround: none,
    paintAir(painter, frame) {
      const age = ageOf(frame);
      for (const hit of frame.hits) {
        const head = headOf(hit);
        // Concussive: a hard white flash and a thick ring out fast.
        paintBurst(painter, head, 15, age / 0.25, [GOLD, PALE, WHITE, WHITE]);
        if (!frame.reducedMotion) {
          paintRing(painter, head, 4, 26, age / 0.3, WHITE);
        }
        if (frame.energy && frame.caster !== undefined) {
          paintMotes(painter, head, frame.caster, age / 0.7, frame.seed);
        }
      }
    },
    bounds: boundsAround,
  },
});

// --- Glowing Gaze -------------------------------------------------------

const GAZE_SECONDS = 0.35;

export const GLOWING_GAZE: SkillSignature = capped({
  impact: {
    life: () => GAZE_SECONDS + 0.4,
    paintGround: none,
    paintAir(painter, frame) {
      const age = ageOf(frame);
      const caster = frame.caster;
      const bright = frame.energy;
      for (const hit of frame.hits) {
        const head = headOf(hit);
        const t = age / GAZE_SECONDS;
        if (caster !== undefined && t < 1) {
          // A thin heat beam, eye to target, its shimmer wavering round it.
          const fade = 1 - t * t;
          painter.lineStyle(bright ? 4 : 3, FIRE, 0.5 * fade);
          painter.lineBetween(caster.x, caster.y, head.x, head.y);
          painter.lineStyle(bright ? 1.6 : 1, bright ? WHITE : PALE, fade);
          painter.lineBetween(caster.x, caster.y, head.x, head.y);
          for (let wave = 1; wave < 6; wave += 1) {
            const along = wave / 6;
            const sway = Math.sin(flicker(age, frame.reducedMotion, 40) + wave * 2) * 3;
            painter.fillStyle(GOLD, 0.5 * fade);
            painter.fillCircle(
              caster.x + (head.x - caster.x) * along,
              caster.y + (head.y - caster.y) * along + sway,
              0.9,
            );
          }
        }
        if (t < 1) {
          paintBurst(painter, head, bright ? 10 : 7, t);
        }
        if (bright && caster !== undefined) {
          paintMotes(painter, head, caster, clamp01((age - 0.1) / 0.6), frame.seed);
        }
      }
    },
    bounds: boundsAround,
  },
});

// --- Phoenix ------------------------------------------------------------

/** How much larger than its unit sketch the phoenix flies: it is the showpiece shot. */
const PHOENIX_SCALE = 1.5;
/** How far each of a Phoenix's wings reaches as it bursts, world px. */
const PHOENIX_WING = 60;

/** The phoenix at `at`, flying along `heading`: wings beating at `beat` radians, a flame tail. */
function paintPhoenix(
  painter: SignaturePainter,
  at: Point,
  heading: number,
  beat: number,
  spread = 1,
): void {
  const axes = axesOf(heading);
  const k = PHOENIX_SCALE;
  const wing = (0.6 + 0.4 * Math.sin(beat)) * spread;
  for (const side of [1, -1]) {
    const root = offset(at, axes, k * 1, k * (side * 1.5));
    const tip = offset(at, axes, k * (4 + 3 * (1 - wing)), k * (side * 13 * wing));
    const trailing = offset(at, axes, k * 7, k * (side * 6 * wing));
    painter.fillStyle(FIRE, 0.9);
    painter.fillTriangle(root.x, root.y, tip.x, tip.y, trailing.x, trailing.y);
    painter.fillStyle(GOLD, 0.9);
    painter.fillTriangle(
      root.x,
      root.y,
      offset(at, axes, k * 3, k * (side * 8 * wing)).x,
      offset(at, axes, k * 3, k * (side * 8 * wing)).y,
      trailing.x,
      trailing.y,
    );
  }
  // The tail: three flame feathers behind.
  for (const across of [-2.5, 0, 2.5]) {
    const base = offset(at, axes, k * 3, k * (across * 0.4));
    const end = offset(at, axes, k * (13 - Math.abs(across)), k * across);
    painter.lineStyle(2 * k, FIRE, 0.85);
    painter.lineBetween(base.x, base.y, end.x, end.y);
  }
  painter.fillStyle(PALE, 1);
  painter.fillCircle(at.x, at.y, 3 * k);
  const head = offset(at, axes, k * -3.5, k * 0);
  painter.fillStyle(WHITE, 1);
  painter.fillCircle(head.x, head.y, 1.8 * k);
}

export const PHOENIX: SkillSignature = capped({
  projectile: {
    paintGround(painter, frame) {
      paintShotShadow(painter, frame, 5);
    },
    paintAir(painter, frame) {
      const axes = axesOf(frame.heading);
      const flown = Math.hypot(frame.at.x - frame.from.x, frame.at.y - frame.from.y);
      if (!frame.reducedMotion) {
        // A trail of feather embers, drifting off as they cool.
        for (let ember = 1; ember <= 7; ember += 1) {
          const along = 8 + ember * 4;
          if (along > flown) {
            break;
          }
          const at = offset(frame.at, axes, along, Math.sin(frame.clock * 9 + ember * 1.3) * 3);
          painter.fillStyle(ember < 4 ? GOLD : EMBER, 1 - ember / 8);
          painter.fillCircle(at.x, at.y - ember * 0.5, 1.2);
        }
      }
      paintPhoenix(painter, frame.at, frame.heading, flicker(frame.clock, frame.reducedMotion, 22));
    },
  },
  impact: {
    life: () => 0.5,
    paintGround(painter, frame) {
      const t = ageOf(frame) / 0.5;
      if (t < 1) {
        paintBurst(painter, frame.at, Math.max(frame.radius, BODY_BURST), t, undefined, AREA_BURST);
      }
    },
    paintAir(painter, frame) {
      const age = ageOf(frame);
      const t = age / 0.3;
      if (t < 1) {
        // It bursts with its wings spread wide, opening to the study's 60 and thinning to nothing.
        paintBurst(painter, frame.at, HEART, t);
        const span = PHOENIX_WING * (0.5 + 0.5 * easeOut(clamp01(t * 2)));
        for (const [colour, alpha, share] of [
          [FIRE, 0.85, 1],
          [GOLD, 0.9, 0.6],
        ] as const) {
          painter.fillStyle(colour, alpha * (1 - t));
          for (const side of [1, -1]) {
            painter.fillTriangle(
              frame.at.x,
              frame.at.y - 4,
              frame.at.x + side * span * share,
              frame.at.y - (16 + 8 * t) * share,
              frame.at.x + side * span * share * 0.55,
              frame.at.y + 4 * share,
            );
          }
        }
      }
      // Golden embers drifting down onto whoever it healed.
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.healed === 0) {
          continue;
        }
        const fall = clamp01(age / 0.5);
        for (let ember = 0; ember < 5; ember += 1) {
          const x = hit.at.x + (noise(frame.seed + index, 800 + ember) - 0.5) * 18;
          const y = hit.at.y - hit.tall - 16 + (hit.tall + 14) * fall;
          painter.fillStyle(GOLD, 1 - fall);
          painter.fillCircle(x, y - ember * 3, 1.3);
        }
      }
    },
    bounds: boundsAround,
  },
});

// --- Star Burst ---------------------------------------------------------

const STAR_SECONDS = 0.5;

/** Star Burst's eight flame rays out from the touch to the area's edge: on the ground, under bodies. */
function paintStarRays(painter: SignaturePainter, frame: ImpactFrame): void {
  const t = ageOf(frame) / STAR_SECONDS;
  const radius = Math.max(frame.radius, BODY_BURST);
  const reach = radius * easeOut(clamp01(t * 3));
  const fade = 1 - t * t;
  // Eight flame rays out from the touch, to the area's edge.
  for (let ray = 0; ray < 8; ray += 1) {
    const angle = (ray * Math.PI) / 4 + noise(frame.seed, 900) * 0.4;
    const width = ray % 2 === 0 ? 4 : 2.5;
    const across = { x: -Math.sin(angle) * width, y: Math.cos(angle) * width };
    const tip = {
      x: frame.at.x + Math.cos(angle) * reach,
      y: frame.at.y + Math.sin(angle) * reach,
    };
    painter.fillStyle(FIRE, 0.75 * fade);
    painter.fillTriangle(
      frame.at.x + across.x,
      frame.at.y + across.y,
      frame.at.x - across.x,
      frame.at.y - across.y,
      tip.x,
      tip.y,
    );
    painter.lineStyle(1, PALE, fade);
    painter.lineBetween(
      frame.at.x,
      frame.at.y,
      tip.x * 0.8 + frame.at.x * 0.2,
      tip.y * 0.8 + frame.at.y * 0.2,
    );
  }
}

export const STAR_BURST: SkillSignature = capped({
  cast: {
    paintGround: none,
    paintAir(painter, frame) {
      // The hand blazes: a four-point star growing round a white core.
      const { grow, flash, fade } = castPower(frame);
      const reach = 4 + 7 * grow + 6 * flash;
      const spin = flicker(frame.clock, frame.reducedMotion, 2);
      painter.fillStyle(GOLD, 0.85 * fade);
      for (let ray = 0; ray < 4; ray += 1) {
        const angle = spin + (ray * Math.PI) / 2;
        painter.fillTriangle(
          frame.hand.x - Math.sin(angle) * 1.6,
          frame.hand.y + Math.cos(angle) * 1.6,
          frame.hand.x + Math.sin(angle) * 1.6,
          frame.hand.y - Math.cos(angle) * 1.6,
          frame.hand.x + Math.cos(angle) * reach,
          frame.hand.y + Math.sin(angle) * reach,
        );
      }
      painter.fillStyle(WHITE, fade);
      painter.fillCircle(frame.hand.x, frame.hand.y, 2 + grow);
    },
  },
  impact: {
    life: () => STAR_SECONDS,
    paintGround(painter, frame) {
      paintScorch(
        painter,
        frame.at,
        Math.max(frame.radius, BODY_BURST) * 0.5,
        1 - ageOf(frame) / STAR_SECONDS,
        frame.seed,
      );
      paintStarRays(painter, frame);
    },
    paintAir(painter, frame) {
      paintBurst(painter, frame.at, 12, ageOf(frame) / STAR_SECONDS, [GOLD, PALE, WHITE, WHITE]);
    },
    bounds: boundsAround,
  },
});
