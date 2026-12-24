/**
 * Board H, Swordsmanship's bleeds (#5588, after
 * `docs/art/5273-steel-swords-study.md`). The sword's weight is what it
 * leaves on the body: one long thin stroke, and the marks it leaves on it.
 *
 * - **The slash**, once per struck hit: a faint lead-in from the Warrior's
 *   hand, then one thin lit stroke, 3.2 u at its widest, steel with an iron
 *   outline and a lit top line, level at chest height with a shallow
 *   downward bow, from r+9 before the near rim to r+13 past the far side,
 *   ending in a needle point. No fan, no hook, no blunt end. A's bite at 0.8
 *   on its line at the near rim, over the renderer's gold star; A's stamp at
 *   1 under the feet. A's gold hairline inside the blade on Crippling Slash.
 * - **The vein** (`applied` holding `bleeding`): the slash's line left on the
 *   body from the near rim to just past the centre, a thin red cut on the
 *   stain's dark line, its upper lip lit, three beads in the renderer's
 *   Bleeding coral and two drops letting go and falling straight down.
 *   Inside the disc, gone with A's beat; the renderer's drop then falls
 *   beside the feet on its own.
 * - **The hamstring** (Crippling Slash, `applied` holding `crippled`): the
 *   slash dropped to the knee; at the far rim the tendon parted, two short
 *   lit-ended iron strokes pried apart across the line; past the far side
 *   the tip runs down to the floor into one flat scuff, G's dust shade with
 *   D's tan along its top.
 * - **The turned blade** (Seeking Blade, `blocked`): the slash stopped on A's
 *   guard spark, level at chest height 20 u out on the near side, glancing
 *   off down and back and thinning out. No stamp, no bite.
 * - **The crit mark** (`hit.critical`): E's flash at the slash's bite.
 *
 * Board H2, the cash-ins and the leg cut (#5589): the same slash, with the
 * marks earlier boards own re-placed onto it, and no new one:
 *
 * - **The opener** (Gash, `applied` holding `deep-wound`): D's, unchanged in
 *   shape, colour and `openerAlpha`, laid along the slash's line inside the
 *   near rim where the vein would lie; beside a neighbour whose column its
 *   drops would reach, slid back along the line or laid the other way
 *   round. No vein: Gash lays no Bleeding.
 * - **The leg cut** (Hamstring, `applied` holding `crippled`): the hamstring
 *   above, on the plain blade.
 * - **The glint** (Knee Cutter, the frame's `energy`): A's at the Warrior's
 *   hand, held out of each struck body's column as board G holds it, and
 *   left out where it still reaches over any body's line (Warrior due north).
 * - **The ringing** (Quivering Blade, `applied` holding `dazed`): G's three
 *   slivers thrown off the slash's bite along it and a little up, at G's 0.15
 *   cap. `interrupted` is not read.
 *
 * The slash carries its own clamp, as F's smash: nothing reaches over a
 * body's r+8 line within its column. The lead-in from the hand is held out of
 * every column, so from due north it comes down beside the foe's bar and in
 * level from the side; a run-out that would reach the Warrior's own column or
 * a neighbour's is cut short; with the Warrior due south at melee range its
 * own column lies across the foe's knees, so the leg cut stays at the chest,
 * the tendon parts on that line and no scuff is laid. No amount drives a
 * look: the bonus damage, the adrenaline and the conditions' seconds are the
 * catalog's, and "not in a stance" is on no field.
 *
 * Board I1, the plain slashes (#5592, after
 * `docs/art/5273-steel-slashes-study.md`): Galrath Slash and Silverwing
 * Slash, Pure Strike and Jaizhenju Strike, Final Thrust and Standing Slash
 * draw only the clean cut, the slash above with A's bite and stamp and the
 * crit mark, and no vein: none lays a condition, so `applied` is not read.
 * Stance, "below half" and the bonus damage are on no field and are cut.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { DROP_COLOUR, DUST_COLOUR } from "./body-conditions.js";
import { capped, clamp01 } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import {
  BLOW_SECONDS,
  blowAlpha,
  FALL_SECONDS,
  floorAlpha,
  handBounds,
  paintWeight,
  parry,
  STAMP_SECONDS,
  strikeBounds,
  struck,
  swingOf,
} from "./steel-blows.js";
import { OPENER_BACK, OPENER_ON, openerAlpha, paintOpener } from "./steel-axe.js";
import { hold, type Band, type FramePayoff } from "./steel-hammers.js";
import { DUST_SHADE, paintRinging, smashGlint } from "./steel-smashes.js";
import { on, RIM_IN, RIM_OUT, TOP_FREE, UP } from "./steel-signets.js";
import { paintCritFlash, throwOf } from "./steel-sweeps.js";
import {
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  IRON,
  overBand,
  paintBite,
  paintSpark,
  STAIN,
  STEEL,
  STEEL_EDGE,
  step,
  stroke,
  turn,
  WOUND,
} from "./steel-vocab.js";

/** The lead-in's motion grey: the study's one new hex, under its iron underline. */
export const MOTION = 0x9aa3ad;

/** The slash: from r+9 before the near rim to r+13 past the far side, px. */
const BEFORE = ACTOR_RADIUS + 9;
const PAST = ACTOR_RADIUS + 13;
/** Its height: 3 u over the body's centre, or the knee, 8 u under it, px. */
export const CHEST_UP = 3;
export const KNEE_DOWN = 8;
/** Its shallow downward bow at the middle, px. */
const BOW = 1.4;
/** The leg cut's tip runs down this far past the far side, from this share of the slash on. */
const TIP_DOWN = 8;
const TIP_FROM = 0.72;
/** The blade, 3.2 u at its widest, there at this share of its length. */
export const BLADE_WIDE = 3.2;
const BLADE_PEAK = 0.3;
/** The turned blade's stroke, widest half way: thick to the guard, then thinning. */
const TURNED_PEAK = 0.5;
/** The blade's points, and the lead-in's. */
const BLADE_POINTS = 20;
const LEAD_POINTS = 14;
/** The lead-in's bend: this far back from the slash's entry, level with it, px. */
const LEAD_BACK = 12;
/** How far a line's half-width reaches round it, for the clamp, px. */
const LINE_REACH = 2;

/** A's bite on the slash, and where on the line it sits: in from the near rim, px. */
export const SLASH_BITE = 0.8;
const BITE_IN = 3;
/** E's crit mark: this far past the bite along the slash, at weight 1, px. */
export const MARK_PAST = 3;
/** E's crit flash's iron under-star, px: what reaches round the mark. */
export const MARK_REACH = 8;

/** The vein: from the near rim (r-1.5) to 2 u past the centre, px. */
const VEIN_IN = ACTOR_RADIUS - 1.5;
const VEIN_PAST = 2;
const VEIN_POINTS = 8;
/** Its three beads along it, of its length, their radius, and the drops off the inner two, px. */
const BEADS = [0.2, 0.5, 0.8] as const;
const BEAD = 1;
const DROP_FALL = [4.2, 5.8] as const;
const DROP_RADII = [0.9, 0.75] as const;
/** The low vein's drops fall shorter, so they stay inside the disc. */
const LOW_FALL = 0.55;
/** Where the drops start, of their fall, as they let go. */
const DROP_FROM = 0.35;

/** D's opener: how far its last thrown drop reaches on past its bottom (`paintCut`), and round its line, px. */
export const OPENER_DROPS = 4 + 2 * 3.5 + 1.4;
export const OPENER_REACH = 3;

/** The tendon: in from the far rim, its ends' spread across the line and along, px. */
const TENDON_IN = 4;
const TENDON_OUT = 4.2;
const TENDON_IN_END = 1.1;
const TENDON_ALONG = 1.8;

/** The scuff: its centre past the far side, under the centre, its half length and depth, px. */
const SCUFF_PAST = ACTOR_RADIUS + 12;
const SCUFF_UNDER = ACTOR_RADIUS + 2.5;
export const SCUFF_HALF = 8;
const SCUFF_DEEP = 1.8;
const SCUFF_POINTS = 10;

/** The guard spark, 20 u out on the near side, its radius, and its splinters' reach and turn, px. */
export const GUARD_OUT = ACTOR_RADIUS + 6;
const GUARD_SPARK = 6;
const SPLINTER = [5, 10] as const;
const SPLINTER_TURN = 0.8;
/** The glance off the guard: down and back by this turn, its points and step, px. */
const GLANCE_TURN = 1.15;
const GLANCE_POINTS = 7;
const GLANCE_STEP = 2;
const GLANCE_SAG = 0.12;

/** A row's slash: elite, whether it parts the hamstring, whether it turns on a guard. */
export interface Sword {
  readonly elite?: boolean;
  /** Crippling Slash: the slash low and the hamstring, when the hit's `applied` holds `crippled`. */
  readonly hamstrings?: boolean;
  /** Seeking Blade: the turned blade, when the hit is `blocked`. */
  readonly turns?: boolean;
}

/** The slash onto one hit, as drawn: its way, its height, its points and where its marks sit. */
export interface Cut {
  /** Which way the slash runs across the foe, -1 west, 1 east. */
  readonly way: number;
  /** The foe's centre: half its height over its feet. */
  readonly centre: Point;
  /** The line's height before its bow. */
  readonly y: number;
  /** Dropped to the knee: the hamstring's scuff with it. */
  readonly low: boolean;
  /** The tendon parted, on the low line or, from due south, the chest. */
  readonly parted: boolean;
  /** Stopped on a guard. */
  readonly turned: boolean;
  /** The blade's points, cut short of every column. */
  readonly blade: readonly Point[];
  /** The lead-in from the Warrior's hand, held out of every column; empty with the Warrior gone. */
  readonly lead: readonly Point[];
  /** A's bite, on the line at the near rim. */
  readonly bite: Point;
  /** The bodies the slash is held under. */
  readonly bands: readonly Band[];
}

/** Whether a mark of `reach` round `p` would lie over any of `bands`. */
export function overAny(p: Point, reach: number, bands: readonly Band[]): boolean {
  return bands.some((band) =>
    [-reach, reach].some((dx) => overBand({ x: p.x + dx, y: p.y - reach }, band)),
  );
}

/** The bow's drop at `k` of the slash, and the leg cut's run down to the floor. */
function bowAt(k: number, low: boolean): number {
  const run = low && k > TIP_FROM ? TIP_DOWN * ((k - TIP_FROM) / (1 - TIP_FROM)) ** 2 : 0;
  return BOW * Math.sin(Math.PI * k) + run;
}

/** The point on the slash's line at `x`, its bow included. */
function onLine(cut: Pick<Cut, "way" | "centre" | "y" | "low">, x: number): Point {
  const start = cut.centre.x - cut.way * BEFORE;
  const k = (cut.way * (x - start)) / (BEFORE + PAST);
  return { x, y: cut.y + bowAt(clamp01(k), cut.low) };
}

/**
 * The slash onto `hit`. It comes in from the side the Warrior stands on;
 * from due north or south, or with the Warrior gone, from the side the foe
 * faces (#5549), and runs out past the other.
 */
export function cutOf(frame: ImpactFrame, hit: ImpactHit, sword: Sword): Cut {
  const { from } = swingOf(frame, hit);
  const comes = Math.sign(from.x - hit.at.x) || Math.sign(hit.facing.x) || -1;
  const way = -comes;
  const centre = { x: hit.at.x, y: hit.at.y - hit.tall / 2 };
  const chest = chestAt(hit.at, hit.tall);
  // Each column is left toward the side the slash comes in from: the foe's
  // and a neighbour's toward the Warrior, the Warrior's toward the foe.
  const foe = { at: hit.at, tall: hit.tall, out: comes };
  const warrior =
    frame.casterFeet === undefined
      ? undefined
      : { at: frame.casterFeet, tall: CASTER_TALL, out: Math.sign(hit.at.x - from.x) || way };
  const neighbours = frame.hits
    .filter((other) => other !== hit)
    .map((other) => ({
      at: other.at,
      tall: other.tall,
      out: Math.sign(hit.at.x - other.at.x) || comes,
    }));
  // A foe standing in a body's column, as from due south, is over that line
  // already, and the slash lands on it there: then that column does not hold.
  const bands = [
    foe,
    ...[...(warrior === undefined ? [] : [warrior]), ...neighbours].filter(
      (band) => !overBand(chest, band),
    ),
  ];
  const parted = sword.hamstrings === true && hit.applied.includes("crippled");
  // The leg cut stays at the chest where another body's column lies across
  // the knee, as the Warrior's due south at melee range (study row 13).
  const knee = { x: hit.at.x, y: centre.y + KNEE_DOWN };
  const crossed = [...(warrior === undefined ? [] : [warrior]), ...neighbours];
  const low = parted && !overAny(knee, LINE_REACH, crossed);
  const y = low ? centre.y + KNEE_DOWN : centre.y - CHEST_UP;
  const turned = sword.turns === true && hit.blocked;
  const line = { way, centre, y, low };
  const start = centre.x - way * BEFORE;
  const full: Point[] = [];
  for (let index = 0; index <= BLADE_POINTS; index += 1) {
    full.push(onLine(line, start + way * (BEFORE + PAST) * (index / BLADE_POINTS)));
  }
  // The run-out stops short of every column it would reach, and so does the
  // heel, where a neighbour stands on the near side.
  const half = BLADE_POINTS / 2;
  let last = BLADE_POINTS;
  for (let index = half; index <= BLADE_POINTS; index += 1) {
    if (overAny(full[index] ?? centre, LINE_REACH, bands)) {
      last = index - 1;
      break;
    }
  }
  let first = 0;
  for (let index = half; index >= 0; index -= 1) {
    if (overAny(full[index] ?? centre, LINE_REACH, bands)) {
      first = index + 1;
      break;
    }
  }
  const blade = full.slice(first, last + 1);
  const bite = onLine(line, centre.x - way * (ACTOR_RADIUS - BITE_IN));
  const entry = blade[0];
  const lead =
    frame.caster === undefined || frame.casterFeet === undefined || entry === undefined
      ? []
      : leadOf(frame.caster, entry, way, bands);
  return { way, centre, y, low, parted, turned, blade, lead, bite, bands };
}

/**
 * The lead-in: the blade's travel from the Warrior's `hand` to the slash's
 * `entry`, arriving level, each point held out of every column, smoothed
 * once and held again, so it steps round a bar and never crosses a line.
 */
export function leadOf(hand: Point, entry: Point, way: number, bands: readonly Band[]): Point[] {
  const bend = { x: entry.x - way * LEAD_BACK, y: entry.y };
  const raw: Point[] = [];
  for (let index = 0; index <= LEAD_POINTS; index += 1) {
    const k = index / LEAD_POINTS;
    const q = 1 - k;
    raw.push({
      x: q * q * hand.x + 2 * q * k * bend.x + k * k * entry.x,
      y: q * q * hand.y + 2 * q * k * bend.y + k * k * entry.y,
    });
  }
  const held = raw.map((p) => hold(p, LINE_REACH, bands));
  return held.map((p, index) => {
    const before = held[index - 1];
    const after = held[index + 1];
    if (before === undefined || after === undefined) {
      return p;
    }
    const smooth = { x: (before.x + 2 * p.x + after.x) / 4, y: (before.y + 2 * p.y + after.y) / 4 };
    return hold(smooth, LINE_REACH, bands);
  });
}

/** The lead-in: three thirds, each fainter toward the hand, an iron underline under the motion grey. */
export function paintLead(painter: SignaturePainter, lead: readonly Point[], alpha: number): void {
  if (lead.length < 2) {
    return;
  }
  const third = Math.round(lead.length / 3);
  for (let index = 0; index < 3; index += 1) {
    const part = lead.slice(index * third, index === 2 ? lead.length : (index + 1) * third + 1);
    if (part.length < 2) {
      continue;
    }
    stroke(painter, part, 2, IRON, (0.18 + 0.12 * index) * alpha);
    stroke(painter, part, 1, MOTION, (0.3 + 0.2 * index) * alpha);
  }
}

/**
 * A blade along `points`: thin at the heel, `wide` (`BLADE_WIDE`) at `peak` of its
 * length, a needle at the end; steel, iron-outlined, its upper edge lit, A's
 * gold hairline inside it on an elite.
 */
export function paintBlade(
  painter: SignaturePainter,
  points: readonly Point[],
  peak: number,
  elite: boolean,
  alpha: number,
  wide = BLADE_WIDE,
): void {
  const last = points.length - 1;
  if (last < 1) {
    return;
  }
  const up = (index: number): Point => {
    const a = points[Math.max(index - 1, 0)] ?? points[0];
    const b = points[Math.min(index + 1, last)] ?? points[last];
    if (a === undefined || b === undefined) {
      return { x: 0, y: -1 };
    }
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const normal = { x: (b.y - a.y) / length, y: -(b.x - a.x) / length };
    return normal.y > 0 ? { x: -normal.x, y: -normal.y } : normal;
  };
  const width = (index: number): number => {
    const k = index / last;
    return k < peak ? wide * (0.3 + 0.7 * (k / peak)) : wide * ((1 - k) / (1 - peak)) ** 0.85;
  };
  const top = points.map((p, index) => step(p, up(index), width(index) / 2));
  const bottom = points.map((p, index) => step(p, up(index), -width(index) / 2));
  const outline = [...top, ...bottom.slice().reverse()];
  painter.fillStyle(STEEL, alpha);
  painter.fillPoints(outline, true);
  painter.lineStyle(0.8, IRON, alpha);
  painter.strokePoints(outline, true);
  const lit = top.slice(Math.round(last * 0.08), Math.round(last * 0.88));
  if (lit.length >= 2) {
    stroke(painter, lit, 0.8, STEEL_EDGE, alpha);
  }
  if (elite) {
    const hair = points
      .map((p, index) => step(p, up(index), width(index) * 0.05))
      .slice(Math.round(last * 0.12), Math.round(last * 0.8));
    if (hair.length >= 2) {
      stroke(painter, hair, 0.6, ELITE_GOLD, alpha);
    }
  }
}

/** The guard spark at `at`: A's six-point spark and three splinters thrown along the slash. */
function paintGuard(painter: SignaturePainter, at: Point, way: number, alpha: number): void {
  paintSpark(painter, at, GUARD_SPARK, alpha);
  for (let index = -1; index <= 1; index += 1) {
    const out = turn({ x: way, y: 0 }, index * SPLINTER_TURN);
    stroke(
      painter,
      [step(at, out, SPLINTER[0]), step(at, out, SPLINTER[1])],
      1,
      STEEL_EDGE,
      0.9 * alpha,
    );
  }
}

/**
 * The turned blade: the slash run to the guard spark, level at chest height
 * on the near side, and glancing off down and back toward the Warrior,
 * thinning out. A spark that would lie over a column is not drawn.
 */
function paintTurned(painter: SignaturePainter, cut: Cut, alpha: number): void {
  const spark = onLine(cut, cut.centre.x - cut.way * GUARD_OUT);
  const stop = cut.blade.findIndex((p) => cut.way * (p.x - spark.x) >= 0);
  const run = [...cut.blade.slice(0, stop < 0 ? cut.blade.length : stop), spark];
  const off = turn({ x: -cut.way, y: 0 }, -cut.way * GLANCE_TURN);
  const glance: Point[] = [];
  for (let index = 1; index <= GLANCE_POINTS; index += 1) {
    const p = step(step(spark, off, GLANCE_STEP * index), { x: 0, y: 1 }, GLANCE_SAG * index ** 2);
    if (overAny(p, LINE_REACH, cut.bands)) {
      break;
    }
    glance.push(p);
  }
  paintBlade(painter, [...run, ...glance], TURNED_PEAK, false, alpha);
  if (!overAny(spark, SPLINTER[1], cut.bands)) {
    paintGuard(painter, spark, cut.way, alpha);
  }
}

/** The tendon parted at the far rim: two short iron strokes, lit-ended, pried apart across the line. */
export function paintTendon(painter: SignaturePainter, cut: Cut, alpha: number): void {
  const knee = onLine(cut, cut.centre.x + cut.way * (ACTOR_RADIUS - TENDON_IN));
  for (const side of [-1, 1]) {
    const ends = [
      { x: knee.x, y: knee.y + side * TENDON_OUT },
      { x: knee.x + cut.way * TENDON_ALONG, y: knee.y + side * TENDON_IN_END },
    ];
    if (ends.some((p) => overAny(p, LINE_REACH, cut.bands))) {
      continue;
    }
    stroke(painter, ends, 2.4, IRON, alpha);
    stroke(painter, ends, 1.1, STEEL_EDGE, alpha);
  }
}

/** The scuff's lens: its upper and lower sides along the floor past the far side. */
function scuffOf(cut: Cut, feet: Point): { top: Point[]; bottom: Point[] } {
  const at = { x: feet.x + cut.way * SCUFF_PAST, y: cut.centre.y + SCUFF_UNDER };
  const top: Point[] = [];
  const bottom: Point[] = [];
  for (let index = 0; index <= SCUFF_POINTS; index += 1) {
    const k = index / SCUFF_POINTS;
    const x = at.x + cut.way * (k * 2 - 1) * SCUFF_HALF;
    const deep = Math.sin(Math.PI * k) * (0.6 + 0.4 * (1 - k));
    top.push({ x, y: at.y - SCUFF_DEEP * deep });
    bottom.push({ x, y: at.y + SCUFF_DEEP * deep * 0.8 });
  }
  return { top, bottom };
}

/**
 * The hamstring's scuff, on the floor where the leg cut's tip came down:
 * a flat dark lens with a tan top edge. None when the cut stayed at the
 * chest, nor where it would lie over a column.
 */
function paintScuff(painter: SignaturePainter, cut: Cut, feet: Point, alpha: number): void {
  const { top, bottom } = scuffOf(cut, feet);
  if (top.some((p) => overAny(p, 0, cut.bands))) {
    return;
  }
  painter.fillStyle(DUST_SHADE, alpha);
  painter.fillPoints([...top, ...bottom.slice().reverse()], true);
  stroke(painter, top.slice(1, SCUFF_POINTS - 1), 1.1, DUST_COLOUR, alpha);
}

/** A later board's payoff on one slashed hit, over its cut. */
export type SwordPayoff = (
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  cut: Cut,
  alpha: number,
) => void;

/** What a row adds on a slash: per slashed hit, per frame over the bodies, and per frame on the floor. */
export interface SwordPayoffs {
  readonly hit?: readonly SwordPayoff[];
  readonly frame?: readonly FramePayoff[];
  readonly ground?: readonly FramePayoff[];
}

/**
 * The vein, when the slash laid a Bleeding: its line on the body from the
 * near rim to just past the centre, the stain's dark line under a thin red
 * cut, its upper lip lit, three coral beads, and two drops letting go from
 * the inner beads and falling straight down, already below them under
 * reduced motion. On the low line the drops fall shorter.
 */
export const vein: SwordPayoff = (painter, frame, hit, cut, alpha) => {
  if (!hit.applied.includes("bleeding")) {
    return;
  }
  const from = cut.centre.x - cut.way * VEIN_IN;
  const to = cut.centre.x + cut.way * VEIN_PAST;
  const points: Point[] = [];
  for (let index = 0; index <= VEIN_POINTS; index += 1) {
    points.push(onLine(cut, from + (to - from) * (index / VEIN_POINTS)));
  }
  stroke(painter, points, 2.4, STAIN, 0.95 * alpha);
  stroke(painter, points, 1.1, WOUND, alpha);
  stroke(
    painter,
    points.slice(1, VEIN_POINTS - 1).map((p) => ({ x: p.x, y: p.y - 0.9 })),
    0.4,
    STEEL_EDGE,
    0.6 * alpha,
  );
  const flown = frame.reducedMotion
    ? 1
    : DROP_FROM + (1 - DROP_FROM) * clamp01(frame.age / BLOW_SECONDS);
  const fall = (cut.low ? LOW_FALL : 1) * flown;
  BEADS.forEach((k, index) => {
    const bead = points[Math.round(k * VEIN_POINTS)];
    if (bead === undefined) {
      return;
    }
    painter.fillStyle(DROP_COLOUR, alpha);
    painter.fillCircle(bead.x, bead.y, BEAD);
    const drop = DROP_FALL[index - 1];
    const radius = DROP_RADII[index - 1];
    if (drop === undefined || radius === undefined) {
      return;
    }
    const at = { x: bead.x, y: bead.y + drop * fall };
    if (at.y - radius > bead.y + 1.4) {
      stroke(
        painter,
        [
          { x: bead.x, y: bead.y + 0.8 },
          { x: at.x, y: at.y - 0.6 },
        ],
        0.5,
        WOUND,
        0.7 * alpha,
      );
    }
    painter.fillStyle(DROP_COLOUR, 0.95 * alpha);
    painter.fillCircle(at.x, at.y, radius);
  });
};

/** One slash landed on `hit`: the lead-in, the blade or the turned blade, the tendon, A's bite and E's mark. */
function paintCut(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  cut: Cut,
  sword: Sword,
  payoffs: readonly SwordPayoff[],
  alpha: number,
): void {
  paintLead(painter, cut.lead, alpha);
  if (cut.turned) {
    paintTurned(painter, cut, alpha);
  } else {
    paintBlade(painter, cut.blade, BLADE_PEAK, sword.elite === true, alpha);
  }
  for (const payoff of payoffs) {
    payoff(painter, frame, hit, cut, alpha);
  }
  if (cut.parted) {
    paintTendon(painter, cut, alpha);
  }
  const along = { x: cut.way, y: 0 };
  if (!cut.turned && !overAny(cut.bite, 4, cut.bands)) {
    paintBite(painter, cut.bite, step(cut.bite, along, -1), SLASH_BITE, alpha);
  }
  const mark = step(cut.bite, along, MARK_PAST);
  if (hit.critical && !overAny(mark, MARK_REACH, cut.bands)) {
    paintCritFlash(painter, mark, 1, alpha);
  }
}

/** A slash's whole impact: the slash, the bite, the stamp, the row's own marks and a later board's payoffs. */
export function swordImpact(sword: Sword, payoffs: SwordPayoffs): ImpactArt {
  return {
    life: (frame) => (frame.hits.some((hit) => hit.knocked) ? FALL_SECONDS : STAMP_SECONDS),
    paintGround(painter, frame) {
      const alpha = floorAlpha(frame.age, STAMP_SECONDS, frame.reducedMotion);
      for (const hit of struck(frame)) {
        const cut = cutOf(frame, hit, sword);
        // The turned blade did not land its weight.
        if (!cut.turned) {
          paintWeight(painter, frame, hit, 1);
        }
        if (cut.low && alpha > 0) {
          paintScuff(painter, cut, hit.at, alpha);
        }
      }
      for (const payoff of payoffs.ground ?? []) {
        payoff(painter, frame);
      }
    },
    paintAir(painter, frame) {
      const alpha = blowAlpha(frame.age, frame.reducedMotion);
      if (alpha > 0) {
        for (const hit of struck(frame)) {
          paintCut(painter, frame, hit, cutOf(frame, hit, sword), sword, payoffs.hit ?? [], alpha);
        }
      }
      for (const payoff of payoffs.frame ?? []) {
        payoff(painter, frame);
      }
    },
    bounds: strikeBounds,
    casterBounds: handBounds,
    hitBounds: (at) => strikeBounds(at.x, at.y),
  };
}

/** A slash's signature: its impact and a later board's payoffs, held to the over-body cap. */
export function swordSignature(sword: Sword, payoffs: SwordPayoffs = {}): SkillSignature {
  return capped({ impact: swordImpact(sword, payoffs) });
}

// --- Board H1, the slash, the vein, the turned blade and the hamstring --------------------

/** Sever Artery: the slash, and the vein when it laid a Bleeding. */
export const SEVER_ARTERY = swordSignature({}, { hit: [vein] });

/** Barbarous Slice: Sever Artery's slash and vein; in a stance no Bleeding goes on, and nothing says why. */
export const BARBAROUS_SLICE = swordSignature({}, { hit: [vein] });

/** Crippling Slash: the elite slash; dropped to the knee with the hamstring when it Crippled, the vein when it Bled. */
export const CRIPPLING_SLASH = swordSignature({ elite: true, hamstrings: true }, { hit: [vein] });

/** Seeking Blade: the slash; blocked, the turned blade with no stamp, and the vein when the block Bled. */
export const SEEKING_BLADE = swordSignature({ turns: true }, { hit: [vein] });

// --- Board H2, the cash-ins and the leg cut ----------------------------------------------

/** Where D's opener lies: its bite and the way its drops are thrown. */
interface OpenerAt {
  readonly bite: Point;
  readonly way: Point;
}

/**
 * Where D's opener lies on `cut`: its top where the vein would start inside
 * the near rim, its bottom just past the centre, its drops thrown on across
 * the body. Where they would reach a neighbour's column it slides back along
 * the line toward the near side, at most its own length; where that does not
 * clear, it lies the other way round on the same stretch of line, its drops
 * thrown back out past the near rim. None where neither clears.
 */
function openerOn(cut: Cut): OpenerAt | undefined {
  const on = { x: cut.way, y: 0 };
  const back = { x: -cut.way, y: 0 };
  const tries: OpenerAt[] = [];
  for (let slide = 0; slide <= OPENER_BACK; slide += 1) {
    tries.push({
      bite: onLine(cut, cut.centre.x - cut.way * (VEIN_IN - OPENER_BACK + slide)),
      way: on,
    });
  }
  for (let slide = 0; slide <= OPENER_BACK; slide += 1) {
    tries.push({
      bite: onLine(cut, cut.centre.x - cut.way * (VEIN_IN - OPENER_ON - slide)),
      way: back,
    });
  }
  return tries.find(({ bite, way }) =>
    [step(bite, way, -OPENER_BACK), step(bite, way, OPENER_ON + OPENER_DROPS)].every(
      (p) => !overAny(p, OPENER_REACH, cut.bands),
    ),
  );
}

/**
 * The opener, when the slash opened a Deep Wound: D's cut laid along the
 * slash's line from where the vein would start inside the near rim toward
 * the centre, at chest height, held and faded on D's own clock.
 */
export const swordOpener: FramePayoff = (painter, frame) => {
  const alpha = openerAlpha(frame.age, frame.reducedMotion);
  if (alpha <= 0) {
    return;
  }
  for (const hit of struck(frame)) {
    if (hit.applied.includes("deep-wound")) {
      const cut = cutOf(frame, hit, {});
      const at = openerOn(cut);
      if (at !== undefined) {
        paintOpener(painter, at.bite, at.way, alpha);
      }
    }
  }
};

/**
 * The ringing, when the slash Dazed the foe: G's three slivers thrown off the
 * slash's bite along it and up at G's cap, held out of the slash's columns.
 */
export const swordRinging: SwordPayoff = (painter, frame, hit, cut, alpha) => {
  if (hit.applied.includes("dazed")) {
    const way = throwOf(cut.bite, { x: cut.bite.x + cut.way, y: cut.bite.y - 1 });
    paintRinging(painter, frame, cut.bite, way, cut.bands, alpha);
  }
};

/**
 * Whether `paint` would lay any point over the r+8 line of `bodies`, within
 * its column: a painter that only looks, circles by their four extremes.
 */
function reachesOver(
  paint: (painter: SignaturePainter) => void,
  bodies: readonly { readonly at: Point; readonly tall: number }[],
): boolean {
  let over = false;
  const see = (points: readonly Point[]): void => {
    over ||= points.some((p) => bodies.some((body) => overBand(p, body)));
  };
  const round = (x: number, y: number, r: number): void => {
    see([
      { x: x - r, y },
      { x: x + r, y },
      { x, y: y - r },
      { x, y: y + r },
    ]);
  };
  paint({
    fillStyle: () => undefined,
    lineStyle: () => undefined,
    fillCircle: round,
    strokeCircle: round,
    fillPoints: (points) => {
      see(points);
    },
    strokePoints: (points) => {
      see(points);
    },
    fillTriangle: (x0, y0, x1, y1, x2, y2) => {
      see([
        { x: x0, y: y0 },
        { x: x1, y: y1 },
        { x: x2, y: y2 },
      ]);
    },
    lineBetween: (x0, y0, x1, y1) => {
      see([
        { x: x0, y: y0 },
        { x: x1, y: y1 },
      ]);
    },
  });
  return over;
}

/**
 * Knee Cutter's glint: A's, at the Warrior's hand as board G places it, left
 * out whole where any of it would reach over a body's r+8 line, the foe's,
 * a neighbour's or the Warrior's own, as with the Warrior due north (#5652);
 * the slash still reads.
 */
export const swordGlint: FramePayoff = (painter, frame) => {
  const bodies = [
    ...frame.hits.map((hit) => ({ at: hit.at, tall: hit.tall })),
    ...(frame.casterFeet === undefined ? [] : [{ at: frame.casterFeet, tall: CASTER_TALL }]),
  ];
  if (
    !reachesOver((probe) => {
      smashGlint(probe, frame);
    }, bodies)
  ) {
    smashGlint(painter, frame);
  }
};

/** Gash: the slash, and D's opener along it when it opened a Deep Wound. */
export const GASH = swordSignature({}, { frame: [swordOpener] });

/** Hamstring: the slash, dropped to the knee with the hamstring when it Crippled. */
export const HAMSTRING = swordSignature({ hamstrings: true });

/** Knee Cutter: the plain slash, and A's glint at the Warrior's hand when it took Energy back and it clears every line. */
export const KNEE_CUTTER = swordSignature({}, { frame: [swordGlint] });

/** Quivering Blade: the elite slash, and G's ringing off its bite when it Dazed the foe. */
export const QUIVERING_BLADE = swordSignature({ elite: true }, { hit: [swordRinging] });

// --- Board I1, the plain slashes --------------------------------------------------------

/**
 * Galrath Slash and Silverwing Slash: the clean cut, 1H1's slash with A's
 * bite and stamp and the crit mark, and no vein. The +32 is the float's.
 */
export const GALRATH_SLASH = swordSignature({});

/**
 * Pure Strike and Jaizhenju Strike: the clean cut. Unblockable out of a
 * stance is the server's; blocked, no hit and nothing of ours.
 */
export const PURE_STRIKE = swordSignature({});

/** Final Thrust: the clean cut, not a thrust; below half only the float differs. */
export const FINAL_THRUST = swordSignature({});

/** Standing Slash: the clean cut in a stance and out of one; the stance ring is the renderer's. */
export const STANDING_SLASH = swordSignature({});

// --- Board I2, the twin pass, the cut-short and the hundred blades ---------------------

/** The return: in at the far rim r+9 out, out past the near rim to r+11, 9 u under and over the slash's line, px. */
const RETURN_IN = ACTOR_RADIUS + 9;
const RETURN_OUT = ACTOR_RADIUS + 11;
const RETURN_RISE = 9;
/** Its stroke, 3 u at its widest, there at this share of its length. */
export const RETURN_WIDE = 3;
const RETURN_PEAK = 0.28;
/** Its bite, in from the far rim, px. */
const RETURN_BITE_IN = 3;

/** The splash cut: 14 u long through the near rim, 2 u in from it, at most 2.2 u wide, px. */
const SPLASH_HALF = 7;
const SPLASH_IN = 2;
export const SPLASH_WIDE = 2.2;
const SPLASH_PEAK = 0.35;
const SPLASH_POINTS = 10;
/** Its most off level, rad. */
export const SPLASH_TILT = 0.45;
/** Its heights tried in turn: the chest, the waist, the knee, under the foe's centre, px. */
export const SPLASH_DROPS = [-CHEST_UP, 4, KNEE_DOWN] as const;
/** How far in along its line it may slide: its needle still inside the disc, 1 u short of the far rim, px. */
const SPLASH_SLIDE = 2 * ACTOR_RADIUS - SPLASH_IN - SPLASH_HALF - 1;
/** How long a splash cut holds and fades, s. */
const SPLASH_SECONDS = BLOW_SECONDS;

/** The blade ring's six teeth, past the rim's free top by this much more, rad. */
const TEETH = 6;
const TEETH_CLEAR = 0.35;
/** A tooth's root either side of its angle, its point leaning on clockwise, its lit edge's start, rad. */
const ROOT_SPREAD = 0.16;
const TIP_LEAN = 0.34;
const EDGE_LEAN = 0.1;
/** The arrival: the teeth close in from this far outside the rim over this long, px and s. */
export const RING_OUT = 6;
export const RING_SECONDS = 0.3;

/** Where the return's line is at `k`, 0 at the far rim, 1 out toward the Warrior. */
function returnAt(cut: Cut, k: number): Point {
  const from = { x: cut.centre.x + cut.way * RETURN_IN, y: cut.y + RETURN_RISE };
  const to = { x: cut.centre.x - cut.way * RETURN_OUT, y: cut.y - RETURN_RISE };
  return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
}

/**
 * The return's points: from the far waist to the near shoulder, crossing the
 * slash a little past the centre, cut short of every column the slash is
 * held under, from the middle out both ways, as the slash is.
 */
function returnOf(cut: Cut): Point[] {
  const full: Point[] = [];
  for (let index = 0; index <= BLADE_POINTS; index += 1) {
    full.push(returnAt(cut, index / BLADE_POINTS));
  }
  const half = BLADE_POINTS / 2;
  let last = BLADE_POINTS;
  for (let index = half; index <= BLADE_POINTS; index += 1) {
    if (overAny(full[index] ?? cut.centre, LINE_REACH, cut.bands)) {
      last = index - 1;
      break;
    }
  }
  let first = 0;
  for (let index = half; index >= 0; index -= 1) {
    if (overAny(full[index] ?? cut.centre, LINE_REACH, cut.bands)) {
      first = index + 1;
      break;
    }
  }
  return full.slice(first, last + 1);
}

/**
 * The twin pass, when both strikes landed (`damage` 2): a second blade
 * crossing back through the body, 3 u at its widest, with A's bite at 0.8
 * at the far rim where it went in. One stamp, the slash's: one blow's weight.
 */
export const twinPass: SwordPayoff = (painter, _frame, hit, cut, alpha) => {
  if (hit.damage < 2 || cut.turned) {
    return;
  }
  paintBlade(painter, returnOf(cut), RETURN_PEAK, false, alpha, RETURN_WIDE);
  const bite = returnAt(
    cut,
    (RETURN_IN - (ACTOR_RADIUS - RETURN_BITE_IN)) / (RETURN_IN + RETURN_OUT),
  );
  if (!overAny(bite, 4, cut.bands)) {
    paintBite(painter, bite, step(bite, { x: cut.way, y: 0 }, 1), SLASH_BITE, alpha);
  }
};

/**
 * The cut-short, when the slash interrupted (`interrupted`): A's parry at the
 * foe's hand, the foe's blade knocked wide and ours across it, the slash
 * running on through. Left out whole where any of it would reach a line the
 * slash is held under.
 */
export const cutShort: SwordPayoff = (painter, frame, hit, cut) => {
  if (!hit.interrupted) {
    return;
  }
  const swing = swingOf(frame, hit);
  const draw = (into: SignaturePainter): void => {
    parry(into, frame, hit, swing);
  };
  if (!reachesOver(draw, cut.bands)) {
    draw(painter);
  }
};

/** The bodies a splash cut onto `hit` is held under: the Warrior and the other hits, but a column the foe's chest already lies in. */
function splashBands(frame: ImpactFrame, hit: ImpactHit, from: Point): Band[] {
  const chest = chestAt(hit.at, hit.tall);
  return [
    ...(frame.casterFeet === undefined ? [] : [{ at: from, tall: CASTER_TALL, out: 0 }]),
    ...frame.hits
      .filter((other) => other !== hit)
      .map((other) => ({ at: other.at, tall: other.tall, out: 0 })),
  ].filter((band) => !overBand(chest, band));
}

/**
 * The splash cut onto `hit`: 14 u through the near rim at the chest, aimed
 * from the Warrior but held within `SPLASH_TILT` of level, the needle inside
 * the disc; stepped down to the waist, then the knee, where its line would
 * cross a column. Where a neighbour's column still takes it, as with eight
 * foes round the Warrior, where the far one's bar stands over the Warrior,
 * it slides in along its line, the needle kept inside the disc; where the aim
 * still lifts it into a column, as from the Warrior's own side up close, it
 * lies level. None where nothing clears.
 * With the Warrior gone, aimed from the side the foe faces.
 */
export function splashOf(frame: ImpactFrame, hit: ImpactHit): Point[] {
  return splashPlaced(frame, hit, LINE_REACH, (mid, along) => {
    const points: Point[] = [];
    for (let index = 0; index <= SPLASH_POINTS; index += 1) {
      points.push(step(mid, along, -SPLASH_HALF + (2 * SPLASH_HALF * index) / SPLASH_POINTS));
    }
    return points;
  });
}

/**
 * The splash cut's placement, for any cut `shape` lays round `mid` along
 * `along` (Deflect Arrows' kinked cut too, #5601): the first tilt, slide and
 * drop at which no point of the shape comes within `reach` of a column;
 * none where nothing clears.
 */
export function splashPlaced(
  frame: ImpactFrame,
  hit: ImpactHit,
  reach: number,
  shape: (mid: Point, along: Point) => Point[],
): Point[] {
  const { from } = swingOf(frame, hit);
  const way = -(Math.sign(from.x - hit.at.x) || Math.sign(hit.facing.x) || -1);
  const aimed = Math.max(
    -SPLASH_TILT,
    Math.min(SPLASH_TILT, Math.atan2(hit.at.y - from.y, Math.abs(hit.at.x - from.x))),
  );
  const centre = { x: hit.at.x, y: hit.at.y - hit.tall / 2 };
  const bands = splashBands(frame, hit, from);
  for (const tilt of aimed === 0 ? [0] : [aimed, 0]) {
    const along = { x: way * Math.cos(tilt), y: Math.sin(tilt) };
    for (let slide = 0; slide <= SPLASH_SLIDE; slide += 1) {
      for (const drop of SPLASH_DROPS) {
        const rim = { x: centre.x - way * (ACTOR_RADIUS - SPLASH_IN), y: centre.y + drop };
        const points = shape(step(rim, along, slide), along);
        if (!points.some((p) => overAny(p, reach, bands))) {
          return points;
        }
      }
    }
  }
  return [];
}

/**
 * Hundred Blades' splash, its own message: one splash cut per struck hit,
 * no lead-in, no bite, no stamp, no crit mark, light enough to repeat every
 * swing. The use's own hit on the Warrior struck nothing and draws nothing.
 */
const SPLASH: ImpactArt = {
  life: () => SPLASH_SECONDS,
  paintGround() {
    // No stamp: it repeats every swing for 15 s.
  },
  paintAir(painter, frame) {
    const alpha = blowAlpha(frame.age, frame.reducedMotion);
    if (alpha <= 0) {
      return;
    }
    for (const hit of struck(frame)) {
      paintBlade(painter, splashOf(frame, hit), SPLASH_PEAK, false, alpha, SPLASH_WIDE);
    }
  },
  bounds: strikeBounds,
  casterBounds: handBounds,
  hitBounds: (at) => strikeBounds(at.x, at.y),
};

/** The teeth's angles: spread round the rim from past its free top on one side to the other. */
function toothAngles(): number[] {
  const from = UP + TOP_FREE + TEETH_CLEAR;
  const to = UP + 2 * Math.PI - TOP_FREE - TEETH_CLEAR;
  return Array.from({ length: TEETH }, (_, index) => from + ((to - from) * index) / (TEETH - 1));
}

/** One tooth at `a`: its root on the rim band's inner edge, its point leaning clockwise round the rim, lit along its outer edge. */
function paintTooth(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  a: number,
  out: number,
  alpha: number,
): void {
  const inner = frame.radius - RIM_IN + out;
  const outer = frame.radius - RIM_OUT + out;
  const tip = on(frame.at, outer, a + TIP_LEAN);
  const edge = on(frame.at, outer - 0.4, a + EDGE_LEAN);
  const points = [
    on(frame.at, inner, a - ROOT_SPREAD),
    edge,
    tip,
    on(frame.at, inner, a + ROOT_SPREAD),
  ];
  painter.fillStyle(STEEL, alpha);
  painter.fillPoints(points, true);
  painter.lineStyle(0.7, IRON, alpha);
  painter.strokePoints(points, true);
  stroke(painter, [edge, tip], 0.6, STEEL_EDGE, alpha);
}

/**
 * The blade ring, Hundred Blades worn: six steel teeth on the Warrior's rim
 * inside C's band, the top left free, not tied to facing. They close in from
 * `RING_OUT` outside the rim over `RING_SECONDS` from `startedAt`, as C's
 * setting ring is timed; in place under reduced motion or with no
 * `startedAt`. No end beat: the ring goes with the status.
 */
export const BLADE_RING: OnBodyArt = {
  paintUnder() {
    // Nothing on the floor.
  },
  paintOver(painter, frame) {
    const k =
      frame.reducedMotion || frame.startedAt === null
        ? 1
        : clamp01((frame.clock - frame.startedAt) / RING_SECONDS);
    for (const a of toothAngles()) {
      paintTooth(painter, frame, a, RING_OUT * (1 - k), 0.35 + 0.65 * k);
    }
  },
  bounds(x, y, _tall, radius) {
    const reach = radius + RING_OUT + 1;
    return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
  },
};

/** Steelfang Slash: the clean cut, on a standing foe and a fallen one; "knocked down" is on no field. */
export const STEELFANG_SLASH = swordSignature({});

/** Dragon Slash: the elite clean cut, A's gold hairline its only tell; the +34 never makes it heavier. */
export const DRAGON_SLASH = swordSignature({ elite: true });

/** Savage Slash: the clean cut, and A's parry at the foe's hand when it cut an action short. */
export const SAVAGE_SLASH = swordSignature({}, { hit: [cutShort] });

/** Sun and Moon Slash: the clean cut, and the twin pass's X when both strikes landed. */
export const SUN_AND_MOON_SLASH = swordSignature({}, { hit: [twinPass] });

/** Hundred Blades: the blade ring worn, and a splash cut on each foe its splash struck. */
export const HUNDRED_BLADES = capped({ onBody: BLADE_RING, impact: SPLASH });

export const STEEL_SWORDS_SIGNATURES: SignatureTable = {
  // Swordsmanship: the slash, the vein, the turned blade and the hamstring (#5588).
  "warrior.sever-artery": SEVER_ARTERY,
  "warrior.barbarous-slice": BARBAROUS_SLICE,
  "warrior.crippling-slash": CRIPPLING_SLASH,
  "warrior.seeking-blade": SEEKING_BLADE,
  // Swordsmanship: the cash-ins and the leg cut (#5589).
  "warrior.gash": GASH,
  "warrior.hamstring": HAMSTRING,
  "warrior.knee-cutter": KNEE_CUTTER,
  "warrior.quivering-blade": QUIVERING_BLADE,
  // Swordsmanship: the plain slashes (#5592).
  "warrior.galrath-slash": GALRATH_SLASH,
  "warrior.silverwing-slash": GALRATH_SLASH,
  "warrior.pure-strike": PURE_STRIKE,
  "warrior.jaizhenju-strike": PURE_STRIKE,
  "warrior.final-thrust": FINAL_THRUST,
  "warrior.standing-slash": STANDING_SLASH,
  // Swordsmanship: the twin pass, the cut-short and the hundred blades (#5593).
  "warrior.steelfang-slash": STEELFANG_SLASH,
  "warrior.dragon-slash": DRAGON_SLASH,
  "warrior.savage-slash": SAVAGE_SLASH,
  "warrior.sun-and-moon-slash": SUN_AND_MOON_SLASH,
  "warrior.hundred-blades": HUNDRED_BLADES,
};
