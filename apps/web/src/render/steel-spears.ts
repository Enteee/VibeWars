import { AREA_NEARBY } from "@vibewars/game-core";
import { PALE as AIR_PALE } from "./air-statuses.js";
import { GLOW as AIR_GLOW } from "./air-strikes.js";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { STANCE_BAND_OFFSET } from "./body-rings.js";
import { PARAGON_TONES } from "./character/definitions/paragon.js";
import { PALE as FLAME_TIP } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import { HOLY_CORE, HOLY_EDGE, HOLY_LIGHT } from "./holy-strikes.js";
import { SPRITE_HEAD } from "./projectiles.js";
import { AIR_CAP, capped, clamp01, easeOut } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  ProjectileArt,
  ProjectileFrame,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import {
  ahead,
  type Arrow,
  BRAND_FLAME,
  HANDOVER_SECONDS,
  paintBrand,
  PLAIN,
  side,
  unit,
} from "./steel-arrows.js";
import { OPENER, openerAlpha } from "./steel-axe.js";
import { struck } from "./steel-blows.js";
import { inBands } from "./steel-daggers.js";
import { daze, HAND_AT, pinMarks, pinned } from "./steel-interrupts.js";
import { heldStance, MARK_UNDER, paintBreaker, paintCritFlash, throwOf } from "./steel-sweeps.js";
import {
  type BarBody,
  COLUMN,
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  IRON,
  IRON_DARK,
  lineY,
  LOW_DROP,
  paintCut,
  star,
  STEEL,
  step,
  stroke,
  WOUND,
} from "./steel-vocab.js";
import { callBounds, paintCall } from "./steel-volleys.js";
import { ellipse } from "./water-strikes.js";

/**
 * The steel spears (#5734, Paragon slice 1A of #5273): Spear Mastery board
 * A, from `docs/art/5273-steel-spears-study.md`. A spear lands once, hard,
 * at range, and leaves a spear's wound. The renderer's bare spear head stays
 * in flight; ours draws the javelin's shaft behind it and a heavy gold-spined
 * smear under both. At the land: two heavy chips thrown back, an iron dot at
 * the entry and a short thick spear standing in the body, then the wound in
 * its condition's colours (the tear, the low land, D's opener across the
 * flight, E's crit flash), handing over to the renderer's cue.
 *
 * Nothing keys on an amount, and nothing reaches a body's r+8 line in its
 * column: what would is cut, never moved. The release has no art: an attack
 * has no cast. Under reduced motion the land is the house's still flash at
 * full reach, and the flight a still round the sprite.
 *
 * Board B, the throws (#5756, slice 1B), from
 * `docs/art/5273-steel-throws-study.md`: the rider rides A's bite. Each adds
 * one thing keyed on one real field of the hit, or on the skill for a flight:
 * the element on the blade and the smear's edges, never on the gold spine;
 * the long smear and its call; the entry spark, the brand, the daze, the
 * breaker, the spear pin and the holy splash. Where the field is empty the
 * look is A's, plain.
 */

/** The Paragon's own colours, `PARAGON_TONES` converted once: no new hex. */
const tone = (hex: string): number => Number.parseInt(hex.slice(1), 16);
export const PARAGON_GOLD = tone(PARAGON_TONES.accent);
export const PARAGON_WOOD = tone(PARAGON_TONES.wood);
export const PARAGON_BRONZE = tone(PARAGON_TONES.cloth);
export const PARAGON_CREAM = tone(PARAGON_TONES.lining);

/** The head, u: from the head point back to its neck, where the shaft starts. */
const HEAD = 9;
/** The shaft behind the head in flight, u, and its width. */
export const SHAFT = 30;
const SHAFT_WIDE = 1.9;
/** The smear: 38 u times the spear's 700 u/s over the longbow's 880, and its half width at the head. */
export const SMEAR = Math.round((38 * 700) / 880);
const SMEAR_HALF = 4.4;
/** Mighty Throw's smear: three times as long, u, as its spear flies three times as fast. */
export const LONG_SMEAR = 3 * SMEAR;
/** The element's lines along the smear's two long edges, u wide, and how far back they run, of its length. */
const EDGE_WIDE = 1.2;
const EDGE_BACK = 0.5;
/**
 * The sprite's head, read off `public/icons/projectile/spear.svg`: its notch,
 * its waist and its tip, u ahead of the frame's centre, and how far inside its
 * outline the marks on it stop.
 */
const NOTCH_AT = 4;
const WAIST_AT = 7;
const TIP_AT = 15;
const HEAD_INSET = 1;
/** The element's half width at the blade's waist, u: the steel shows past it. */
const BLADE_HALF = 2.1;
/** How long a piece of a clipped stroke or smear is, u. */
const CLIP_PIECE = 1;
/** The standing spear: how much shows, its width, the least that may show, and how far in it starts, u. */
export const SHOWING = 22;
export const STAND_WIDE = 2.4;
export const SHOWING_LEAST = 10;
const STAND_IN = 1.5;
/** How far a standing spear's point is grown when tried against the bands, u. */
const STAND_REACH = 1.5;
/** The butt's bronze cap, u long. */
const BUTT = 2.4;
/** A's chest point: this far in from the rim toward the thrower, and up the screen, u. */
const ENTRY_IN = 3;
const ENTRY_UP = 3;
/** The chips: from and to how far out of the entry, at what turn off the way back, rad. */
const CHIP_FROM = 3;
const CHIP_TO = 8.5;
const CHIP_TURN = 0.5;
const CHIP_LEAST = 1;
const CHIP_REACH = 1;
/** The entry's iron dot, u across. */
export const DOT = 2;
/** The tear: back and on from the entry along the flight, u. */
const TEAR_BACK = 3.2;
const TEAR_ON = 2.8;
/** The opener across the flight: its half gape and how far back its middle sits, u. */
const OPENER_HALF = 5;
const OPENER_BACK = 1.2;
/** The bite: whole, then faded, s; the tear's handover, whole, then faded with the bite. */
export const BITE_WHOLE = 0.35;
const BITE_FADE = AIR_CAP - BITE_WHOLE;
export const TEAR_WHOLE = 0.4;
const TEAR_FADE = AIR_CAP - TEAR_WHOLE;

/** The entry spark: five sparks, their spread, from and to how far out, every other one further, and its star, u. */
const SPARKS = 5;
const SPARK_SPREAD = 0.42;
const SPARK_FROM = 3.2;
const SPARK_TO = 6;
const SPARK_FURTHER = 2.5;
const SPARK_STAR = 3;
/** How much wider the star's glow is, u. */
const SPARK_GLOW = 0.8;
/** How far a brand, a daze and a pin reach round their middle, u, when tried against the bands. */
const BRAND_REACH = 5;
const DAZE_REACH = 4;
const PIN_REACH = 9;
/** The spoke: how far off each chest it stops, u. */
const SPOKE_OFF = ACTOR_RADIUS / 2;
/** The holy feet: the flash's half width, its flattening, and how high the middle tick stands, u. */
const FEET_HALF = 7;
const FEET_FLAT = 0.36;
const FEET_TICK = 7;

/** What a spear adds over its bite, on one struck hit, where it entered. */
export type SpearPayoff = (painter: SignaturePainter, frame: ImpactFrame, land: SpearLand) => void;

// --- The clip ---------------------------------------------------------------------------

/** Those of `bodies` whose band the box round `a` and `b`, grown by `grown`, could meet: none, for most of a flight. */
function bandsNear(a: Point, b: Point, grown: number, bodies: readonly BarBody[]): BarBody[] {
  const left = Math.min(a.x, b.x) - grown;
  const right = Math.max(a.x, b.x) + grown;
  const top = Math.min(a.y, b.y) - grown;
  return bodies.filter(
    (body) => left <= body.at.x + COLUMN && right >= body.at.x - COLUMN && top < lineY(body),
  );
}

/** The stroke `a` to `b`, its pieces whose points (grown by `reach`) lie in a band left out. */
function clippedLine(
  painter: SignaturePainter,
  a: Point,
  b: Point,
  bodies: readonly BarBody[],
  reach: number,
  width: number,
  colour: number,
  alpha: number,
): void {
  const near = bandsNear(a, b, reach, bodies);
  if (near.length === 0) {
    stroke(painter, [a, b], width, colour, alpha);
    return;
  }
  const pieces = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / CLIP_PIECE));
  let run: Point[] = [];
  const flush = (): void => {
    if (run.length > 1) {
      stroke(painter, run, width, colour, alpha);
    }
    run = [];
  };
  for (let index = 0; index <= pieces; index += 1) {
    const k = index / pieces;
    const p = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    if (inBands(p, near, reach)) {
      flush();
    } else {
      run.push(p);
    }
  }
  flush();
}

// --- The flight -------------------------------------------------------------------------

/** The two bodies a shot implies (decision 2): the thrower at `from`, the target at `to`. */
export function shotBodies(frame: ProjectileFrame): BarBody[] {
  return [
    { at: frame.from, tall: CASTER_TALL },
    { at: frame.to, tall: CASTER_TALL },
  ];
}

/** An element on a spear: its colour on the blade and on the smear's edges. */
interface Element {
  readonly blade: number;
  readonly edge: number;
}
const LIGHTNING: Element = { blade: AIR_PALE, edge: AIR_GLOW };
const FLAME: Element = { blade: BRAND_FLAME, edge: FLAME_TIP };

/** How a spear flies: the elite hairline, the element on it, and whether it is thrown long. */
export interface SpearShot {
  readonly elite: boolean;
  readonly element?: Element;
  /** Mighty Throw's: the long smear and the call ahead. */
  readonly long?: boolean;
}

/**
 * The smear behind the head's neck: a tapered steel streak `reach` u back,
 * an iron hairline on its lower edge, its spine gold for the first two
 * thirds, the elite's hairline on its top edge, the element's lines on both.
 * Drawn in slices along its length, a slice with a corner in a band left out: cut, not shortened.
 */
function paintSmear(
  painter: SignaturePainter,
  back: Point,
  way: Point,
  reach: number,
  { elite, element }: SpearShot,
  bodies: readonly BarBody[],
): void {
  const across = side(way);
  const halfAt = (k: number): number =>
    SMEAR_HALF * (k <= 0.5 ? 1 - 0.8 * k : 0.6 * (1 - (k - 0.5) / 0.5));
  const end = ahead(back, way, -reach);
  const near = bandsNear(back, end, SMEAR_HALF, bodies);
  // Clear of every band, its two straight tapers are enough.
  const slices = near.length === 0 ? 2 : Math.max(1, Math.ceil(reach / CLIP_PIECE));
  painter.fillStyle(STEEL, 0.36);
  for (let index = 0; index < slices; index += 1) {
    const k0 = index / slices;
    const k1 = (index + 1) / slices;
    const front = ahead(back, way, -reach * k0);
    const rear = ahead(back, way, -reach * k1);
    const corners = [
      ahead(front, across, halfAt(k0)),
      ahead(rear, across, halfAt(k1)),
      ahead(rear, across, -halfAt(k1)),
      ahead(front, across, -halfAt(k0)),
    ];
    if (!corners.some((p) => inBands(p, near))) {
      painter.fillPoints(corners, true);
    }
  }
  clippedLine(
    painter,
    ahead(back, across, SMEAR_HALF * 0.9),
    ahead(end, across, 0.4),
    bodies,
    0,
    0.9,
    IRON,
    0.55,
  );
  const third = ahead(back, way, -reach * 0.33);
  clippedLine(painter, back, third, bodies, 0, 1.3, PARAGON_GOLD, 0.95);
  clippedLine(painter, third, ahead(back, way, -reach * 0.66), bodies, 0, 1, PARAGON_GOLD, 0.45);
  if (elite) {
    const top = ahead(ahead(back, way, -reach * 0.5), across, -SMEAR_HALF * 0.4);
    clippedLine(
      painter,
      ahead(back, across, -SMEAR_HALF * 0.8),
      top,
      bodies,
      0,
      0.7,
      ELITE_GOLD,
      0.95,
    );
  }
  if (element !== undefined) {
    const middle = ahead(back, way, -reach * EDGE_BACK);
    for (const sign of [-1, 1]) {
      clippedLine(
        painter,
        ahead(back, across, sign * SMEAR_HALF * 0.95),
        ahead(middle, across, sign * SMEAR_HALF * 0.55),
        bodies,
        0,
        EDGE_WIDE,
        element.edge,
        0.85,
      );
    }
  }
}

/** The element on the blade, tip to waist; left out where it would reach a band. */
function paintBlade(
  painter: SignaturePainter,
  at: Point,
  way: Point,
  colour: number,
  bodies: readonly BarBody[],
): void {
  const across = side(way);
  const waist = ahead(at, way, WAIST_AT);
  const blade = [
    ahead(at, way, TIP_AT - HEAD_INSET),
    ahead(waist, across, -BLADE_HALF),
    ahead(waist, across, BLADE_HALF),
  ];
  if (blade.some((p) => inBands(p, bodies))) {
    return;
  }
  painter.fillStyle(colour, 0.9);
  painter.fillPoints(blade, true);
}

/**
 * A spear's shaft from `neck` back along `way`, `long` u: iron outline, the
 * figure's wood, a cream line on its lit side, a bronze binding at the neck
 * when `bind` and a bronze butt; the elite's hairline along its top. Every
 * stroke clipped by `bodies`' bands.
 */
function paintShaft(
  painter: SignaturePainter,
  neck: Point,
  way: Point,
  long: number,
  wide: number,
  look: { readonly bind: boolean; readonly elite: boolean; readonly alpha: number },
  bodies: readonly BarBody[],
): void {
  const across = side(way);
  const tail = ahead(neck, way, -long);
  const { alpha } = look;
  const line = (a: Point, b: Point, width: number, colour: number, strength: number): void => {
    clippedLine(painter, a, b, bodies, 0, width, colour, strength * alpha);
  };
  line(tail, neck, wide + 1.4, IRON, 1);
  line(tail, neck, wide, PARAGON_WOOD, 1);
  line(
    ahead(tail, across, -wide * 0.28),
    ahead(neck, across, -wide * 0.28),
    0.5,
    PARAGON_CREAM,
    0.9,
  );
  if (look.bind) {
    line(
      ahead(neck, way, -0.6),
      ahead(neck, way, -Math.min(3.6, long)),
      wide + 0.8,
      PARAGON_BRONZE,
      1,
    );
  }
  line(tail, ahead(tail, way, Math.min(BUTT, long)), wide + 0.8, PARAGON_BRONZE, 1);
  if (look.elite) {
    line(ahead(tail, across, -wide * 0.7), ahead(neck, across, -wide * 0.7), 0.6, ELITE_GOLD, 0.95);
  }
}

/**
 * The flight round the renderer's head: the smear under the javelin's
 * shaft, all drawn back from the head point and never behind where the shot
 * left. What sits on the head itself is `paintSpearHead`'s.
 */
export function paintSpearFlight(
  painter: SignaturePainter,
  frame: ProjectileFrame,
  look: SpearShot,
): void {
  const way = { x: Math.cos(frame.heading), y: Math.sin(frame.heading) };
  const point = ahead(frame.at, way, SPRITE_HEAD.spear.along);
  const flown = Math.hypot(point.x - frame.from.x, point.y - frame.from.y);
  const bodies = shotBodies(frame);
  const neck = ahead(point, way, -HEAD);
  const smear = Math.min(look.long === true ? LONG_SMEAR : SMEAR, flown - HEAD - 1);
  if (smear > 0) {
    paintSmear(painter, ahead(point, way, -HEAD - 1), way, smear, look, bodies);
  }
  const shaft = Math.min(SHAFT, flown - HEAD);
  if (shaft > 0) {
    paintShaft(
      painter,
      neck,
      way,
      shaft,
      SHAFT_WIDE,
      { bind: true, elite: look.elite, alpha: 1 },
      bodies,
    );
  }
  if (look.long === true) {
    paintCall(painter, frame, (a, b, width, colour, alpha) => {
      clippedLine(painter, a, b, bodies, 0, width, colour, alpha);
    });
  }
}

/** Paints what sits on the sprite's head, over it (#5756): the element on the blade and the gold spine. */
export function paintSpearHead(
  painter: SignaturePainter,
  frame: ProjectileFrame,
  look: SpearShot,
): void {
  const way = { x: Math.cos(frame.heading), y: Math.sin(frame.heading) };
  const bodies = shotBodies(frame);
  if (look.element !== undefined) {
    paintBlade(painter, frame.at, way, look.element.blade, bodies);
  }
  clippedLine(
    painter,
    ahead(frame.at, way, NOTCH_AT + HEAD_INSET),
    ahead(frame.at, way, TIP_AT - HEAD_INSET),
    bodies,
    0,
    0.9,
    PARAGON_GOLD,
    1,
  );
}

function flight(look: SpearShot): ProjectileArt {
  return {
    paintGround() {
      // The shot's ground line is the renderer's.
    },
    paintAir(painter, frame) {
      paintSpearFlight(painter, frame, look);
    },
    paintOver(painter, frame) {
      paintSpearHead(painter, frame, look);
    },
    ...(look.long === true && { bounds: callBounds }),
  };
}

// --- The land ---------------------------------------------------------------------------

/** Where a spear met a struck body: the line of flight, the entry, and the bodies whose bars it stays under. */
export interface SpearLand {
  readonly hit: ImpactHit;
  readonly way: Point;
  readonly entry: Point;
  readonly bodies: readonly BarBody[];
}

/** The line of flight onto `hit`: from the hand to its chest, or against the way it faces with the thrower gone. */
function wayOnto(frame: ImpactFrame, hit: ImpactHit): Point {
  if (frame.caster === undefined) {
    return unit(-hit.facing.x, -hit.facing.y);
  }
  const chest = chestAt(hit.at, hit.tall);
  return unit(chest.x - frame.caster.x, chest.y - frame.caster.y);
}

/** A hit's line, chosen on the strike's first painted frame, and that frame's age. */
interface KeptWay {
  readonly age: number;
  readonly way: Point;
}
/** How many hits' lines a painter keeps, by strike and hit. */
const WAYS_KEPT = 128;
/**
 * The kept lines by painter. Each scene paints through its own, and its
 * strike seeds restart with it, so one scene's strike never meets the line
 * another scene kept under the same seed.
 */
const waysByPainter = new WeakMap<SignaturePainter, Map<string, KeptWay>>();

/**
 * The line onto `hit`, chosen once on the strike's first frame `painter`
 * paints and kept for its life (decision 7). A frame of the same strike at
 * the same age or earlier, or past its life, is a fresh strike and chooses
 * again.
 */
export function keptWay(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): Point {
  let ways = waysByPainter.get(painter);
  if (ways === undefined) {
    ways = new Map();
    waysByPainter.set(painter, ways);
  }
  const key = `${String(frame.seed)}:${String(frame.hits.indexOf(hit))}`;
  const kept = ways.get(key);
  if (kept !== undefined && frame.age > kept.age && frame.age - kept.age <= AIR_CAP) {
    return kept.way;
  }
  const way = wayOnto(frame, hit);
  if (ways.size >= WAYS_KEPT) {
    ways.clear();
  }
  ways.set(key, { age: frame.age, way });
  return way;
}

/** A's chest point on `hit` toward the thrower along `way`, or `LOW_DROP` down the screen for the legs. */
export function entryOf(hit: ImpactHit, way: Point, low: boolean): Point {
  const chest = chestAt(hit.at, hit.tall);
  const rim = ahead(chest, way, -(ACTOR_RADIUS - ENTRY_IN));
  return { x: rim.x, y: rim.y - ENTRY_UP + (low ? LOW_DROP : 0) };
}

/**
 * How much of the standing spear may show out of `entry` back along `way`:
 * walked out in 1 u steps to `SHOWING`, stopping before the step whose
 * point (grown 1.5 u) lies in any band; 0 when less than `SHOWING_LEAST`.
 */
export function standLength(entry: Point, way: Point, bodies: readonly BarBody[]): number {
  let long = 0;
  for (let index = 1; index <= SHOWING; index += 1) {
    if (inBands(ahead(entry, way, -index), bodies, STAND_REACH)) {
      break;
    }
    long = index;
  }
  return long < SHOWING_LEAST ? 0 : long;
}

/** The bite's strength at `age`: whole, then faded by `AIR_CAP`; whole under reduced motion. */
export function biteAlpha(age: number, reducedMotion: boolean): number {
  return reducedMotion ? 1 : 1 - clamp01((age - BITE_WHOLE) / BITE_FADE);
}

/** The tear's strength at `age`: whole for its handover, then faded with the bite. */
function tearAlpha(age: number, reducedMotion: boolean): number {
  return reducedMotion ? 1 : 1 - clamp01((age - TEAR_WHOLE) / TEAR_FADE);
}

/** The two chips thrown back out of the entry, each stopped at a band and left out when under 1 u. */
function paintChips(painter: SignaturePainter, land: SpearLand, alpha: number): void {
  const back = Math.atan2(-land.way.y, -land.way.x);
  for (const sign of [-1, 1]) {
    const angle = back + sign * CHIP_TURN;
    const out = { x: Math.cos(angle), y: Math.sin(angle) };
    const from = step(land.entry, out, CHIP_FROM);
    if (inBands(from, land.bodies, CHIP_REACH)) {
      continue;
    }
    let reach = 0;
    for (let at = CHIP_FROM + CLIP_PIECE / 2; at <= CHIP_TO; at += CLIP_PIECE / 2) {
      if (inBands(step(land.entry, out, at), land.bodies, CHIP_REACH)) {
        break;
      }
      reach = at - CHIP_FROM;
    }
    if (reach < CHIP_LEAST) {
      continue;
    }
    const chip = [from, step(from, out, reach)];
    stroke(painter, chip, 3, IRON, 0.95 * alpha);
    stroke(painter, chip, 1.4, STEEL, alpha);
  }
}

/** The standing spear out of the entry, as long as the bands let it show; none when cut. */
function paintStanding(
  painter: SignaturePainter,
  land: SpearLand,
  elite: boolean,
  alpha: number,
): void {
  const long = standLength(land.entry, land.way, land.bodies);
  if (long <= 0) {
    return;
  }
  const neck = ahead(land.entry, land.way, STAND_IN);
  paintShaft(
    painter,
    neck,
    land.way,
    long + STAND_IN,
    STAND_WIDE,
    { bind: false, elite, alpha },
    land.bodies,
  );
}

/** The tear: the entry dot drawn out to a 6 u slit along the flight, wound-red at its core. */
function paintTear(painter: SignaturePainter, land: SpearLand, alpha: number): void {
  const a = ahead(land.entry, land.way, -TEAR_BACK);
  const b = ahead(land.entry, land.way, TEAR_ON);
  if (inBands(a, land.bodies, 1.3) || inBands(b, land.bodies, 1.3)) {
    return;
  }
  stroke(painter, [a, b], 2.6, IRON_DARK, alpha);
  stroke(painter, [ahead(a, land.way, 0.8), ahead(b, land.way, -0.8)], 1, WOUND, alpha);
}

/** The entry's 2 u iron dot; left out where it would reach a band. */
function paintDot(painter: SignaturePainter, land: SpearLand, alpha: number): void {
  if (inBands(land.entry, land.bodies, DOT)) {
    return;
  }
  painter.fillStyle(IRON_DARK, alpha);
  painter.fillCircle(land.entry.x, land.entry.y, DOT);
}

/** Where `paintCut`'s `index`th drop falls past the cut's bottom, along `way`, set off along `across`. */
function dropAt(bottom: Point, across: Point, way: Point, index: number): Point {
  return step(step(bottom, way, 4 + index * 3.5), across, (index - 1) * 1.5);
}

/** How far a drop is grown when tried against the bands, u: its largest disc. */
const DROP_REACH = 1.4;

/**
 * The spear opener when it opened a Deep Wound: D's opener turned across the
 * flight through the entry, its drops falling down the screen. Left out where
 * the cut reaches a band; a drop that would is left out, and those after it.
 */
export const spearOpener: SpearPayoff = (painter, frame, land) => {
  const alpha = openerAlpha(frame.age, frame.reducedMotion);
  if (!land.hit.applied.includes("deep-wound") || alpha <= 0) {
    return;
  }
  const across = side(land.way);
  const one = ahead(land.entry, across, -OPENER_HALF);
  const other = ahead(land.entry, across, OPENER_HALF);
  const [top, bottom] = one.y <= other.y ? [one, other] : [other, one];
  const mid = ahead(land.entry, land.way, -OPENER_BACK);
  if ([top, mid, bottom].some((p) => inBands(p, land.bodies, OPENER.stain / 2))) {
    return;
  }
  const lips = { x: -land.way.x, y: -land.way.y };
  const fall = { x: 0, y: 1 };
  let drops = 0;
  while (
    drops < OPENER.drops &&
    !inBands(dropAt(bottom, lips, fall, drops), land.bodies, DROP_REACH)
  ) {
    drops += 1;
  }
  paintCut(painter, [top, mid, bottom], lips, fall, { ...OPENER, drops }, alpha);
};

/** The tear in place of the dot, on Barbed Spear's hit when it set it Bleeding. */
const tearPayoff = (land: SpearLand): boolean => land.hit.applied.includes("bleeding");

/** E's crit flash at the entry on a critted hit, weight 1; left out where its under-star would reach a band. */
function paintCrit(painter: SignaturePainter, frame: ImpactFrame, land: SpearLand): void {
  const alpha = biteAlpha(frame.age, frame.reducedMotion);
  if (!land.hit.critical || alpha <= 0 || inBands(land.entry, land.bodies, MARK_UNDER)) {
    return;
  }
  paintCritFlash(painter, land.entry, 1, alpha);
}

// --- The riders (#5756) ------------------------------------------------------------------

/** How far a payoff is through its handover at `frame`; whole under reduced motion, `undefined` once over. */
function handover(
  frame: ImpactFrame,
): { readonly out: number; readonly alpha: number } | undefined {
  if (frame.reducedMotion) {
    return { out: 1, alpha: 1 };
  }
  const t = clamp01(frame.age / HANDOVER_SECONDS);
  return t >= 1 ? undefined : { out: easeOut(t), alpha: 1 - t * t };
}

/** The entry spark, lightning's land: five short sparks thrown back out of the entry, and a pale star on its dot. */
const entrySpark: SpearPayoff = (painter, frame, { entry, way, bodies }) => {
  const beat = handover(frame);
  if (beat === undefined) {
    return;
  }
  const { out, alpha } = beat;
  const back = Math.atan2(-way.y, -way.x);
  for (let index = 0; index < SPARKS; index += 1) {
    const angle = back + (index - (SPARKS - 1) / 2) * SPARK_SPREAD;
    const dir = { x: Math.cos(angle), y: Math.sin(angle) };
    const reach = SPARK_TO + (index % 2) * SPARK_FURTHER - SPARK_FROM;
    const spark = [step(entry, dir, SPARK_FROM), step(entry, dir, SPARK_FROM + reach * out)];
    if (spark.some((p) => inBands(p, bodies, 1))) {
      continue;
    }
    stroke(painter, spark, 1.6, AIR_GLOW, 0.6 * alpha);
    stroke(painter, spark, 0.7, AIR_PALE, alpha);
  }
  if (!inBands(entry, bodies, SPARK_STAR + SPARK_GLOW)) {
    star(painter, entry, SPARK_STAR + SPARK_GLOW, AIR_GLOW, 0.9 * alpha, 4);
    star(painter, entry, SPARK_STAR, AIR_PALE, alpha, 4);
  }
};

/** The brand on a hit it set Burning: Ranger A's three tongues at the entry. */
const brandPayoff: SpearPayoff = (painter, frame, { hit, entry, bodies }) => {
  const t = frame.reducedMotion ? 0.25 : clamp01(frame.age / HANDOVER_SECONDS);
  if (!hit.burned || t >= 1 || inBands(entry, bodies, BRAND_REACH)) {
    return;
  }
  paintBrand(painter, entry, lineY(hit), t);
};

/** The daze on a hit it Dazed: Ranger B's three stars, from the entry to the head. */
const dazePayoff: SpearPayoff = (painter, frame, { hit, entry, bodies }) => {
  const head = { x: hit.at.x, y: hit.at.y - hit.tall };
  const ends = [
    entry,
    { x: head.x - DAZE_REACH, y: head.y },
    { x: head.x + DAZE_REACH, y: head.y },
  ];
  if (!hit.applied.includes("dazed") || ends.some((p) => inBands(p, bodies, DAZE_REACH))) {
    return;
  }
  daze(painter, frame, hit, lineY(hit), entry);
};

/** The breaker on a hit it took a stance off: Warrior E's three arcs, thrown off along the flight. */
const breakerPayoff: SpearPayoff = (painter, frame, { hit, way, bodies }) => {
  if (!heldStance(hit.removedIds)) {
    return;
  }
  paintBreaker(
    painter,
    frame,
    hit.at,
    ACTOR_RADIUS + STANCE_BAND_OFFSET,
    throwOf(ahead(hit.at, way, -1), hit.at),
    biteAlpha(frame.age, frame.reducedMotion),
    bodies,
  );
};

/** The arrow Ranger B's hand is asked for: the plain one, for its size. */
const PIN_ARROW: Arrow = { ...PLAIN, id: "paragon.disrupting-throw" };

/**
 * Where the spear pin stands: Ranger B's hand on `hit`, found along the line
 * kept for the strike's life rather than from the thrower's hand now.
 */
export function pinPlace(frame: ImpactFrame, { hit, way }: SpearLand): ReturnType<typeof pinned> {
  const middle = { x: hit.at.x, y: hit.at.y - hit.tall * HAND_AT };
  return pinned({ ...frame, caster: ahead(middle, way, -SMEAR) }, hit, PIN_ARROW);
}

/** The spear pin: Ranger B's pin at the near hand, A's standing spear through it in place of the arrow. */
function paintSpearPin(
  painter: SignaturePainter,
  frame: ImpactFrame,
  land: SpearLand,
  elite: boolean,
  alpha: number,
): void {
  const place = pinPlace(frame, land);
  const atHand = { ...land, way: place.way, entry: place.hand };
  paintStanding(painter, atHand, elite, alpha);
  paintDot(painter, atHand, alpha);
  if (!inBands(place.hand, land.bodies, PIN_REACH)) {
    pinMarks(painter, frame, place);
  }
}

/** The spoke: a steel hairline over iron from the target's chest to a splashed foe's, cut at every band. */
function paintSpoke(
  painter: SignaturePainter,
  target: ImpactHit,
  hit: ImpactHit,
  bodies: readonly BarBody[],
  alpha: number,
): void {
  const from = chestAt(target.at, target.tall);
  const to = chestAt(hit.at, hit.tall);
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  if (long <= 2 * SPOKE_OFF) {
    return;
  }
  const way = unit(to.x - from.x, to.y - from.y);
  const a = ahead(from, way, SPOKE_OFF);
  const b = ahead(to, way, -SPOKE_OFF);
  clippedLine(painter, a, b, bodies, 0, 1.6, IRON, 0.5 * alpha);
  clippedLine(painter, a, b, bodies, 0, 0.6, STEEL, 0.9 * alpha);
}

/**
 * The holy feet: a low flash at a splashed foe's feet, Holy's light in its
 * warm edge round a white core, and three ticks that stop under the body's
 * middle. Never a ray, never the Paragon's gold.
 */
function paintHolyFeet(
  painter: SignaturePainter,
  feet: Point,
  bodies: readonly BarBody[],
  beat: { readonly out: number; readonly alpha: number },
): void {
  const { out, alpha } = beat;
  const half = FEET_HALF * (0.6 + 0.4 * out);
  const ring = ellipse(feet, half, FEET_FLAT);
  if (!ring.some((p) => inBands(p, bodies))) {
    painter.fillStyle(HOLY_LIGHT, 0.55 * alpha);
    painter.fillPoints(ring, true);
    painter.lineStyle(0.9, HOLY_EDGE, alpha);
    painter.strokePoints(ring, true);
    painter.fillStyle(HOLY_CORE, 0.95 * alpha);
    painter.fillPoints(ellipse(feet, half * 0.45, FEET_FLAT), true);
  }
  for (const index of [-1, 0, 1]) {
    const foot = { x: feet.x + index * half * 0.5, y: feet.y - half * FEET_FLAT * 0.3 };
    const top = { x: foot.x, y: feet.y - FEET_TICK * (index === 0 ? 1 : 0.7) * out };
    clippedLine(painter, foot, top, bodies, 0, 1.5, HOLY_EDGE, 0.7 * alpha);
    clippedLine(painter, foot, top, bodies, 0, 0.7, HOLY_CORE, alpha);
  }
}

/**
 * Holy Spear's splash: a spoke from the struck target to each other struck
 * hit and the holy feet under it. With no target struck there is no centre
 * to guess: the feet alone.
 */
function paintHolySplash(painter: SignaturePainter, frame: ImpactFrame): void {
  const beat = handover(frame);
  if (beat === undefined) {
    return;
  }
  const hits = struck(frame);
  const target = hits.find((hit) => hit.targeted);
  const splashed = hits.filter((hit) => !hit.targeted);
  const bodies = hitBands(frame);
  if (target !== undefined) {
    for (const hit of splashed) {
      paintSpoke(painter, target, hit, bodies, beat.alpha);
    }
  }
  for (const hit of splashed) {
    paintHolyFeet(painter, hit.at, bodies, beat);
  }
}

/**
 * The bands every mark at a hit stays under: the hits' own, each with its
 * `tall`. The thrower's is left out: nothing of the land is drawn at the
 * hand, and its band, open upward, would blank the foe's chest whenever the
 * Paragon stands due south.
 */
export function hitBands(frame: ImpactFrame): BarBody[] {
  return frame.hits.map((hit) => ({ at: hit.at, tall: hit.tall }));
}

/** The land on `hit`, its line kept for the strike's life by `painter`; low when `low` says so. */
export function landOf(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  low: boolean,
): SpearLand {
  const way = keptWay(painter, frame, hit);
  return { hit, way, entry: entryOf(hit, way, low), bodies: hitBands(frame) };
}

/** A spear skill's look: its flight, the payoffs under and over its bite, E's crit flash, the low land and the tear. */
export interface SpearLook extends SpearShot {
  readonly payoff?: SpearPayoff;
  /** The payoff over the standing spear and its dot: board B's riders. */
  readonly rider?: SpearPayoff;
  readonly crit: boolean;
  /** Whether the bite leaves no standing spear: Spear Swipe's, swung at arm's length. */
  readonly noStand?: true;
  /** Whether an interrupt pins the hand in place of the bite: Disrupting Throw's. */
  readonly pins?: true;
  /** Whether the hit lands low: Maiming Spear's when it set it Crippled. */
  readonly low?: (hit: ImpactHit) => boolean;
  /** Whether the tear takes the dot's place: Barbed Spear's when it set it Bleeding. */
  readonly tear?: (land: SpearLand) => boolean;
}

/**
 * Paints the bite on each of `hits`, every struck one unless told: the chips,
 * the payoff, the standing spear, the dot or the tear, the crit flash, the
 * rider; the spear pin alone where it pins.
 */
export function paintSpearLand(
  painter: SignaturePainter,
  frame: ImpactFrame,
  look: SpearLook,
  hits: readonly ImpactHit[] = struck(frame),
): void {
  const alpha = biteAlpha(frame.age, frame.reducedMotion);
  if (alpha <= 0) {
    return;
  }
  for (const hit of hits) {
    const land = landOf(painter, frame, hit, look.low?.(hit) ?? false);
    if (look.pins === true && hit.interrupted) {
      paintSpearPin(painter, frame, land, look.elite, alpha);
      continue;
    }
    paintChips(painter, land, alpha);
    look.payoff?.(painter, frame, land);
    if (look.noStand !== true) {
      paintStanding(painter, land, look.elite, alpha);
    }
    if (look.tear?.(land) === true) {
      paintTear(painter, land, tearAlpha(frame.age, frame.reducedMotion));
    } else {
      paintDot(painter, land, alpha);
    }
    if (look.crit) {
      paintCrit(painter, frame, land);
    }
    look.rider?.(painter, frame, land);
  }
}

/** How far a spear's land reaches from a body's feet across, u: the rim, the standing spear and its butt, the opener. */
const LAND_WIDE = ACTOR_RADIUS + SHOWING + STAND_IN + BUTT + 4;

/** A spear strike's box: the body, its standing spear out to either side, its opener's drops and the low entry. */
export function spearBounds(x: number, y: number): Box {
  return {
    left: x - LAND_WIDE,
    top: y - 2 * CASTER_TALL - LAND_WIDE,
    right: x + LAND_WIDE,
    bottom: y + LAND_WIDE,
  };
}

/** A splashed foe's box: its holy feet, and its spoke back to a target up to nearby. */
function splashBounds(at: Point): Box {
  const reach = AREA_NEARBY + LAND_WIDE;
  return {
    left: at.x - reach,
    top: at.y - 2 * CASTER_TALL - reach,
    right: at.x + reach,
    bottom: at.y + reach,
  };
}

function land(look: SpearLook): ImpactArt {
  return {
    life: () => AIR_CAP,
    paintGround() {
      // All of the land is over the bodies.
    },
    paintAir(painter, frame) {
      paintSpearLand(painter, frame, look);
    },
    bounds: spearBounds,
  };
}

/** A spear skill's signature: the flight and the land, its air art capped. */
function spear(look: SpearLook): SkillSignature {
  return capped({ projectile: flight(look), impact: land(look) });
}

// --- The seven --------------------------------------------------------------------------

/** Barbed Spear (#5734): the bite, the tear in place of the dot when it set Bleeding. */
export const BARBED_SPEAR = spear({ elite: false, crit: false, tear: tearPayoff });

/** Maiming Spear (#5734): the bite, the whole of it on the legs when it set Crippled. */
export const MAIMING_SPEAR = spear({
  elite: false,
  crit: false,
  low: (hit) => hit.applied.includes("crippled"),
});

/** Cruel Spear (#5734), elite: the hairline in flight and on the standing spear, the opener on a Deep Wound. */
export const CRUEL_SPEAR = spear({ elite: true, crit: false, payoff: spearOpener });

/** Merciless Spear (#5734): the bite, the opener on a Deep Wound. */
export const MERCILESS_SPEAR = spear({ elite: false, crit: false, payoff: spearOpener });

/** Slayer's Spear (#5734): the bite, the opener on a Deep Wound; the +21 is the float's. */
export const SLAYERS_SPEAR = spear({ elite: false, crit: false, payoff: spearOpener });

/** Chest Thumper (#5734): the bite, the opener on a Deep Wound; the Cracked Armor flecks are the renderer's. */
export const CHEST_THUMPER = spear({ elite: false, crit: false, payoff: spearOpener });

/** Vicious Attack (#5734): the bite, E's crit flash on a critical, the opener on its Deep Wound. */
export const VICIOUS_ATTACK = spear({ elite: false, crit: true, payoff: spearOpener });

// --- The twelve (#5756) -----------------------------------------------------------------

/** Board A's look, plain: what a throw with no field to show draws. */
const PLAIN_SPEAR: SpearLook = { elite: false, crit: false };

/** Wild Throw (#5756): the bite, the breaker when it took a stance. */
export const WILD_THROW = spear({ ...PLAIN_SPEAR, rider: breakerPayoff });

/** Stunning Strike (#5756), elite: the hairline, the daze when it set Dazed. */
export const STUNNING_STRIKE = spear({ elite: true, crit: false, rider: dazePayoff });

/** Harrier's Toss (#5756): plain; the bonus on a moving foe is the float's. */
export const HARRIERS_TOSS = spear(PLAIN_SPEAR);

/** Spear of Lightning (#5756): Air's violet on the blade and the smear's edges, the entry spark. */
export const SPEAR_OF_LIGHTNING = spear({ ...PLAIN_SPEAR, element: LIGHTNING, rider: entrySpark });

/** Blazing Spear (#5756): the flame on the blade and the smear's edges, the brand when it set Burning. */
export const BLAZING_SPEAR = spear({ ...PLAIN_SPEAR, element: FLAME, rider: brandPayoff });

/** Mighty Throw (#5756): the long smear and the call ahead, the bite. */
export const MIGHTY_THROW = spear({ ...PLAIN_SPEAR, long: true });

/** Unblockable Throw (#5756): plain; nothing marks what cannot happen to it. */
export const UNBLOCKABLE_THROW = spear(PLAIN_SPEAR);

/** Wearying Spear (#5756): plain; the Weakness on the Paragon is the renderer's cue. */
export const WEARYING_SPEAR = spear(PLAIN_SPEAR);

/** Disrupting Throw (#5756): the spear pin at the hand when it interrupted, the bite otherwise. */
export const DISRUPTING_THROW = spear({ ...PLAIN_SPEAR, pins: true });

/** Swift Javelin (#5756): plain; its speed is the sprite's. */
export const SWIFT_JAVELIN = spear(PLAIN_SPEAR);

/** Spear of Redemption (#5756): plain; a miss lands nowhere and draws nothing. */
export const SPEAR_OF_REDEMPTION = spear(PLAIN_SPEAR);

/** Holy Spear (#5756): the bite on its target only, the splash on every other struck foe. */
export const HOLY_SPEAR = capped({
  projectile: flight(PLAIN_SPEAR),
  impact: {
    ...land(PLAIN_SPEAR),
    paintAir(painter, frame) {
      paintHolySplash(painter, frame);
      paintSpearLand(
        painter,
        frame,
        PLAIN_SPEAR,
        struck(frame).filter((hit) => hit.targeted),
      );
    },
    hitBounds: splashBounds,
  },
});

// --- The swipe (#5932) ------------------------------------------------------------------

/** Spear Swipe's shot: a real one, but swung at arm's length, so nothing of it is drawn. */
const NO_FLIGHT: ProjectileArt = {
  noSprite: true,
  paintGround() {
    // Nothing flies.
  },
  paintAir() {
    // Nothing flies.
  },
};

/** Spear Swipe (#5932): the bite with no standing spear; the Dazed cue is the renderer's. */
export const SPEAR_SWIPE = capped({
  projectile: NO_FLIGHT,
  impact: land({ ...PLAIN_SPEAR, noStand: true }),
});

export const STEEL_SPEARS_SIGNATURES: SignatureTable = {
  // Spear Mastery board A, the wounds (#5734).
  "paragon.barbed-spear": BARBED_SPEAR,
  "paragon.maiming-spear": MAIMING_SPEAR,
  "paragon.cruel-spear": CRUEL_SPEAR,
  "paragon.merciless-spear": MERCILESS_SPEAR,
  "paragon.slayers-spear": SLAYERS_SPEAR,
  "paragon.chest-thumper": CHEST_THUMPER,
  "paragon.vicious-attack": VICIOUS_ATTACK,
  // Spear Mastery board B, the throws (#5756).
  "paragon.wild-throw": WILD_THROW,
  "paragon.stunning-strike": STUNNING_STRIKE,
  "paragon.harriers-toss": HARRIERS_TOSS,
  "paragon.spear-of-lightning": SPEAR_OF_LIGHTNING,
  "paragon.blazing-spear": BLAZING_SPEAR,
  "paragon.mighty-throw": MIGHTY_THROW,
  "paragon.unblockable-throw": UNBLOCKABLE_THROW,
  "paragon.wearying-spear": WEARYING_SPEAR,
  "paragon.disrupting-throw": DISRUPTING_THROW,
  "paragon.swift-javelin": SWIFT_JAVELIN,
  "paragon.spear-of-redemption": SPEAR_OF_REDEMPTION,
  "paragon.holy-spear": HOLY_SPEAR,
  // Leadership board F, the swipe (#5932).
  "paragon.spear-swipe": SPEAR_SWIPE,
};
