/**
 * Blood Magic's life-steals and strikes (#5332, ADR-0070), Necromancer slice
 * 1 of #5273 and the first of the Dark family, in its language
 * (`dark-strikes.ts`): every steal is a `lifeThread` pulled from the body to
 * the caster's hand (a gaze's to its eyes), ending in one dark pulse.
 *
 * Once the caster has gone (`frame.caster` undefined) nothing runs back: a
 * look draws its body side only, and what reached from the caster reaches
 * from the west, a fixed side. Nothing rises over the head further than the
 * bars allow, and nothing shakes.
 *
 * Every look is pure: the same frame paints the same shapes. Under reduced
 * motion each holds a still frame: a straight-standing thread with its
 * drops and its pulse whole, the hand closed, the swarm halfway with one
 * flap, the maw open, the cracks spread, the smoke as a pool with no curls.
 */

import {
  across,
  airFade,
  between,
  DARK_DEEP,
  DARK_GREEN,
  DARK_GREEN_DEEP,
  DARK_PULSE,
  DARK_RIM,
  DARK_SMOKE,
  darkImpact,
  darkPulse,
  darkSmoke,
  droplet,
  drips,
  eyesOf,
  hitSeed,
  lifeThread,
  middleOf,
  moved,
  poolBeat,
  seeded,
  smokePool,
  tendril,
  THICK,
  THIN,
  threadBeat,
  towards,
  wavePath,
  westOf,
  type Rnd,
} from "./dark-strikes.js";
import { chestOf, clamp01, easeOut, headOf, TURN } from "./signature-kit.js";
import type {
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/** How long a strike's air art plays, s, and one that leaves a pool on the ground. */
const STRIKE_LIFE = 0.6;
const POOL_LIFE = 0.9;
/** The pulse at the hand, px: a steal's, a touch's, Ravenous Gaze's and Unholy Feast's one beat. */
const PULSE = 5;
const TOUCH_PULSE = 7;
const RAVENOUS_PULSE = 6;
const FEAST_PULSE = 12;

/** `alpha` fading out from `from` s over `seconds`; whole under reduced motion. */
function fading(frame: ImpactFrame, from: number, seconds: number): number {
  return frame.reducedMotion ? 1 : 1 - clamp01((frame.age - from) / seconds);
}

/** How far through `seconds` from `start` it is, 0..1; `still` under reduced motion. */
function progress(frame: ImpactFrame, start: number, seconds: number, still = 1): number {
  return frame.reducedMotion ? still : clamp01((frame.age - start) / seconds);
}

/** Where a hit is reached from: the caster's hand, or the west once it has gone. */
function reachFrom(frame: ImpactFrame, hit: ImpactHit): Point {
  return frame.caster ?? westOf(chestOf(hit));
}

/** A pool under each body, growing from `start` s, `radius` px at its widest. */
function poolsUnder(start: number, radius: number) {
  return (painter: SignaturePainter, frame: ImpactFrame): void => {
    const { size, alpha } = poolBeat(frame, start, 0.3, POOL_LIFE);
    for (const hit of frame.hits) {
      smokePool(painter, { x: hit.at.x, y: hit.at.y + 2 }, 3 + (radius - 3) * size, alpha);
    }
  };
}

/** Nothing on this layer. */
function nothing(): void {
  // A look that only paints the other layer.
}

// --- Vampiric Gaze ------------------------------------------------------

/** The gaze: how long it takes to reach, s, how long its thread runs back, s, and its width, px. */
const GAZE_SECONDS = 0.1;
const GAZE_THREAD = 0.3;
const GAZE_WIDTH = 2.2;

/** A narrow violet-black beam from `from` to `to`, a pale violet line in its heart; a mark at the eyes. */
export function gazeBeam(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  width: number,
  alpha: number,
  eyes: boolean,
): void {
  if (alpha <= 0) {
    return;
  }
  for (const [share, colour, shown] of [
    [1.8, DARK_DEEP, 0.5],
    [1, DARK_SMOKE, 0.9],
    [0.25, DARK_PULSE, 0.7],
  ] as const) {
    painter.lineStyle(width * share, colour, shown * alpha);
    painter.lineBetween(from.x, from.y, to.x, to.y);
  }
  if (eyes) {
    painter.fillStyle(DARK_PULSE, 0.9 * alpha);
    painter.fillCircle(from.x, from.y, 2);
  }
}

/** Vampiric Gaze (#5332): a gaze beam from the caster's eyes to the chest, then the thread back along it. */
export const VAMPIRIC_GAZE: SkillSignature = darkImpact(STRIKE_LIFE, nothing, (painter, frame) => {
  const eyes = frame.caster === undefined ? undefined : eyesOf(frame.caster);
  const reach = progress(frame, 0, GAZE_SECONDS);
  // Once it has reached, the beam dims under the thread running back.
  const dim = 1 - 0.65 * progress(frame, GAZE_SECONDS, 0.15, 0);
  const beat = threadBeat(frame, GAZE_SECONDS, GAZE_THREAD);
  for (const [index, hit] of frame.hits.entries()) {
    const chest = chestOf(hit);
    const from = eyes ?? westOf(chest);
    gazeBeam(
      painter,
      from,
      between(from, chest, reach),
      GAZE_WIDTH,
      dim * airFade(frame),
      eyes !== undefined,
    );
    if (eyes !== undefined) {
      lifeThread(painter, chest, eyes, hitSeed(frame, index), beat);
    }
  }
  if (eyes !== undefined) {
    darkPulse(painter, eyes, PULSE, beat.pulse);
  }
});

// --- Vampiric Touch -----------------------------------------------------

/** The hand: when it closes and for how long, s, and when its thread leaves and how long it runs. */
const CLOSE_AT = 0.08;
const CLOSE_SECONDS = 0.1;
const TOUCH_THREAD_AT = 0.15;
const TOUCH_THREAD = 0.25;
/** When smoke curls down off the chest after a touch, s. */
const CURL_AT = 0.3;

/**
 * A clawed shadow hand on the chest, from `from`'s side: a palm and five
 * claws curling in, `close` 0 open, 1 closed, each claw lit along its back
 * so it reads on the dark body.
 */
function clawHand(
  painter: SignaturePainter,
  hit: ImpactHit,
  from: Point,
  close: number,
  alpha: number,
): void {
  if (alpha <= 0) {
    return;
  }
  const chest = chestOf(hit);
  const d = towards(from, chest);
  const side = across(d);
  painter.fillStyle(DARK_DEEP, 0.55 * alpha);
  painter.fillCircle(chest.x, chest.y, 7.5);
  painter.fillStyle(DARK_SMOKE, 0.95 * alpha);
  painter.fillCircle(chest.x, chest.y, 5.5);
  painter.fillStyle(DARK_RIM, 0.35 * alpha);
  painter.fillCircle(chest.x - 1.5, chest.y - 1.5, 2.2);
  painter.fillStyle(DARK_DEEP, 0.95 * alpha);
  painter.fillCircle(chest.x, chest.y, 2.4);
  for (let claw = 0; claw < 5; claw += 1) {
    const spread = (claw - 2) * 0.5;
    const base = moved(moved(chest, side, spread * 6), d, -1.5);
    const reach = 12 * (1 - 0.3 * close);
    const turned = {
      x: d.x * Math.cos(spread) - d.y * Math.sin(spread),
      y: d.x * Math.sin(spread) + d.y * Math.cos(spread),
    };
    const mid = moved(base, turned, reach * 0.6);
    const tip = moved(moved(base, turned, reach), side, -spread * 3 * close);
    const back = moved(mid, side, -Math.sign(spread || 1) * 0.9);
    painter.lineStyle(3.2, DARK_DEEP, 0.7 * alpha);
    painter.strokePoints([base, mid, tip], false);
    painter.lineStyle(1.8, DARK_SMOKE, 0.95 * alpha);
    painter.strokePoints([base, mid, tip], false);
    painter.lineStyle(0.7, DARK_RIM, 0.7 * alpha);
    painter.strokePoints([base, back, tip], false);
    painter.fillStyle(DARK_DEEP, alpha);
    painter.fillCircle(tip.x, tip.y, 1);
  }
}

/** Smoke curling down off each chest after a touch: in motion only, the pool below holds it still. */
function curlsOff(
  painter: SignaturePainter,
  frame: ImpactFrame,
  from: number,
  seedAt: number,
): void {
  if (frame.reducedMotion || frame.age < from) {
    return;
  }
  const k = clamp01((frame.age - from) / 0.25);
  for (const [index, hit] of frame.hits.entries()) {
    darkSmoke(
      painter,
      chestOf(hit),
      hit.at.y + 2,
      hitSeed(frame, index) + seedAt,
      k,
      airFade(frame),
    );
  }
}

/** Vampiric Touch (#5332): a clawed shadow hand closes on the chest; a short thick thread pulls back. */
export const VAMPIRIC_TOUCH: SkillSignature = darkImpact(
  POOL_LIFE,
  poolsUnder(CURL_AT, 9),
  (painter, frame) => {
    const close = progress(frame, CLOSE_AT, CLOSE_SECONDS);
    const shown = fading(frame, 0.3, 0.2);
    const beat = threadBeat(frame, TOUCH_THREAD_AT, TOUCH_THREAD);
    for (const [index, hit] of frame.hits.entries()) {
      clawHand(painter, hit, reachFrom(frame, hit), close, shown);
      if (frame.caster !== undefined) {
        lifeThread(painter, chestOf(hit), frame.caster, hitSeed(frame, index), beat, THICK);
      }
    }
    if (frame.caster !== undefined) {
      darkPulse(painter, frame.caster, TOUCH_PULSE, beat.pulse);
    }
    curlsOff(painter, frame, CURL_AT, 50);
  },
);

// --- Vampiric Bite ------------------------------------------------------

/** How long the bite's drips take to run, s, and how far, px. */
const DRIP_SECONDS = 0.25;
const DRIP_RUN = 4;

/** One fang: a lit wedge, its dark body and its smoke heart, pointing down at `at`. */
function fang(painter: SignaturePainter, at: Point, alpha: number): void {
  for (const [half, top, bottom, colour, shown] of [
    [2.2, 4.5, 2.5, DARK_RIM, 0.8],
    [1.6, 4, 1.8, DARK_DEEP, 1],
    [0.7, 3.2, 0.2, DARK_SMOKE, 0.9],
  ] as const) {
    painter.fillStyle(colour, shown * alpha);
    painter.fillTriangle(at.x - half, at.y - top, at.x + half, at.y - top, at.x, at.y + bottom);
  }
}

/**
 * Two fang pairs, at the neck and the shoulder on `from`'s side, drips
 * running down from each `run` of their way: fangs, not a hand.
 */
function fangMarks(
  painter: SignaturePainter,
  hit: ImpactHit,
  from: Point,
  rnd: Rnd,
  run: number,
  alpha: number,
): void {
  if (alpha <= 0) {
    return;
  }
  const chest = chestOf(hit);
  const side = Math.sign(from.x - chest.x) || -1;
  for (const at of [
    { x: chest.x + side * 4, y: chest.y - 7 },
    { x: chest.x + side * 11, y: chest.y - 1 },
  ]) {
    fang(painter, { x: at.x - 3, y: at.y }, alpha);
    fang(painter, { x: at.x + 3, y: at.y }, alpha);
    drips(painter, { x: at.x, y: at.y + 2 }, 2, rnd, DRIP_RUN + DRIP_RUN * run, alpha);
  }
}

/** Vampiric Bite (#5332): fang marks flash at the neck and shoulder, drips run, a short thick thread. */
export const VAMPIRIC_BITE: SkillSignature = darkImpact(STRIKE_LIFE, nothing, (painter, frame) => {
  const run = progress(frame, 0, DRIP_SECONDS);
  const shown = fading(frame, 0.35, 0.2);
  const beat = threadBeat(frame, TOUCH_THREAD_AT, TOUCH_THREAD);
  for (const [index, hit] of frame.hits.entries()) {
    fangMarks(painter, hit, reachFrom(frame, hit), seeded(hitSeed(frame, index) + 60), run, shown);
    if (frame.caster !== undefined) {
      lifeThread(painter, chestOf(hit), frame.caster, hitSeed(frame, index), beat, THICK);
    }
  }
  if (frame.caster !== undefined) {
    darkPulse(painter, frame.caster, TOUCH_PULSE, beat.pulse);
  }
});

// --- Vampiric Swarm -----------------------------------------------------

/** The swarm: bats a cloud, how long it flits, how long it breaks, s, and how fast they flap, /s. */
const BATS = 4;
const FLIT = 0.2;
const BREAK = 0.1;
const SWARM_THREAD = 0.3;
const FLAP_RATE = 7;

/** A bat-like shape heading along `d`: a dark body and two scalloped wings, `flap` 0 down, 1 up. */
function bat(
  painter: SignaturePainter,
  at: Point,
  d: Point,
  span: number,
  flap: number,
  alpha: number,
): void {
  const side = across(d);
  const lift = (flap - 0.5) * span * 0.9;
  const wing = (sign: number): Point[] => [
    at,
    moved(moved(at, side, sign * span * 0.45), d, -span * 0.25 + lift * 0.3),
    moved(moved(at, side, sign * span), d, -span * 0.1 + lift),
    moved(moved(at, side, sign * span * 0.75), d, -span * 0.55 + lift * 0.4),
    moved(moved(at, side, sign * span * 0.35), d, -span * 0.45),
  ];
  const left = wing(1);
  const right = wing(-1);
  for (const points of [left, right]) {
    painter.fillStyle(DARK_DEEP, 0.9 * alpha);
    painter.fillPoints(points, true);
    painter.fillStyle(DARK_SMOKE, 0.7 * alpha);
    painter.fillPoints(
      points.map((point) => between(at, point, 0.7)),
      true,
    );
  }
  // The wings' leading edges are lit, so the swarm reads on a dark floor.
  const [, l1 = at, l2 = at] = left;
  const [, r1 = at, r2 = at] = right;
  painter.lineStyle(0.5, DARK_RIM, 0.55 * alpha);
  painter.strokePoints([l2, l1, at, r1, r2], false);
  painter.fillStyle(DARK_DEEP, alpha);
  painter.fillCircle(at.x, at.y, span * 0.22);
}

/**
 * A cloud of bats flitting from `from` toward `to`, its centre `t` of the
 * way, each flapping on its own from `clock` s (held under reduced motion).
 */
function swarm(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  t: number,
  seed: number,
  clock: number,
  alpha: number,
): void {
  if (alpha <= 0) {
    return;
  }
  const rnd = seeded(seed);
  const d = towards(from, to);
  for (let index = 0; index < BATS; index += 1) {
    const share = Math.max(0.05, Math.min(0.95, t + (rnd() - 0.5) * 0.2));
    const at = moved(between(from, to, share, 4 + rnd() * 6), across(d), (rnd() - 0.5) * 10);
    const beat = (rnd() + clock * FLAP_RATE) % 1;
    bat(painter, at, d, 4 + rnd() * 2, 1 - Math.abs(2 * beat - 1), alpha);
  }
}

/**
 * Vampiric Swarm (#5332): one cloud of bats per hit flits from the hand and
 * breaks on its body, and each sends its own thread back.
 */
export const VAMPIRIC_SWARM: SkillSignature = darkImpact(STRIKE_LIFE, nothing, (painter, frame) => {
  const hand = frame.caster;
  // Without a caster the cloud only breaks on the body, come from the west.
  const t = hand === undefined ? 0.9 : progress(frame, 0, FLIT, 0.5) * 0.9 + 0.05;
  const shown =
    frame.reducedMotion || frame.age < FLIT ? 1 : 1 - clamp01((frame.age - FLIT) / BREAK);
  const clock = frame.reducedMotion ? 0 : frame.age;
  const beat = threadBeat(frame, FLIT, SWARM_THREAD);
  for (const [index, hit] of frame.hits.entries()) {
    const chest = chestOf(hit);
    const seed = hitSeed(frame, index);
    swarm(painter, hand ?? westOf(chest), chest, t, seed + 70, clock, shown);
    if (hand !== undefined) {
      lifeThread(painter, chest, hand, seed, beat);
    }
  }
  if (hand !== undefined) {
    darkPulse(painter, hand, PULSE, beat.pulse);
  }
});

// --- Unholy Feast -------------------------------------------------------

/** How long the lashes take to hook, s, and the threads to run back to the caster. */
const LASH = 0.15;
const FEAST_THREAD = 0.3;
const LASH_WIDTH = 3;

/** A tendril lashing low from `from` (the caster's feet) to `to`, `k` of its way, hooked once there. */
function lash(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  seed: number,
  k: number,
  alpha: number,
): void {
  if (k <= 0 || alpha <= 0) {
    return;
  }
  const path = wavePath(from, to, 5, -4, seeded(seed));
  const shown = path.slice(0, Math.max(2, Math.round(k * (path.length - 1)) + 1));
  tendril(painter, shown, LASH_WIDTH, alpha);
  if (k >= 1) {
    const end = path[path.length - 1] ?? to;
    const d = towards(from, to);
    const hook = [end, moved(moved(end, d, 3), across(d), 3), moved(end, across(d), 5)];
    painter.lineStyle(2.6, DARK_DEEP, 0.8 * alpha);
    painter.strokePoints(hook, false);
    painter.lineStyle(1.4, DARK_SMOKE, 0.95 * alpha);
    painter.strokePoints(hook, false);
  }
}

/** Where a lash hooks a body: low on it, as a tendril from the ground would. */
function lowOn(hit: ImpactHit): Point {
  return { x: hit.at.x, y: hit.at.y - hit.tall * 0.35 };
}

/**
 * Unholy Feast (#5332): smoke pools at the caster's feet, low tendrils lash
 * out and hook each body, and the threads run back along them to the
 * caster's middle, arriving at once in a single pulse.
 */
export const UNHOLY_FEAST: SkillSignature = darkImpact(
  POOL_LIFE,
  (painter, frame) => {
    if (frame.casterFeet !== undefined) {
      const { size, alpha } = poolBeat(frame, 0, 0.2, POOL_LIFE);
      smokePool(painter, frame.casterFeet, 4 + 8 * size, alpha);
    }
    poolsUnder(0, 7)(painter, frame);
  },
  (painter, frame) => {
    const { caster, casterFeet } = frame;
    if (caster === undefined || casterFeet === undefined) {
      return;
    }
    const middle = between(casterFeet, caster, 0.5);
    const k = progress(frame, 0, LASH);
    const shown = fading(frame, 0.3, 0.2);
    const beat = threadBeat(frame, LASH, FEAST_THREAD);
    for (const [index, hit] of frame.hits.entries()) {
      const seed = hitSeed(frame, index);
      lash(painter, casterFeet, lowOn(hit), seed + 80, k, shown);
      lifeThread(painter, lowOn(hit), middle, seed, beat);
    }
    darkPulse(painter, middle, FEAST_PULSE, beat.pulse);
  },
);

// --- Ravenous Gaze ------------------------------------------------------

/** The maw: how long it takes to open, s, its radius at the mouth, px, and how flat it lies. */
const MAW_OPEN = 0.15;
const MAW_RADIUS = 22;
const MAW_FLAT = 0.6;
const MAW_TEETH = 9;
/** How far back toward the caster the cone opens from the target, in maw radii. */
const MAW_REACH = 2.2;
/** How far west the maw reaches from once its caster has gone, px. */
const MAW_WEST = 60;

/**
 * Ravenous Gaze's maw: the gaze widening from `from` into a jagged dark cone
 * round `to`, `radius` px at its mouth, teeth along its rim, lying flat
 * enough to stay under the bars.
 */
function maw(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  radius: number,
  rnd: Rnd,
  alpha: number,
  eyes: boolean,
): void {
  if (alpha <= 0) {
    return;
  }
  const d = towards(from, to);
  const side = across(d);
  const mouth = moved(to, d, radius * 0.35);
  const teeth: Point[] = [];
  for (let tooth = 0; tooth <= MAW_TEETH; tooth += 1) {
    const angle = -Math.PI / 2 + (tooth / MAW_TEETH) * Math.PI;
    const r = radius * (tooth % 2 === 0 ? 1 : 0.78) * (0.95 + rnd() * 0.1);
    const at = moved(moved(mouth, side, Math.sin(angle) * r), d, Math.cos(angle) * r * 0.6);
    teeth.push({ x: at.x, y: mouth.y + (at.y - mouth.y) * MAW_FLAT });
  }
  // The cone opens a short way short of the target, never from the eyes:
  // a sheet the gaze's whole length would bury every body it crosses.
  const reach = Math.min(Math.hypot(to.x - from.x, to.y - from.y) - 10, radius * MAW_REACH);
  const outer = [moved(to, d, -Math.max(0, reach)), ...teeth];
  painter.fillStyle(DARK_DEEP, 0.4 * alpha);
  painter.fillPoints(outer, true);
  painter.fillStyle(DARK_SMOKE, 0.5 * alpha);
  painter.fillPoints(
    outer.map((point, index) => (index === 0 ? point : between(mouth, point, 0.72))),
    true,
  );
  gazeBeam(painter, from, to, 3, alpha, eyes);
  painter.fillStyle(DARK_DEEP, 0.9 * alpha);
  for (const at of teeth) {
    painter.fillCircle(at.x, at.y, 1.4);
  }
  painter.lineStyle(0.7, DARK_RIM, 0.35 * alpha);
  painter.strokePoints(teeth, false);
}

/**
 * Ravenous Gaze (#5332, elite): the gaze widens into a jagged maw round the
 * target, then every hit's thread runs back to the eyes at once. The
 * biggest of the slice.
 */
export const RAVENOUS_GAZE: SkillSignature = darkImpact(STRIKE_LIFE, nothing, (painter, frame) => {
  const [first] = frame.hits;
  if (first === undefined) {
    return;
  }
  const eyes = frame.caster === undefined ? undefined : eyesOf(frame.caster);
  const chest = chestOf(first);
  const open = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / MAW_OPEN));
  maw(
    painter,
    eyes ?? westOf(chest, MAW_WEST),
    chest,
    MAW_RADIUS * (0.4 + 0.6 * open),
    seeded(hitSeed(frame, 0) + 90),
    fading(frame, 0.3, 0.25),
    eyes !== undefined,
  );
  if (eyes === undefined) {
    return;
  }
  const beat = threadBeat(frame, MAW_OPEN, 0.3);
  for (const [index, hit] of frame.hits.entries()) {
    lifeThread(painter, chestOf(hit), eyes, hitSeed(frame, index), beat);
  }
  darkPulse(painter, eyes, RAVENOUS_PULSE, beat.pulse);
});

// --- Shadow Strike ------------------------------------------------------

/** The slash: how long it takes to cut, s, and its half-span across the body, px. */
const SLASH = 0.15;
const SLASH_SPAN = 12.6;

/**
 * Shadow Strike's slash: a blade-shaped smoke crescent across the body,
 * from its upper far side to its lower near side, `k` of its way; its
 * lower end, where smoke curls down from.
 */
function slash(
  painter: SignaturePainter,
  hit: ImpactHit,
  from: Point,
  k: number,
  alpha: number,
): Point {
  const middle = middleOf(hit);
  const d = towards(from, middle);
  const normal = across(d);
  // Always from high to low, whichever side the caster stands.
  const side = normal.y < 0 ? { x: -normal.x, y: -normal.y } : normal;
  const start = moved(moved(middle, side, -SLASH_SPAN), d, -SLASH_SPAN * 0.55);
  const end = moved(moved(middle, side, SLASH_SPAN), d, SLASH_SPAN * 0.45);
  const bend = moved(between(start, end, 0.5), d, -SLASH_SPAN * 0.45);
  const points: Point[] = [];
  for (let step = 0; step <= 8; step += 1) {
    const t = (step / 8) * k;
    points.push(between(between(start, bend, t), between(bend, end, t), t));
  }
  if (alpha > 0) {
    painter.lineStyle(6, DARK_DEEP, 0.7 * alpha);
    painter.strokePoints(points, false);
    painter.lineStyle(3.2, DARK_SMOKE, 0.95 * alpha);
    painter.strokePoints(points, false);
    painter.lineStyle(1.2, DARK_DEEP, 0.9 * alpha);
    painter.strokePoints(points.slice(0, 7), false);
    // The blade's upper edge is lit.
    painter.lineStyle(0.7, DARK_RIM, 0.3 * alpha);
    painter.strokePoints(
      points.map((point) => ({ x: point.x, y: point.y - 1.3 })),
      false,
    );
  }
  return end;
}

/**
 * Shadow Strike (#5332): a blade-shaped smoke slash across the body, smoke
 * curling down off it into a pool. Its steal hangs on the foe's health,
 * which the frame does not carry: one look, no thread.
 */
export const SHADOW_STRIKE: SkillSignature = darkImpact(
  POOL_LIFE,
  poolsUnder(SLASH, 10),
  (painter, frame) => {
    const k = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / SLASH));
    const shown = fading(frame, 0.3, 0.25);
    for (const [index, hit] of frame.hits.entries()) {
      const end = slash(painter, hit, reachFrom(frame, hit), k, shown);
      if (!frame.reducedMotion && frame.age >= SLASH) {
        darkSmoke(
          painter,
          end,
          hit.at.y + 3,
          hitSeed(frame, index) + 100,
          clamp01((frame.age - SLASH) / 0.3),
          airFade(frame),
        );
      }
    }
  },
);

// --- Lifebane Strike ----------------------------------------------------

/** The stake: how long it stands, how long it is driven, s, how far over the head it starts, px. */
const RAISED = 0.06;
const DRIVE = 0.15;
const STAKE_OVER = 6;
const STAKE_WIDTH = 3.5;
const FLECKS = 5;

/**
 * Lifebane Strike's stake: a downward spike of smoke over the head, driven
 * into the body with `k`, from just over the head so it keeps off the bars.
 */
function stake(painter: SignaturePainter, hit: ImpactHit, k: number, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  const head = headOf(hit);
  const chest = chestOf(hit);
  const top = { x: hit.at.x + 2, y: head.y - STAKE_OVER + 8 * k };
  const tip = { x: hit.at.x, y: chest.y + 2 + 6 * k };
  for (const [half, drop, colour, shown] of [
    [STAKE_WIDTH * 1.4, 0, DARK_DEEP, 0.75],
    [STAKE_WIDTH, 1, DARK_SMOKE, 0.95],
  ] as const) {
    painter.fillStyle(colour, shown * alpha);
    painter.fillTriangle(top.x - half, top.y + drop, top.x + half, top.y + drop, tip.x, tip.y);
  }
  const core = between(top, tip, 0.85);
  painter.fillStyle(DARK_DEEP, 0.9 * alpha);
  painter.fillTriangle(
    top.x - STAKE_WIDTH * 0.3,
    top.y + 2,
    top.x + STAKE_WIDTH * 0.3,
    top.y + 2,
    core.x,
    core.y,
  );
  painter.lineStyle(0.7, DARK_RIM, 0.35 * alpha);
  painter.lineBetween(top.x - STAKE_WIDTH * 1.4, top.y, tip.x, tip.y);
}

/** Green-tinged smoke flecks where the stake went in. */
function greenFlecks(painter: SignaturePainter, at: Point, rnd: Rnd, alpha: number): void {
  for (let fleck = 0; fleck < FLECKS; fleck += 1) {
    const angle = rnd() * TURN;
    const out = 3 + rnd() * 5;
    const x = at.x + Math.cos(angle) * out;
    const y = at.y + Math.sin(angle) * out * 0.6 + 2;
    const r = 1.8 + rnd();
    painter.fillStyle(DARK_GREEN_DEEP, 0.6 * alpha);
    painter.fillCircle(x, y, r * 1.3);
    painter.fillStyle(DARK_GREEN, 0.75 * alpha);
    painter.fillCircle(x, y, r);
  }
}

/**
 * Lifebane Strike (#5332): a stake of smoke stands over the head and is
 * driven down into the body, green smoke at its base: a vertical stab, not
 * Shadow Strike's slash. No thread, as Shadow Strike's.
 */
export const LIFEBANE_STRIKE: SkillSignature = darkImpact(
  POOL_LIFE,
  (painter, frame) => {
    poolsUnder(RAISED + DRIVE, 8)(painter, frame);
    const { size, alpha } = poolBeat(frame, RAISED + DRIVE, 0.3, POOL_LIFE);
    for (const hit of frame.hits) {
      painter.fillStyle(DARK_GREEN_DEEP, 0.45 * alpha);
      painter.fillCircle(hit.at.x, hit.at.y + 2, 1.5 + 2.5 * size);
    }
  },
  (painter, frame) => {
    const k = frame.reducedMotion ? 1 : easeOut(clamp01((frame.age - RAISED) / DRIVE));
    const shown = fading(frame, 0.3, 0.25);
    for (const [index, hit] of frame.hits.entries()) {
      stake(painter, hit, k, shown);
      if (k >= 1) {
        greenFlecks(painter, chestOf(hit), seeded(hitSeed(frame, index) + 110), shown);
      }
    }
    curlsOff(painter, frame, RAISED + DRIVE, 120);
  },
);

// --- Blood of the Aggressor ---------------------------------------------

/** The droplets bursting off the target first: how many, how far, px, and how long, s. */
const SPRAY = 7;
const SPRAY_REACH = 10;
const SPRAY_SECONDS = 0.25;
const SPRAY_THREAD_AT = 0.1;

/** `SPRAY` droplets bursting off `at` in a wrap of smoke, `t` of their way out and falling. */
function dropBurst(painter: SignaturePainter, at: Point, rnd: Rnd, t: number, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  const out = easeOut(t);
  painter.fillStyle(DARK_DEEP, 0.5 * alpha * (1 - t * 0.5));
  painter.fillCircle(at.x, at.y, 4 + 3 * out);
  painter.fillStyle(DARK_SMOKE, 0.7 * alpha * (1 - t * 0.5));
  painter.fillCircle(at.x, at.y, 3 + 2 * out);
  for (let drop = 0; drop < SPRAY; drop += 1) {
    const angle = rnd() * TURN;
    const reach = SPRAY_REACH * (0.4 + 0.6 * rnd()) * out;
    const d = { x: Math.cos(angle), y: Math.sin(angle) * 0.7 };
    const p = { x: at.x + d.x * reach, y: at.y + d.y * reach + 4 * t * t };
    droplet(painter, p, 1 + rnd() * 0.5, towards(at, p), 0.5 * (1 - t), alpha);
  }
}

/**
 * Blood of the Aggressor (#5332): droplets burst off the target first, as if
 * drained mid-swing, then the thread runs back. Weakness has its own look.
 */
export const BLOOD_OF_THE_AGGRESSOR: SkillSignature = darkImpact(
  STRIKE_LIFE,
  nothing,
  (painter, frame) => {
    const t = progress(frame, 0, SPRAY_SECONDS, 0.6);
    const shown = fading(frame, 0.25, 0.2);
    const beat = threadBeat(frame, SPRAY_THREAD_AT, 0.3);
    for (const [index, hit] of frame.hits.entries()) {
      const chest = chestOf(hit);
      dropBurst(painter, chest, seeded(hitSeed(frame, index) + 130), t, shown);
      if (frame.caster !== undefined) {
        lifeThread(painter, chest, frame.caster, hitSeed(frame, index), beat);
      }
    }
    if (frame.caster !== undefined) {
      darkPulse(painter, frame.caster, PULSE, beat.pulse);
    }
  },
);

// --- Dark Pact, Touch of Agony and Wallow's Bite ------------------------

/** The sacrifice: droplets falling from the caster's own hand. */
const SACRIFICE = 3;
/** Dark Pact's thread: when it leaves the hand and how long it takes to strike, s. */
const PACT_AT = 0.05;
const PACT_THREAD = 0.2;
/** Its burst: how wide, px, and how long it takes to swell, s. */
const BURST = 11;
const BURST_SECONDS = 0.1;

/** `SACRIFICE` droplets falling from `hand`, `k` of their fall. */
function sacrifice(
  painter: SignaturePainter,
  hand: Point,
  rnd: Rnd,
  k: number,
  alpha: number,
): void {
  for (let drop = 0; drop < SACRIFICE; drop += 1) {
    const at = { x: hand.x + (rnd() - 0.5) * 5, y: hand.y + 3 + rnd() * 12 * k };
    droplet(painter, at, 1 + rnd() * 0.4, { x: 0, y: 1 }, 0.4 * k, alpha);
  }
}

/** A violet-black burst on a body: a jagged blob, a pale heart and a few dark shards. */
export function burst(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  rnd: Rnd,
  alpha: number,
): void {
  if (alpha <= 0) {
    return;
  }
  const points: Point[] = [];
  for (let spike = 0; spike < 11; spike += 1) {
    const angle = (spike / 11) * TURN;
    const r = radius * (spike % 2 === 0 ? 1 : 0.6) * (0.85 + rnd() * 0.3);
    points.push({ x: at.x + Math.cos(angle) * r, y: at.y + Math.sin(angle) * r * 0.8 });
  }
  painter.fillStyle(DARK_DEEP, 0.6 * alpha);
  painter.fillPoints(points, true);
  painter.fillStyle(DARK_SMOKE, 0.85 * alpha);
  painter.fillPoints(
    points.map((point) => between(at, point, 0.7)),
    true,
  );
  painter.lineStyle(0.7, DARK_RIM, 0.35 * alpha);
  painter.strokePoints(points, true);
  painter.fillStyle(DARK_PULSE, 0.6 * alpha);
  painter.fillCircle(at.x, at.y, radius * 0.25);
  painter.lineStyle(1.6, DARK_DEEP, 0.8 * alpha);
  for (let shard = 0; shard < 5; shard += 1) {
    const angle = rnd() * TURN;
    const d = { x: Math.cos(angle), y: Math.sin(angle) * 0.8 };
    const base = moved(at, d, radius * 0.8);
    const tip = moved(at, d, radius * (1.2 + rnd() * 0.4));
    painter.lineBetween(base.x, base.y, tip.x, tip.y);
  }
}

/**
 * Dark Pact (#5332): droplets fall from the caster's own hand, and a thin
 * thread leaves it for the foe, striking as a violet-black burst. No pulse
 * at the caster: caster to foe, the reverse of a steal, is the read.
 */
export const DARK_PACT: SkillSignature = darkImpact(STRIKE_LIFE, nothing, (painter, frame) => {
  const hand = frame.caster;
  const strikes = hand === undefined ? 0 : PACT_AT + PACT_THREAD;
  const beat = threadBeat(frame, PACT_AT, PACT_THREAD);
  if (hand !== undefined) {
    sacrifice(
      painter,
      hand,
      seeded(hitSeed(frame, 0) + 140),
      progress(frame, 0, 0.15),
      fading(frame, 0.3, 0.2),
    );
  }
  const grow = frame.reducedMotion ? 1 : easeOut(clamp01((frame.age - strikes) / BURST_SECONDS));
  const shown =
    frame.reducedMotion || frame.age >= strikes ? fading(frame, strikes + 0.15, 0.2) : 0;
  for (const [index, hit] of frame.hits.entries()) {
    const chest = chestOf(hit);
    if (hand !== undefined) {
      lifeThread(painter, hand, chest, hitSeed(frame, index), beat, THIN);
    }
    burst(painter, chest, BURST * (0.5 + 0.5 * grow), seeded(hitSeed(frame, index) + 150), shown);
  }
});

/** Touch of Agony's palm flash and its cracks: how long each takes, s, and how many cracks. */
const PALM_SECONDS = 0.08;
const CRACK_SECONDS = 0.2;
const CRACKS = 6;
/** How much the cracks are squashed upward, so the highest stays under the bars. */
const CRACK_RISE = 0.75;

/** A dark palm flash at `at`: a violet-black disc with a `heart` of colour, `k` of its size. */
export function darkPalm(
  painter: SignaturePainter,
  at: Point,
  k: number,
  heart: number,
  alpha: number,
): void {
  if (alpha <= 0 || k <= 0) {
    return;
  }
  painter.fillStyle(DARK_DEEP, 0.6 * alpha);
  painter.fillCircle(at.x, at.y, 7 * k);
  painter.fillStyle(DARK_SMOKE, 0.9 * alpha);
  painter.fillCircle(at.x, at.y, 5 * k);
  painter.fillStyle(heart, 0.8 * alpha);
  painter.fillCircle(at.x, at.y, 2.2 * k);
}

/** `CRACKS` branching lines spreading over the body from `at` in `colour`, `k` of their reach. */
function cracks(
  painter: SignaturePainter,
  at: Point,
  colour: number,
  rnd: Rnd,
  k: number,
  alpha: number,
): void {
  if (alpha <= 0 || k <= 0) {
    return;
  }
  const point = (from: Point, angle: number, reach: number): Point => ({
    x: from.x + Math.cos(angle) * reach,
    y: from.y + Math.sin(angle) * reach * (Math.sin(angle) < 0 ? CRACK_RISE : 1),
  });
  for (let crack = 0; crack < CRACKS; crack += 1) {
    const angle = (crack / CRACKS) * TURN + rnd() * 0.5;
    const reach = 14 * (0.7 + rnd() * 0.5) * k;
    const bend = point(at, angle, reach * 0.5);
    const kink = { x: bend.x + (rnd() - 0.5) * 2, y: bend.y };
    const end = point(at, angle + 0.4, reach);
    const branch = point(kink, angle - 0.7, reach * 0.4);
    for (const [line, deep, width] of [
      [[at, kink, end], 2, 0.9],
      [[kink, branch], 1.6, 0.7],
    ] as const) {
      painter.lineStyle(deep, DARK_DEEP, 0.7 * alpha);
      painter.strokePoints(line, false);
      painter.lineStyle(width, colour, 0.95 * alpha);
      painter.strokePoints(line, false);
    }
  }
}

/**
 * A touch for shadow damage paid in health: a dark palm flash on the chest
 * with droplets falling from the caster's hand, then cracks spreading over
 * the body and fading. `tint` is the palm's heart and the cracks' colour.
 */
function agony(tint: number): SkillSignature {
  return darkImpact(STRIKE_LIFE, nothing, (painter, frame) => {
    const palm = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / PALM_SECONDS));
    const spread = progress(frame, PALM_SECONDS, CRACK_SECONDS);
    for (const [index, hit] of frame.hits.entries()) {
      const chest = chestOf(hit);
      darkPalm(painter, chest, palm, tint, fading(frame, 0.15, 0.2));
      cracks(
        painter,
        chest,
        tint,
        seeded(hitSeed(frame, index) + 160),
        spread,
        fading(frame, 0.35, 0.25),
      );
    }
    if (frame.caster !== undefined) {
      sacrifice(
        painter,
        frame.caster,
        seeded(hitSeed(frame, 0) + 170),
        progress(frame, 0, 0.2),
        fading(frame, 0.3, 0.2),
      );
    }
  });
}

/** Touch of Agony (#5332): a dark palm flash, violet cracks spreading over the body. */
export const TOUCH_OF_AGONY: SkillSignature = agony(DARK_PULSE);

/** Wallow's Bite (#5332): Touch of Agony's look, its cracks and heart green like Wallow's poison. */
export const WALLOWS_BITE: SkillSignature = agony(DARK_GREEN);

export const DARK_STEALS_SIGNATURES: SignatureTable = {
  // Blood Magic: life-steals and strikes (#5332).
  "necromancer.vampiric-gaze": VAMPIRIC_GAZE,
  "necromancer.vampiric-touch": VAMPIRIC_TOUCH,
  "necromancer.vampiric-bite": VAMPIRIC_BITE,
  "necromancer.vampiric-swarm": VAMPIRIC_SWARM,
  "necromancer.unholy-feast": UNHOLY_FEAST,
  "necromancer.ravenous-gaze": RAVENOUS_GAZE,
  "necromancer.shadow-strike": SHADOW_STRIKE,
  "necromancer.lifebane-strike": LIFEBANE_STRIKE,
  "necromancer.blood-of-the-aggressor": BLOOD_OF_THE_AGGRESSOR,
  "necromancer.dark-pact": DARK_PACT,
  "necromancer.touch-of-agony": TOUCH_OF_AGONY,
  "necromancer.wallows-bite": WALLOWS_BITE,
};
