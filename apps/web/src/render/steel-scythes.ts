/**
 * The Dervish's board A, the reap (#5737, epic #5273): Victorious Sweep,
 * Zealous Sweep, Chilling Victory, Crippling Sweep, Reap Impurities,
 * Crippling Victory, Lyssa's Assault, Radiant Scythe and Farmer's Scythe, as
 * the asset-designer's study draws them (docs/art/5273-steel-scythes-study.md,
 * #5730). Board B, the release (#5758): Wounding Strike, Eremite's Attack,
 * Reaper's Sweep, Pious Assault, Wearying Strike, Irresistible Sweep, Rending
 * Sweep and Twin Moon Sweep (docs/art/5273-steel-releases-study.md, #5745).
 *
 * One idea across all nine: a scythe hits whoever stands in its crescent.
 * One translucent steel crescent, low at the feet, sweeps from the scythe
 * hand round the Dervish's front through exactly the bodies struck, cuts a
 * slit into the rim of each, and sheds a line of matte sand off its trailing
 * edge. The payoff is the round under a splashed body, the draw-in, or a
 * borrowed mark: A's glint and parry, E's crit flash.
 *
 * Every point stays out of every body's bar band (#5652's `overBand`): the
 * sweep is mirrored when that keeps more than 2% more of it clear, what
 * still enters a band is cut, a bite slides down its body's rim or is left
 * out. The side is chosen from the clear samples alone, never from the
 * weapon pose. No amount drives a look: only `damage` past 0 and 2, and
 * `healed`, `removed`, `applied`, `interrupted`, `critical` and `energy`.
 *
 * Board B takes all of that unchanged and adds what the Dervish paid: the
 * release, a ring of sand grains shed off her as the message spends her
 * enchantment (`casterRemoved`, once per message); the strip, a steel sliver
 * peeled off a struck foe's far rim; the elite hairline on the crescent; and
 * two borrowed marks, the renderer's gold star again and K's fall.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { ATTACK_STAR_COLOUR } from "./body-impacts.js";
import type { Box } from "./graphics-cull.js";
import { HOLY_CORE, HOLY_EDGE, HOLY_LIGHT } from "./holy-strikes.js";
import { AIR_CAP, capped, clamp01 } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import {
  FALL_SECONDS,
  paintGlint,
  paintParry,
  strikeBounds,
  struck,
  swingOf,
} from "./steel-blows.js";
import { feintOf } from "./steel-brawl.js";
import { paintClampedFall } from "./steel-footing.js";
import { heldStance, paintCritFlash, throwOf } from "./steel-sweeps.js";
import { MOTION } from "./steel-swords.js";
import {
  along,
  type BarBody,
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  IRON,
  IRON_DARK,
  lerpPoint,
  overBand,
  STEEL,
  STEEL_EDGE,
  star,
  step,
  stroke,
  SWING_REACH,
  turn,
} from "./steel-vocab.js";

// --- The sand ---------------------------------------------------------------------------

/** The Dervish's one accent, matte sand: the figure's `#e0a040` greyed down, grain over shade. */
export const SAND_GRAIN = 0xd6bf8e;
export const SAND_SHADE = 0x7d6744;

// --- The reap's measures, px ------------------------------------------------------------

/** Where the reap starts: this far round from the line to the first body, rad, the scythe hand. */
export const HAND_TURN = 1.55;
/** The reap's least sweep, the pose's 110°. */
export const SPAN = (110 * Math.PI) / 180;
/** The crescent's half-width at its thickest. */
const WIDE = 5.5;
/** How far past the last body the sweep runs, and over how much it ramps out from the hand, rad. */
const PAST = 0.35;
const RAMP = 0.45;
/** One sample of the sweep, rad, and the fewest. */
const SAMPLE = 0.04;
const FEWEST = 12;
/** The shortest stretch of the crescent drawn, in samples. */
const SHORTEST_RUN = 3;
/** The mirrored sweep's least gain in clear samples, of all of them. */
export const MIRROR_GAIN = 0.02;
/** The ghosts: how far back along the sweep each lies, rad, and how far out of the crescent's half-width. */
const GHOSTS = [0.12, 0.24, 0.36] as const;
const GHOST_OUT = 0.6;
/** The blade at the leading tip: its length along the travel and its hook outward. */
const BLADE_LONG = 9;
const BLADE_HOOK = 2.2;

/** The bite: the rim it lies on, how far its slit runs in and bows, and the slide's step and most steps. */
const RIM = ACTOR_RADIUS - 1;
const SLIT_IN = 6;
const SLIT_BOW = 1.4;
const SLIDE = 0.15;
const SLIDES = 15;
/** How far the slit's inner end is tried, and the bite's two reaches against the bands. */
const SLIT_TRY = 5;
const MEET_REACH = 1.6;
const SLIT_REACH = 1.2;
/** E's crit flash at a bite: its weight, and its iron under-star's radius at that weight. */
const CRIT_WEIGHT = 0.85;
const CRIT_REACH = 8 * CRIT_WEIGHT;

/** The round: its ellipse past the body, flattened, under the feet; each blade's span, start, thickness and hook. */
const ROUND_OUT = ACTOR_RADIUS + 12;
const ROUND_FLAT = 0.45;
const ROUND_DOWN = 5;
const ROUND_SPAN = 1.35;
const ROUND_START = 0.3;
const ROUND_THICK = 2.4;
const ROUND_HOOK = 4;

/** The draw-in: where its three streams start, their turns about the line, their curl and the chest's lift. */
const DRAW_FROM = ACTOR_RADIUS + 11;
const DRAW_TURNS = [-0.9, 0, 0.9] as const;
const DRAW_CURL = 3.2;
const DRAW_STOP = 0.8;
const DRAW_LIFT = 2;
/** The draw-in's faint wash on the chest, its radius; left out where it would reach a band. */
const DRAW_WASH = ACTOR_RADIUS - 3;

/** The release: its grains round the Dervish's feet, where the ring starts and ends past her rim, how far in every other grain sits, the tail. */
export const GRAINS = 14;
export const RING_FROM = 2;
export const RING_TO = 6;
const RING_IN = 1.2;
const TAIL = 3.2;
/** A grain's radius as the ring sets out, and how much it loses by full spread: 1.1 there. */
const GRAIN_FIRST = 1.45;
const GRAIN_LOSS = 0.35;
/** How far a grain is grown against the bands: its shade dot's offset and a little; its tail's end. */
const GRAIN_REACH = 0.4;
const TAIL_REACH = 0.6;

/** The strip: its half-span along the rim, rad; its half-thickness at the middle and at the ends; its lift and its ends' curl. */
const STRIP_HALF = 0.3;
const STRIP_THICK = 1.3;
const STRIP_THIN = 0.2;
const STRIP_LIFT = 3.5;
const STRIP_CURL = 1.6;
/** The notch: how far inside the rim it lies, and its share of the strip's span. */
const NOTCH_IN = 0.6;
const NOTCH_SPAN = 0.8;
/** How far the strip's points are grown against the bands. */
const STRIP_REACH = 0.6;

/** The elite hairline: how far inside the lit edge, where the lune is thicker than `HAIR_THICK`, its reach against the bands. */
const HAIR_IN = 1.3;
const HAIR_THICK = 2.2;
const HAIR_REACH = 0.5;

/** The second star: where the renderer's star sits out along the bite's normal, Assassin B's step past it, its radius and reach. */
const STAR_AT = 4.2;
export const STAR_STEP = 5;
const STAR_RADIUS = 2.6;
const STAR_REACH = STAR_RADIUS + 0.2;

// --- Timing, s --------------------------------------------------------------------------

/** The reap and its bites are whole this long, then fade over `FADE`: inside `AIR_CAP`. */
export const WHOLE = 0.4;
const FADE = 0.2;
/** The release travels out over this, then fades with the reap. */
export const RELEASE_OUT = 0.3;
/** The round, ground art: the study's 0.7 s; under reduced motion whole until `AIR_CAP`, then gone. */
export const ROUND_SECONDS = 0.7;

// --- The band ---------------------------------------------------------------------------

/** Whether `p`, grown by `grow` px, reaches over `body`'s r+8 line within its column. */
function grownOver(p: Point, body: BarBody, grow: number): boolean {
  const dx = body.at.x - p.x;
  const toward = Math.sign(dx) * Math.min(Math.abs(dx), grow);
  return overBand({ x: p.x + toward, y: p.y - grow }, body);
}

/** Whether `p`, grown by `grow`, reaches over any of `bodies`' bands. */
export function banded(p: Point, bodies: readonly BarBody[], grow = 0): boolean {
  return bodies.some((body) => grownOver(p, body, grow));
}

/** Every body on the frame whose bars the reap stays under: the Dervish and every hit. */
export function bodiesOf(frame: ImpactFrame): BarBody[] {
  const hits = frame.hits.map((hit) => ({ at: hit.at, tall: hit.tall }));
  return frame.casterFeet === undefined
    ? hits
    : [{ at: frame.casterFeet, tall: CASTER_TALL }, ...hits];
}

// --- The reap's path --------------------------------------------------------------------

/** The reap's samples: points, their share along it, their angles and radii about `centre`, and its side. */
export interface ReapPath {
  readonly centre: Point;
  readonly points: readonly Point[];
  readonly ks: readonly number[];
  readonly angles: readonly number[];
  readonly radii: readonly number[];
  /** 1 from the scythe hand, -1 mirrored. */
  readonly back: 1 | -1;
}

/** `angle` wrapped into (-π, π]. */
function wrap(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a <= -Math.PI) a += 2 * Math.PI;
  return a;
}

function on(centre: Point, radius: number, angle: number): Point {
  return { x: centre.x + Math.cos(angle) * radius, y: centre.y + Math.sin(angle) * radius };
}

/**
 * The reap's path, polar about the Dervish's feet: from the scythe hand
 * (r+1, `HAND_TURN` round from the line to the first body, the other way when
 * mirrored) round the front through each body's feet in angle order, to
 * `PAST` beyond the last, at least `SPAN`. Its radius ramps from the hand to
 * the first body, then runs body to body: drawn from the hits, never a radius.
 */
export function reapPath(centre: Point, feet: readonly Point[], back: 1 | -1): ReapPath {
  const first = feet[0] ?? centre;
  const a0 = Math.atan2(first.y - centre.y, first.x - centre.x);
  const keys = feet
    .map((p) => ({
      a: back * wrap(Math.atan2(p.y - centre.y, p.x - centre.x) - a0),
      r: Math.hypot(p.x - centre.x, p.y - centre.y),
    }))
    .sort((p, q) => q.a - p.a);
  const head = keys[0] ?? { a: 0, r: ACTOR_RADIUS + 1 };
  const last = keys[keys.length - 1] ?? head;
  const start = Math.max(HAND_TURN, head.a + PAST);
  const end = Math.min(last.a - PAST, start - SPAN);
  const hand = ACTOR_RADIUS + 1;
  const radius = (a: number): number => {
    if (a >= head.a) {
      const ramp = Math.min(1, (start - a) / RAMP);
      return hand + (head.r - hand) * Math.sin((ramp * Math.PI) / 2);
    }
    for (let index = 1; index < keys.length; index += 1) {
      const from = keys[index - 1] ?? head;
      const to = keys[index] ?? head;
      if (a >= to.a) {
        const k = (from.a - a) / (from.a - to.a || 1);
        return from.r + (to.r - from.r) * k;
      }
    }
    return last.r;
  };
  const n = Math.max(FEWEST, Math.ceil((start - end) / SAMPLE));
  const points: Point[] = [];
  const ks: number[] = [];
  const angles: number[] = [];
  const radii: number[] = [];
  for (let index = 0; index <= n; index += 1) {
    const a = start + (end - start) * (index / n);
    const r = radius(a);
    const angle = a0 + back * a;
    points.push(on(centre, r, angle));
    ks.push(index / n);
    angles.push(angle);
    radii.push(r);
  }
  return { centre, points, ks, angles, radii, back };
}

/** The crescent's half-width `k` along it: a lune, thin at both ends. */
export function halfWidth(k: number): number {
  return WIDE * Math.pow(Math.sin(Math.PI * k), 0.7) + 0.3;
}

/** The path's clear runs: stretches of at least `SHORTEST_RUN` samples whose point, grown by its half-width, lies in no band. */
export function runs(path: ReapPath, bodies: readonly BarBody[]): number[][] {
  const out: number[][] = [];
  let run: number[] = [];
  path.points.forEach((p, index) => {
    if (banded(p, bodies, halfWidth(path.ks[index] ?? 0))) {
      if (run.length >= SHORTEST_RUN) out.push(run);
      run = [];
    } else {
      run.push(index);
    }
  });
  if (run.length >= SHORTEST_RUN) out.push(run);
  return out;
}

/** The share of `path`'s samples its runs keep. */
export function kept(path: ReapPath, bodies: readonly BarBody[]): number {
  return runs(path, bodies).reduce((n, run) => n + run.length, 0) / path.points.length;
}

/**
 * The side the reap comes from: the scythe hand, unless the mirrored sweep
 * keeps more than `MIRROR_GAIN` more of its samples clear; a tie keeps the
 * hand. Counted from the clear samples, and nothing else.
 */
export function bestPath(
  centre: Point,
  feet: readonly Point[],
  bodies: readonly BarBody[],
): ReapPath {
  const hand = reapPath(centre, feet, 1);
  const mirrored = reapPath(centre, feet, -1);
  return kept(mirrored, bodies) > kept(hand, bodies) + MIRROR_GAIN ? mirrored : hand;
}

/** The way the reap travels where it passes `angle` about its centre, on side `back`. */
function travelAt(angle: number, back: 1 | -1): Point {
  return { x: Math.sin(angle) * back, y: -Math.cos(angle) * back };
}

// --- The bite ---------------------------------------------------------------------------

/** Where the crescent meets a body: the rim point, its angle, how far it slid, and whether it cleared. */
export interface Meeting {
  readonly at: Point;
  readonly angle: number;
  readonly slid: number;
  readonly clear: boolean;
}

/** The rim point at `angle` round `chest`. */
function rimAt(chest: Point, angle: number): Point {
  return on(chest, RIM, angle);
}

/** Whether a bite at rim `angle` round `chest`, and its slit's inner end, clear every band. */
function biteClear(chest: Point, angle: number, bodies: readonly BarBody[]): boolean {
  const p = rimAt(chest, angle);
  return (
    !banded(p, bodies, MEET_REACH) &&
    !banded(step(p, along(p, chest), SLIT_TRY), bodies, SLIT_REACH)
  );
}

/**
 * Where a reap on side `back` travelling past `hit` from `centre` meets it:
 * the rim on the side it came from, turned down toward the feet, slid down
 * the rim in `SLIDE` steps both ways, only ever downward on screen, until it
 * and its slit clear; `clear` false when none does.
 */
export function meet(
  centre: Point,
  back: 1 | -1,
  hit: ImpactHit,
  bodies: readonly BarBody[],
): Meeting {
  const chest = chestAt(hit.at, hit.tall);
  const travel = travelAt(Math.atan2(hit.at.y - centre.y, hit.at.x - centre.x), back);
  const a1 = Math.atan2(-travel.y + 0.9, -travel.x);
  for (let index = 0; index <= SLIDES; index += 1) {
    for (const sign of [1, -1]) {
      const angle = a1 + sign * SLIDE * index;
      if (index > 0 && Math.sin(angle) < Math.sin(a1) - 0.01) continue;
      if (biteClear(chest, angle, bodies)) {
        return { at: rimAt(chest, angle), angle, slid: index * SLIDE, clear: true };
      }
    }
  }
  return { at: rimAt(chest, a1), angle: a1, slid: 0, clear: false };
}

/** The slit's points from a rim point `at` into the body's `chest`. */
function slitOf(at: Point, chest: Point): Point[] {
  const into = along(at, chest);
  const side = turn(into, Math.PI / 2);
  const points: Point[] = [];
  for (let index = 0; index <= 6; index += 1) {
    const k = index / 6;
    points.push(step(step(at, into, SLIT_IN * k), side, SLIT_BOW * Math.sin(Math.PI * k)));
  }
  return points;
}

// --- The strike's choice, once ----------------------------------------------------------

/** The crescent's bodies: every struck hit, the primary first; Crippling Victory's, those it crippled. */
export function crescentOf(frame: ImpactFrame, crippledOnly: boolean): ImpactHit[] {
  const hits = struck(frame);
  const crippled = hits.filter((hit) => hit.applied.includes("crippled"));
  const chosen = crippledOnly && crippled.length > 0 ? crippled : hits;
  const primary = chosen.find((hit) => hit.targeted);
  return primary === undefined ? chosen : [primary, ...chosen.filter((hit) => hit !== primary)];
}

/** A strike's side and its bites' rim angles by hit index, chosen on its first painted frame. */
interface KeptReap {
  readonly age: number;
  readonly back: 1 | -1;
  readonly angles: ReadonlyMap<number, number | undefined>;
}
/** How many strikes' choices are kept. */
const REAPS_KEPT = 128;
const reaps = new Map<string, KeptReap>();

/** Where a hit's reap seems to come from with the Dervish gone: the side it faces, a swing off. */
function centreFor(frame: ImpactFrame, hit: ImpactHit): Point {
  return frame.casterFeet ?? step(hit.at, hit.facing, SWING_REACH);
}

/**
 * The strike's side and bite angles: chosen once, on its first painted
 * frame, and kept for its life (#5652's rule), so a body moving through the
 * reap never flips it. A frame at the same age or earlier, or past its
 * life, is a fresh strike.
 */
function keptReap(frame: ImpactFrame, crescent: readonly ImpactHit[], key: string): KeptReap {
  const known = reaps.get(key);
  if (known !== undefined && frame.age > known.age && frame.age - known.age <= ROUND_SECONDS) {
    return known;
  }
  const bodies = bodiesOf(frame);
  const feet = frame.casterFeet;
  const back =
    feet === undefined
      ? 1
      : bestPath(
          feet,
          crescent.map((hit) => hit.at),
          bodies,
        ).back;
  const angles = new Map<number, number | undefined>();
  for (const hit of crescent) {
    const meeting = meet(centreFor(frame, hit), back, hit, bodies);
    angles.set(frame.hits.indexOf(hit), meeting.clear ? meeting.angle : undefined);
  }
  const chosen = { age: frame.age, back, angles };
  if (reaps.size >= REAPS_KEPT) {
    reaps.clear();
  }
  reaps.set(key, chosen);
  return chosen;
}

// --- The paint --------------------------------------------------------------------------

/** The reap's air strength at `age`: whole for `WHOLE`, then gone over `FADE`; whole under reduced motion. */
export function reapAlpha(age: number, reducedMotion: boolean): number {
  return reducedMotion ? 1 : 1 - clamp01((age - WHOLE) / FADE);
}

/** The round's strength at `age`: the study's 0.7 s, or whole until `AIR_CAP` with no fade under reduced motion. */
export function roundAlpha(age: number, reducedMotion: boolean): number {
  if (reducedMotion) {
    return age < AIR_CAP ? 1 : 0;
  }
  return 1 - clamp01((age - ROUND_SECONDS / 2) / (ROUND_SECONDS / 2));
}

/**
 * What a crescent is made of: steel; steel whose outer edge is Holy's light,
 * an enchantment paid for it (#6035); or light alone, with no weapon in it.
 */
type ReapMade = "steel" | "lit" | "light";

/** The crescent of light over `outer` and `lune`: the warm edge round it, and its outer edge white. */
function paintLightLune(
  painter: SignaturePainter,
  lune: Point[],
  outer: readonly Point[],
  alpha: number,
): void {
  painter.fillStyle(HOLY_LIGHT, 0.6 * alpha);
  painter.fillPoints(lune, true);
  painter.lineStyle(0.9, HOLY_EDGE, 0.85 * alpha);
  painter.strokePoints(lune, true);
  stroke(painter, outer, 1.1, HOLY_CORE, 0.95 * alpha);
}

/** The crescent, its ghosts, the sand off its tail and the blade at its tip, at `k` of its life; of light, the crescent alone. */
function paintReap(
  painter: SignaturePainter,
  path: ReapPath,
  bodies: readonly BarBody[],
  k: number,
  alpha: number,
  made: ReapMade,
): void {
  const { centre, back } = path;
  const r = (j: number): number => path.radii[j] ?? 0;
  const a = (j: number): number => path.angles[j] ?? 0;
  const kk = (j: number): number => path.ks[j] ?? 0;
  const clear = runs(path, bodies);
  const edges = (run: readonly number[]): { outer: Point[]; lune: Point[] } => {
    const outer = run.map((j) => on(centre, r(j) + halfWidth(kk(j)), a(j)));
    const inner = run.map((j) => on(centre, r(j) - halfWidth(kk(j)), a(j)));
    return { outer, lune: [...outer, ...inner.reverse()] };
  };
  if (made === "light") {
    for (const { outer, lune } of clear.map(edges)) {
      paintLightLune(painter, lune, outer, alpha);
    }
    return;
  }
  GHOSTS.forEach((off, index) => {
    for (const run of clear) {
      const ghost = run
        .map((j) => on(centre, r(j) + halfWidth(kk(j)) * GHOST_OUT, a(j) + back * off))
        .filter((p) => !banded(p, bodies, 0.5));
      if (ghost.length >= SHORTEST_RUN) {
        stroke(painter, ghost, 0.9, MOTION, (0.7 - 0.18 * index) * (1 - 0.6 * k) * alpha);
      }
    }
  });
  for (const run of clear) {
    for (const j of run) {
      const along = kk(j);
      if (along > 0.55 || j % 2 === 1) continue;
      const grain = on(centre, r(j) - halfWidth(along) - (1.2 + 2.4 * along), a(j) + back * 0.05);
      const size = 0.55 + 0.35 * (1 - along / 0.55);
      // Grown 0.8 past the grain's own edge, so no grain reaches a band.
      if (banded(grain, bodies, size + 0.8)) continue;
      painter.fillStyle(SAND_SHADE, 0.75 * alpha);
      painter.fillCircle(grain.x + 0.25, grain.y + 0.35, size);
      painter.fillStyle(SAND_GRAIN, 0.95 * alpha);
      painter.fillCircle(grain.x, grain.y, size);
    }
  }
  for (const { outer, lune } of clear.map(edges)) {
    painter.fillStyle(STEEL, 0.42 * alpha);
    painter.fillPoints(lune, true);
    painter.lineStyle(0.7, IRON, 0.75 * alpha);
    painter.strokePoints(lune, true);
    if (made === "lit") {
      stroke(painter, outer, 2.4, HOLY_EDGE, 0.8 * alpha);
      stroke(painter, outer, 1.6, HOLY_LIGHT, alpha);
    } else {
      stroke(painter, outer, 1.1, STEEL_EDGE, 0.95 * alpha);
    }
  }
  const last = path.points.length - 1;
  const tip = path.points[last];
  if (tip !== undefined) {
    const travel = travelAt(a(last), back);
    const outward = { x: Math.cos(a(last)), y: Math.sin(a(last)) };
    const blade: Point[] = [];
    for (let index = 0; index <= 6; index += 1) {
      const t = index / 6;
      blade.push(
        step(
          step(tip, travel, -BLADE_LONG * (1 - t)),
          outward,
          BLADE_HOOK * Math.sin(Math.PI * t * 0.9),
        ),
      );
    }
    if (blade.every((p) => !banded(p, bodies, 1.4))) {
      stroke(painter, blade, 2.8, IRON, alpha);
      stroke(painter, blade, 1.5, STEEL, alpha);
      stroke(painter, blade.slice(2), 0.55, STEEL_EDGE, 0.95 * alpha);
    }
  }
}

/** The slit at a bite: iron, dark in its depth, the lit lip over its first five sevenths. */
function paintSlit(painter: SignaturePainter, slit: readonly Point[], alpha: number): void {
  stroke(painter, slit, 2.4, IRON, alpha);
  stroke(painter, slit, 1.2, IRON_DARK, alpha);
  stroke(painter, slit.slice(0, 5), 0.55, STEEL_EDGE, 0.95 * alpha);
}

/** The round's three blades round `hit`'s feet, each left out whole where any point reaches a band. */
export function paintRound(
  painter: SignaturePainter,
  hit: ImpactHit,
  bodies: readonly BarBody[],
  alpha: number,
): void {
  const feet = { x: hit.at.x, y: hit.at.y + ROUND_DOWN };
  const rx = ROUND_OUT;
  const ry = rx * ROUND_FLAT;
  const at = (a: number, grow: number): Point => ({
    x: feet.x + Math.cos(a) * (rx + grow),
    y: feet.y + Math.sin(a) * (ry + grow * ROUND_FLAT),
  });
  for (let blade = 0; blade < 3; blade += 1) {
    const a0 = ROUND_START + (blade * 2 * Math.PI) / 3;
    const outer: Point[] = [];
    const inner: Point[] = [];
    for (let index = 0; index <= 10; index += 1) {
      const k = index / 10;
      const a = a0 + ROUND_SPAN * k;
      const thick = ROUND_THICK * Math.sin(Math.PI * Math.min(1, k * 1.1)) + 0.3;
      const hook = k > 0.75 ? ROUND_HOOK * ((k - 0.75) / 0.25) ** 1.5 : 0;
      outer.push(at(a, thick + hook));
      inner.push(at(a, -thick + hook * 0.6));
    }
    const shape = [...outer, ...inner.reverse()];
    if (shape.some((p) => banded(p, bodies, 0.4))) continue;
    painter.fillStyle(IRON, 0.95 * alpha);
    painter.fillPoints(shape, true);
    painter.lineStyle(0.8, IRON_DARK, alpha);
    painter.strokePoints(shape, true);
    stroke(painter, outer.slice(2), 0.8, STEEL_EDGE, 0.95 * alpha);
  }
}

/** The draw-in: three sand streams curling from the Dervish's front into its chest, and a faint wash there. */
export function paintDrawIn(
  painter: SignaturePainter,
  feet: Point,
  toward: Point,
  bodies: readonly BarBody[],
  alpha: number,
): void {
  const way = along(feet, toward);
  const chest = chestAt(feet, CASTER_TALL);
  const lifted = { x: chest.x, y: chest.y - DRAW_LIFT };
  if (!banded(lifted, bodies, DRAW_WASH)) {
    painter.fillStyle(SAND_GRAIN, 0.22 * alpha);
    painter.fillCircle(lifted.x, lifted.y, DRAW_WASH);
  }
  for (const angle of DRAW_TURNS) {
    const from = step(feet, turn(way, angle), DRAW_FROM);
    const bend = turn(way, angle + Math.PI / 2);
    for (let index = 0; index <= 8; index += 1) {
      const k = index / 8;
      if (k > DRAW_STOP) continue;
      const p = step(lerpPoint(from, lifted, k), bend, DRAW_CURL * Math.sin(Math.PI * k));
      const size = 1 - 0.6 * k;
      if (banded(p, bodies, size + 0.6)) continue;
      painter.fillStyle(SAND_SHADE, 0.7 * alpha);
      painter.fillCircle(p.x + 0.25, p.y + 0.35, size);
      painter.fillStyle(SAND_GRAIN, 0.95 * alpha);
      painter.fillCircle(p.x, p.y, size);
    }
  }
}

/** Whether A's glint at the hand clears every band: its star and its two motes. */
function glintClear(frame: ImpactFrame, bodies: readonly BarBody[]): boolean {
  const hand = frame.caster;
  const feet = frame.casterFeet;
  if (hand === undefined || feet === undefined) {
    return false;
  }
  const chest = chestAt(feet, CASTER_TALL);
  return (
    !banded(hand, bodies, 5) &&
    !banded(lerpPoint(hand, chest, 0.45), bodies, 1.5) &&
    !banded(lerpPoint(hand, chest, 0.75), bodies, 1.1)
  );
}

/** The release's travel at `age`: 0 at r+2, 1 at full spread (r+6); full spread under reduced motion. */
export function releaseTravel(age: number, reducedMotion: boolean): number {
  return reducedMotion ? 1 : clamp01(age / RELEASE_OUT);
}

/** One grain of the release: where it is, its radius, and its tail's far end, toward the body. */
export interface Grain {
  readonly at: Point;
  readonly radius: number;
  readonly tail: Point;
}

/**
 * The release's grains at travel `k`: `GRAINS` round `feet`, every other
 * one `RING_IN` in, turned a quarter step so none sits on the vertical.
 * A grain or its tail that would reach any band is left out; the rest stay.
 */
export function releaseGrains(feet: Point, bodies: readonly BarBody[], k: number): Grain[] {
  const out: Grain[] = [];
  const radius = GRAIN_FIRST - GRAIN_LOSS * k;
  for (let index = 0; index < GRAINS; index += 1) {
    const a = ((index + 0.25) * 2 * Math.PI) / GRAINS;
    const reach =
      ACTOR_RADIUS + RING_FROM + (RING_TO - RING_FROM) * k - (index % 2 === 1 ? RING_IN : 0);
    const at = on(feet, reach, a);
    const tail = on(feet, reach - TAIL, a);
    if (banded(at, bodies, radius + GRAIN_REACH) || banded(tail, bodies, TAIL_REACH)) continue;
    out.push({ at, radius, tail });
  }
  return out;
}

/** The release: each grain over its shade dot, a shade tail back toward the body. Matte: no glow, no wash. */
export function paintRelease(
  painter: SignaturePainter,
  feet: Point,
  bodies: readonly BarBody[],
  k: number,
  alpha: number,
): void {
  for (const grain of releaseGrains(feet, bodies, k)) {
    stroke(painter, [grain.tail, grain.at], 0.8, SAND_SHADE, 0.8 * alpha);
    painter.fillStyle(SAND_SHADE, 0.75 * alpha);
    painter.fillCircle(grain.at.x + 0.25, grain.at.y + 0.35, grain.radius);
    painter.fillStyle(SAND_GRAIN, 0.95 * alpha);
    painter.fillCircle(grain.at.x, grain.at.y, grain.radius);
  }
}

/** The strip's shape at rim `angle` round `chest`: the sliver's outer and inner edges, and the notch. */
export interface StripShape {
  readonly outer: readonly Point[];
  readonly inner: readonly Point[];
  readonly notch: readonly Point[];
}

function stripShape(chest: Point, angle: number): StripShape {
  const outer: Point[] = [];
  const inner: Point[] = [];
  const notch: Point[] = [];
  for (let index = 0; index <= 8; index += 1) {
    const k = index / 8;
    const b = angle - STRIP_HALF + 2 * STRIP_HALF * k;
    const thick = STRIP_THICK * Math.sin(Math.PI * k) + STRIP_THIN;
    const mid = ACTOR_RADIUS + STRIP_LIFT + STRIP_CURL * (Math.abs(k - 0.5) * 2) ** 2;
    outer.push(on(chest, mid + thick, b));
    inner.push(on(chest, mid - thick, b));
    notch.push(
      on(
        chest,
        ACTOR_RADIUS - NOTCH_IN,
        angle - STRIP_HALF * NOTCH_SPAN + 2 * STRIP_HALF * NOTCH_SPAN * k,
      ),
    );
  }
  return { outer, inner, notch };
}

/**
 * Where the strip sits on `hit`: its far rim from `from`, the upward lean
 * clamped as E's unstance, slid down the rim in `SLIDE` steps both ways,
 * only ever downward on screen, until the sliver and its notch clear every
 * band; undefined when none does.
 */
export function stripOf(
  from: Point,
  hit: ImpactHit,
  bodies: readonly BarBody[],
): StripShape | undefined {
  const chest = chestAt(hit.at, hit.tall);
  const away = throwOf(from, hit.at);
  const a1 = Math.atan2(away.y, away.x);
  for (let index = 0; index <= SLIDES; index += 1) {
    for (const sign of [1, -1]) {
      const angle = a1 + sign * SLIDE * index;
      if (index > 0 && Math.sin(angle) < Math.sin(a1) - 0.01) continue;
      const shape = stripShape(chest, angle);
      if (
        [...shape.outer, ...shape.inner, ...shape.notch].every(
          (p) => !banded(p, bodies, STRIP_REACH),
        )
      ) {
        return shape;
      }
    }
  }
  return undefined;
}

/** The strip: the dark notch on the rim, the steel sliver lifted off it, iron-outlined, lit outside. */
export function paintStrip(painter: SignaturePainter, shape: StripShape, alpha: number): void {
  stroke(painter, shape.notch, 1.4, IRON_DARK, 0.95 * alpha);
  const sliver = [...shape.outer, ...[...shape.inner].reverse()];
  painter.fillStyle(STEEL, 0.95 * alpha);
  painter.fillPoints(sliver, true);
  painter.lineStyle(0.7, IRON, alpha);
  painter.strokePoints(sliver, true);
  stroke(painter, shape.outer.slice(1, -1), 0.7, STEEL_EDGE, 0.95 * alpha);
}

/** The elite hairline's stretches: just inside the lit edge where the lune is thick enough, in its clear runs only. */
export function hairlineOf(path: ReapPath, bodies: readonly BarBody[]): Point[][] {
  return runs(path, bodies)
    .map((run) =>
      run
        .filter((j) => halfWidth(path.ks[j] ?? 0) > HAIR_THICK)
        .map((j) =>
          on(
            path.centre,
            (path.radii[j] ?? 0) + halfWidth(path.ks[j] ?? 0) - HAIR_IN,
            path.angles[j] ?? 0,
          ),
        )
        .filter((p) => !banded(p, bodies, HAIR_REACH)),
    )
    .filter((points) => points.length >= SHORTEST_RUN);
}

/** Where the second star sits past a bite at rim `angle` round `chest`: the renderer's star, `STAR_STEP` further out. */
export function secondStarAt(chest: Point, angle: number): Point {
  return on(chest, RIM + STAR_AT + STAR_STEP, angle);
}

// --- The impact -------------------------------------------------------------------------

/** What a reap pays off over the shared crescent and bites. */
export interface ReapPayoffs {
  /** The hits a round lies under. */
  readonly rounds?: (frame: ImpactFrame, crescent: readonly ImpactHit[]) => ImpactHit[];
  /** Only the struck hits holding `crippled` are on the crescent: Crippling Victory. */
  readonly crippledOnly?: true;
  /** Victorious Sweep's draw-in on the caster's `healed` hit. */
  readonly drawIn?: true;
  /** A's glint on the frame's `energy`. */
  readonly glint?: true;
  /** A's parry, clamped, on each `interrupted` hit. */
  readonly parry?: true;
  /** Board B's release on the frame's `casterRemoved`, and its opt-in for a spend with no hit. */
  readonly release?: true;
  readonly releaseAlone?: true;
  /** The elite hairline on the crescent: Wounding Strike, Reaper's Sweep. */
  readonly hairline?: true;
  /** The struck hits the strip is peeled off. */
  readonly strips?: (hit: ImpactHit) => boolean;
  /** The renderer's gold star again on each struck hit with `damage` 2: Twin Moon Sweep. */
  readonly secondStar?: true;
  /** K's fall at each struck hit with `knocked`: Reaper's Sweep. */
  readonly fall?: true;
  /** Whether the crescent's outer edge is Holy's light: Mystic Sweep, Aura Slicer (#6035). */
  readonly lit?: (frame: ImpactFrame) => boolean;
  /** The crescent is light, with no steel, sand or slit: Banishing Strike (#6035). */
  readonly light?: true;
}

/** The farthest the reap reaches from the Dervish's hand: its own body, the first foe at melee, the crescent's half-width. */
const CASTER_REACH = 2 * ACTOR_RADIUS + 40 + WIDE + 2;
/** How far past A's strike box a hit's round and the crescent through it reach. */
const HIT_GROW = ROUND_OUT + ROUND_THICK + ROUND_HOOK + WIDE + 1;

/** The reap's box round a hit's feet: A's strike, grown to hold its round and the crescent through it. */
function hitBounds(at: Point): Box {
  const box = strikeBounds(at.x, at.y);
  return {
    left: box.left - HIT_GROW,
    top: box.top - HIT_GROW,
    right: box.right + HIT_GROW,
    bottom: box.bottom + HIT_GROW,
  };
}

/** The reap's box round the Dervish's hand: the crescent's tail, the sand, the draw-in and the glint. */
function casterBounds(hand: Point): Box {
  return {
    left: hand.x - CASTER_REACH,
    top: hand.y - CASTER_REACH,
    right: hand.x + CASTER_REACH,
    bottom: hand.y + CASTER_REACH,
  };
}

/** The reap's impact: the crescent through every crescent body, a bite on each, and `payoffs` over them. */
export function reapImpact(payoffs: ReapPayoffs): ImpactArt {
  const crippledOnly = payoffs.crippledOnly === true;
  const madeOf = (frame: ImpactFrame): ReapMade => {
    if (payoffs.light === true) {
      return "light";
    }
    return payoffs.lit?.(frame) === true ? "lit" : "steel";
  };
  const knocked = (frame: ImpactFrame): ImpactHit[] =>
    payoffs.fall === true ? struck(frame).filter((hit) => hit.knocked) : [];
  return {
    life: (frame) => (knocked(frame).length > 0 ? FALL_SECONDS : ROUND_SECONDS),
    paintGround(painter, frame) {
      for (const hit of knocked(frame)) {
        paintClampedFall(painter, frame, hit.at, centreFor(frame, hit));
      }
      const alpha = roundAlpha(frame.age, frame.reducedMotion);
      if (payoffs.rounds === undefined || alpha <= 0) {
        return;
      }
      const bodies = bodiesOf(frame);
      for (const hit of payoffs.rounds(frame, crescentOf(frame, crippledOnly))) {
        paintRound(painter, hit, bodies, alpha);
      }
    },
    paintAir(painter, frame) {
      const alpha = reapAlpha(frame.age, frame.reducedMotion);
      const crescent = crescentOf(frame, crippledOnly);
      if (alpha <= 0) {
        return;
      }
      const bodies = bodiesOf(frame);
      const key = String(frame.seed);
      const chosen = crescent.length === 0 ? undefined : keptReap(frame, crescent, key);
      const feet = frame.casterFeet;
      if (payoffs.release === true && feet !== undefined && frame.casterRemoved.length > 0) {
        paintRelease(painter, feet, bodies, releaseTravel(frame.age, frame.reducedMotion), alpha);
      }
      if (chosen !== undefined && feet !== undefined) {
        const path = reapPath(
          feet,
          crescent.map((hit) => hit.at),
          chosen.back,
        );
        const k = frame.reducedMotion ? 0 : clamp01(frame.age / WHOLE);
        paintReap(painter, path, bodies, k, alpha, madeOf(frame));
        if (payoffs.hairline === true) {
          for (const hair of hairlineOf(path, bodies)) {
            stroke(painter, hair, 0.7, ELITE_GOLD, alpha);
          }
        }
      }
      for (const hit of crescent) {
        const angle = chosen?.angles.get(frame.hits.indexOf(hit));
        if (angle === undefined) continue;
        const chest = chestAt(hit.at, hit.tall);
        if (!biteClear(chest, angle, bodies)) continue;
        const at = rimAt(chest, angle);
        if (payoffs.light !== true) {
          paintSlit(painter, slitOf(at, chest), alpha);
        }
        if (hit.critical && !banded(at, bodies, CRIT_REACH)) {
          paintCritFlash(painter, at, CRIT_WEIGHT, alpha);
        }
        if (payoffs.secondStar === true && hit.damage === 2) {
          const second = secondStarAt(chest, angle);
          if (!banded(second, bodies, STAR_REACH)) {
            star(painter, second, STAR_RADIUS, ATTACK_STAR_COLOUR, alpha);
          }
        }
      }
      if (payoffs.strips !== undefined) {
        for (const hit of crescent.filter(payoffs.strips)) {
          const shape = stripOf(centreFor(frame, hit), hit, bodies);
          if (shape !== undefined) {
            paintStrip(painter, shape, alpha);
          }
        }
      }
      if (payoffs.parry === true) {
        for (const hit of frame.hits) {
          if (!hit.interrupted) continue;
          const placed = feintOf(frame, swingOf(frame, hit));
          if (placed !== undefined) {
            paintParry(painter, placed, alpha);
          }
        }
      }
      if (payoffs.glint === true && glintClear(frame, bodies)) {
        paintGlint(painter, frame);
      }
      const first = crescent[0];
      if (
        payoffs.drawIn === true &&
        feet !== undefined &&
        first !== undefined &&
        frame.hits.some((hit) => hit.healed > 0 && hit.damage === 0)
      ) {
        paintDrawIn(painter, feet, first.at, bodies, alpha);
      }
    },
    bounds: strikeBounds,
    casterBounds,
    hitBounds,
    ...(payoffs.releaseAlone === true ? { casterRemovedOnly: true } : {}),
  };
}

/** The plain reap, and the reap with one payoff, held to the over-body cap. */
function reapSignature(payoffs: ReapPayoffs = {}): SkillSignature {
  return capped({ impact: reapImpact(payoffs) });
}

/** Chilling Victory's rounds: under each hit the cold reached, `damage` 2 or more. */
const chilled = (frame: ImpactFrame): ImpactHit[] => frame.hits.filter((hit) => hit.damage >= 2);
/** Reap Impurities' rounds: under each hit it took a condition off, the splash's source. */
const cleansed = (frame: ImpactFrame): ImpactHit[] => frame.hits.filter((hit) => hit.removed >= 1);
/**
 * Crippling Victory's rounds: under each struck hit it did not cripple (a
 * splash), and each it crippled and splashed too; none when it crippled no one.
 */
const spared = (frame: ImpactFrame): ImpactHit[] => {
  const hits = struck(frame);
  if (!hits.some((hit) => hit.applied.includes("crippled"))) {
    return [];
  }
  return hits.filter((hit) => !hit.applied.includes("crippled") || hit.damage >= 2);
};

export const VICTORIOUS_SWEEP = reapSignature({ drawIn: true });
export const ZEALOUS_SWEEP = reapSignature({ glint: true });
export const CHILLING_VICTORY = reapSignature({ rounds: chilled });
export const CRIPPLING_SWEEP = reapSignature();
export const REAP_IMPURITIES = reapSignature({ rounds: cleansed });
export const CRIPPLING_VICTORY = reapSignature({ rounds: spared, crippledOnly: true });
export const LYSSAS_ASSAULT = reapSignature({ parry: true });
export const RADIANT_SCYTHE = reapSignature({ glint: true });
export const FARMERS_SCYTHE = reapSignature();

/** Pious Assault's rounds are Chilling Victory's: under each hit the splash added to, `damage` 2 or more. */
const splashed = chilled;
/** Irresistible Sweep's strip: off each struck hit it took a stance from, by the stance's category. */
const unstanced = (hit: ImpactHit): boolean => heldStance(hit.removedIds);
/** Rending Sweep's strip: off each struck hit it took an enchantment from. */
const unenchanted = (hit: ImpactHit): boolean => hit.removedEnchantments >= 1;

// Board B, the release (#5758): A's reap, the ring on a spend; the four that spend on a miss ring alone.
export const WOUNDING_STRIKE = reapSignature({ release: true, hairline: true });
export const EREMITES_ATTACK = reapSignature({ release: true });
export const REAPERS_SWEEP = reapSignature({ release: true, hairline: true, fall: true });
export const PIOUS_ASSAULT = reapSignature({ release: true, releaseAlone: true, rounds: splashed });
export const WEARYING_STRIKE = reapSignature({ release: true, releaseAlone: true });
export const IRRESISTIBLE_SWEEP = reapSignature({
  release: true,
  releaseAlone: true,
  strips: unstanced,
});
export const RENDING_SWEEP = reapSignature({ release: true, strips: unenchanted });
export const TWIN_MOON_SWEEP = reapSignature({
  release: true,
  releaseAlone: true,
  secondStar: true,
});

export const STEEL_SCYTHES_SIGNATURES: SignatureTable = {
  // Scythe Mastery board A, the reap (#5737)
  "dervish.victorious-sweep": VICTORIOUS_SWEEP,
  "dervish.zealous-sweep": ZEALOUS_SWEEP,
  "dervish.chilling-victory": CHILLING_VICTORY,
  "dervish.crippling-sweep": CRIPPLING_SWEEP,
  "dervish.reap-impurities": REAP_IMPURITIES,
  "dervish.crippling-victory": CRIPPLING_VICTORY,
  "dervish.lyssas-assault": LYSSAS_ASSAULT,
  "dervish.radiant-scythe": RADIANT_SCYTHE,
  "dervish.farmers-scythe": FARMERS_SCYTHE,
  // Scythe Mastery board B, the release (#5758)
  "dervish.wounding-strike": WOUNDING_STRIKE,
  "dervish.eremites-attack": EREMITES_ATTACK,
  "dervish.reapers-sweep": REAPERS_SWEEP,
  "dervish.pious-assault": PIOUS_ASSAULT,
  "dervish.wearying-strike": WEARYING_STRIKE,
  "dervish.irresistible-sweep": IRRESISTIBLE_SWEEP,
  "dervish.rending-sweep": RENDING_SWEEP,
  "dervish.twin-moon-sweep": TWIN_MOON_SWEEP,
};
