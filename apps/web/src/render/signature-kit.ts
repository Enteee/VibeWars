/**
 * What the skill signatures share (#5774, ADR-0070): the easings, the
 * reduced-motion holds, the points and boxes on a body, and the clocks of
 * a ground area. It knows no element: colours and shapes stay with their
 * families. It imports no signature file at runtime, so any may import it.
 */

import type { Box } from "./graphics-cull.js";
import { noise } from "./meteor-shower.js";
import type {
  GroundPulseArt,
  GroundPulseFrame,
  ImpactFrame,
  ImpactHit,
  OnBodyFrame,
  Point,
  SkillSignature,
} from "./skill-signatures.js";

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

/** A full turn, rad. */
export const TURN = 2 * Math.PI;

/** Where a caster's hand is, a share of its height over its feet. */
export const CASTER_HAND = 0.75;

export const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** Quick out, slow in: a burst's growth. */
export const easeOut = (t: number): number => 1 - (1 - t) ** 2;

/** Nothing on this layer. */
export function none(): void {
  // A look that only paints the other layer.
}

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

/** The flicker phase of a look at `clock`: still under reduced motion. */
export function flicker(clock: number, reducedMotion: boolean, rate = 9): number {
  return reducedMotion ? 0 : clock * rate;
}

/** A body's chest and head: up its height from its feet. */
export function chestOf(hit: ImpactHit): Point {
  return { x: hit.at.x, y: hit.at.y - hit.tall * 0.55 };
}

export function headOf(hit: ImpactHit): Point {
  return { x: hit.at.x, y: hit.at.y - hit.tall * 0.95 };
}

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

/** A shoulder slot's place, in body radii to the side and body heights up. */
const SHOULDER_SIDE = 1.05;
const SHOULDER_RISE = 0.95;

/**
 * The right (`side` 1) or left (-1) shoulder slot of a body at `at`,
 * `radius` round, `tall` high: clear of the Burning cue and the bars.
 */
export function shoulder(at: Point, radius: number, tall: number, side: 1 | -1): Point {
  return { x: at.x + side * radius * SHOULDER_SIDE, y: at.y - tall * SHOULDER_RISE };
}

/** A point `share` of the body's height up from its feet, `side` radii across. */
export function upBody(
  frame: Pick<OnBodyFrame, "at" | "tall" | "radius">,
  share: number,
  side = 0,
): Point {
  return { x: frame.at.x + side * frame.radius, y: frame.at.y - frame.tall * share };
}

/** Under reduced motion, how far past its middle pulse an area holds, s: its flash long gone. */
const HELD_PAST = 0.5;

/** The clock an area is drawn at: under reduced motion, held past its middle pulse. */
export function clockOf(frame: GroundPulseFrame): number {
  if (!frame.reducedMotion) {
    return frame.clock;
  }
  const middle = frame.pulses[Math.floor((frame.pulses.length - 1) / 2)] ?? frame.startedAt;
  return Math.min(middle + HELD_PAST, frame.endsAt);
}

/** How bright the last pulse still is at `clock`, 1 as it lands, cooling to 0 over `seconds`. */
export function pulseGlow(frame: GroundPulseFrame, clock: number, seconds: number): number {
  let glow = 0;
  for (const pulse of frame.pulses) {
    const age = clock - pulse;
    if (age >= 0 && age < seconds) {
      glow = Math.max(glow, 1 - age / seconds);
    }
  }
  return glow;
}

/** A spot within `reach` of the area's centre, spread evenly over the disc: the `index`th from `key`. */
export function spotIn(frame: GroundPulseFrame, reach: number, key: number, index: number): Point {
  const angle = 2 * Math.PI * noise(frame.seed, key + 2 * index);
  const out = reach * Math.sqrt(noise(frame.seed, key + 2 * index + 1));
  return { x: frame.x + Math.cos(angle) * out, y: frame.y + Math.sin(angle) * out };
}

/** The box round an area `radius` across, `rise` px of it standing over its centre. */
export function areaBox(x: number, y: number, radius: number, rise: number): Box {
  const reach = radius * 1.25;
  return { left: x - reach, top: y - reach - rise, right: x + reach, bottom: y + reach };
}

/**
 * `art` drawing nothing but its aftermath once its area has run out: a
 * frame read a hair past `endsAt` before the snapshot drops the area.
 */
export function live(art: GroundPulseArt): GroundPulseArt {
  return {
    ...art,
    paintGround(painter, frame) {
      if (frame.clock < frame.endsAt) {
        art.paintGround(painter, frame);
      }
    },
    paintBurst(painter, frame) {
      if (frame.clock < frame.endsAt) {
        art.paintBurst(painter, frame);
      }
    },
    paintAir(painter, frame) {
      if (frame.clock < frame.endsAt) {
        art.paintAir(painter, frame);
      }
    },
  };
}
