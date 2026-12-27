/**
 * The Assassin's Critical Strikes board E, the crit wards (epic #5273), as
 * the asset-designer's study draws them
 * (docs/art/5273-steel-crit-wards-study.md, #5936): the five worn (E1,
 * #5950), Way of the Assassin, Way of the Master, Locust's Fury, Critical
 * Defenses and Deadly Haste, the three that fire (E2, #5951), Dark
 * Apostasy, Assassin's Remedy and Sharpen Daggers, and the hex (E3, #5952),
 * Seeping Wound.
 *
 * One shape across the board, the hone: a short bright stroke of the blade's
 * edge laid along her lower right rim, a critical's charcoal under it, the
 * mirror of Critical Eye on the left. What a ward does is told on the
 * stroke: a grey motion stroke for haste, two edges for the double strike,
 * the edge turned out across the rim for the block, a dark stroke for the
 * strip, a nick across for the cleanse, a bead of wound red for the bleed;
 * the elites wear A's gold hairline. It is screen-fixed: it never turns with her and never slides.
 *
 * Each ward draws its own hone, at its place among the wards worn, and a
 * fourth is not drawn. Nothing is drawn at a critical: no message says which
 * ward raised its chance. Critical Defenses flares on a block and pulses on a
 * refresh; the three that fire flare on their own message (`firedAt`), drawn
 * here and not as an impact, which could not tell the hone's place. How many
 * uses a Remedy has left is not on the wire, so it is not drawn.
 *
 * Seeping Wound lays the hone's charcoal alone, the seep, on the foe's rim:
 * drawn out as it lands, a bead of wound red at its end while the foe holds
 * a condition. Its pulse is the renderer's own float and burst.
 */

import { findStatusDefinition } from "@vibewars/game-core";
import type { Box } from "./graphics-cull.js";
import { GUARD_BEAT_SECONDS } from "./guard-beats.js";
import { capped, clamp01, none } from "./signature-kit.js";
import type {
  ImpactArt,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { PULSE_SECONDS } from "./steel-chants.js";
import { SHADOW } from "./steel-daggers.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { MOTION } from "./steel-swords.js";
import {
  ELITE_GOLD,
  IRON_DARK,
  SPARK,
  STAIN,
  STEEL_EDGE,
  step,
  stroke,
  turn,
  WOUND,
} from "./steel-vocab.js";

// --- The hone's place -------------------------------------------------------------------

/**
 * The eight self wards in place order: the elites, of which a bar holds one,
 * then the wards with a beat, then the silent ones. The first place is the
 * one no touching neighbour's bars cover.
 */
export const CRIT_WARDS: readonly string[] = [
  "way-of-the-assassin",
  "locusts-fury",
  "dark-apostasy",
  "critical-defenses",
  "assassins-remedy",
  "sharpen-daggers",
  "way-of-the-master",
  "deadly-haste",
];

/** How many hones one body shows. */
export const HONES_MOST = 3;
/** The first hone's angle, rad: right of screen-down; and each further one's step up the right side. */
export const HONE_AT = Math.PI / 2 - 0.45;
export const HONE_STEP = 0.5;
/** How far off the rim the stroke's middle sits, u: past the enchantment ring. */
export const HONE_OUT = 4.6;
/** The stroke, u: its length, the edge's width, and the charcoal's, which is a little longer. */
export const HONE_LONG = 7.5;
const EDGE_WIDE = 1.3;
const CHAR_WIDE = 2.6;
const CHAR_LONG = HONE_LONG + 0.6;
const CHAR_OUT = 0.5;
/** Twin edges, u: how far out the second lies, and the charcoal under each. */
export const TWIN_OUT = 1.5;
const TWIN_CHARS = [-0.1, 1.4];
/** The motion stroke, u: its length, how far inside the edge it lies, and its width. */
const MOTION_LONG = HONE_LONG - 1.2;
const MOTION_OUT = -1.5;
const MOTION_WIDE = 1.1;
/** The elite's hairline, u: how far out it lies, past one edge or two, and its width. */
const HAIR_OUT = 1.1;
const HAIR_TWIN_OUT = 2.3;
const HAIR_WIDE = 0.35;
/** The dark stroke: its extra width, u, and how strongly the spark lies over it, lit. */
const DARK_WIDER = 0.2;
const DARK_LIT_ALPHA = 0.85;
/** Half the nick's length across the edge, u. */
export const NICK_HALF = 1.3;
/** The bead, u: how far past the leading end and how far out it sits, its radius and its dark heart's. */
const BEAD_PAST = 0.9;
const BEAD_OUT = 0.2;
const BEAD_RADIUS = 0.95;
const BEAD_HEART = 0.4;
/** The turned edge, u: where it starts off the rim, its extra width, and its charcoal's step aside. */
export const TURNED_FROM = 1.4;
const TURNED_WIDER = 0.2;
const TURNED_CHAR_ASIDE = 0.9;
/** How far past the rim a hone may reach, u: the turned edge's far end. */
export const HONE_REACH = 9;
/** The seep's landing, s, and the share of its length it starts at. */
export const SEEP_SECONDS = 0.3;
export const SEEP_FROM = 0.12;
/** The seep's middle, how much wider than a hone's its charcoal is, and the iron line down it, u. */
const SEEP_OUT = 0.3;
const SEEP_WIDER = 0.3;
const SEEP_IRON = 0.6;
/** The motion grey round the seep's charcoal, u, without which it is lost on a dark floor. */
export const SEEP_RIM = 0.5;
const SEEP_RIM_ALPHA = 0.9;
const SEEP_IRON_ALPHA = 0.9;
/** The seep's hairline, how far out, u. */
const SEEP_HAIR_OUT = 1.9;
/** The seep's bead: how far past the hone's leading end, its radius and its heart's, u. */
const SEEP_BEAD_PAST = 1;
export const SEEP_BEAD = 1.3;
const SEEP_BEAD_HEART = 0.42;

/** How long a hone's flare runs from its ward's own message, s. */
export const FIRED_SECONDS = 0.3;
/** How much longer than the stroke a laid hone's glow is, u. */
const GLOW_LONGER = 1;
/** The flare: how far the edge swells, u, and the glow's width past the charcoal, its swell and its alpha. */
const FLARE_SWELL = 0.4;
const GLOW_WIDER = 2.2;
const GLOW_SWELL = 1.6;
const GLOW_ALPHA = 0.45;
const GLOW_FADE = 0.6;
/** The pulse: half its run and half its soft run along the stroke, u, and how much wider each is than the edge. */
const RUN_HALF = 1.3;
const RUN_WIDER = 1;
const RUN_SOFT_HALF = 2.2;
const RUN_SOFT_WIDER = 2.4;
const RUN_SOFT_ALPHA = 0.35;

/** The place of `statusId`'s hone among the wards in `worn`; -1 when it is none of them. */
export function honeIndex(worn: readonly string[], statusId: string): number {
  return CRIT_WARDS.filter((id) => worn.includes(id)).indexOf(statusId);
}

/** Where a hone lies: its middle, the way along it, up the right side, and the way out from the body. */
interface HonePlace {
  readonly middle: Point;
  readonly way: Point;
  readonly out: Point;
}

/** The place `index` steps up the right side of a body `radius` round, its feet at `at`. */
function placeAt(at: Point, radius: number, index: number): HonePlace {
  const out = turn({ x: 1, y: 0 }, HONE_AT - index * HONE_STEP);
  return { middle: step(at, out, radius + HONE_OUT), way: turn(out, -Math.PI / 2), out };
}

/** The place of `frame`'s own hone; `undefined` past the third. */
function placeOf(frame: OnBodyFrame): HonePlace | undefined {
  const index = honeIndex(frame.worn, frame.statusId);
  return index < 0 || index >= HONES_MOST ? undefined : placeAt(frame.at, frame.radius, index);
}

// --- The kinds --------------------------------------------------------------------------

/** What a ward's stroke carries. */
interface HoneKind {
  /** How far out each of its edges lies, u; none for the motion stroke alone. */
  readonly edges: readonly number[];
  readonly motion?: true;
  readonly elite?: true;
  readonly dark?: true;
  readonly nick?: true;
  readonly bead?: true;
  /** Whether it flares on its ward's own message. */
  readonly fires?: true;
}

/** Each laid ward's; Critical Defenses, turned out across the rim, has none. */
const KINDS: Readonly<Record<string, HoneKind>> = {
  "way-of-the-assassin": { edges: [0], motion: true, elite: true },
  "way-of-the-master": { edges: [0] },
  "locusts-fury": { edges: [0, TWIN_OUT], elite: true },
  "deadly-haste": { edges: [], motion: true },
  "dark-apostasy": { edges: [], dark: true, elite: true, fires: true },
  "assassins-remedy": { edges: [0], nick: true, fires: true },
  "sharpen-daggers": { edges: [0], bead: true, fires: true },
};

/** A line `long` along the rim, its middle `off` further out than the hone's. */
function tangent({ middle, way, out }: HonePlace, long: number, off: number): Point[] {
  const at = step(middle, out, off);
  return [step(at, way, long / 2), step(at, way, -long / 2)];
}

/** The flare's soft glow along `line`, `k` 0..1 through it. */
function paintGlow(painter: SignaturePainter, line: readonly Point[], k: number): void {
  const wide = CHAR_WIDE + GLOW_WIDER + GLOW_SWELL * Math.sin(k * Math.PI);
  stroke(painter, line, wide, STEEL_EDGE, GLOW_ALPHA * (1 - GLOW_FADE * k));
}

/** A bead of wound red `past` the leading end and `off` further out, its `heart` darker. */
function paintBead(
  painter: SignaturePainter,
  { middle, way, out }: HonePlace,
  past: number,
  off: number,
  radius: number,
  heart: number,
  alpha: number,
): void {
  const at = step(step(middle, way, HONE_LONG / 2 + past), out, off);
  painter.fillStyle(WOUND, alpha);
  painter.fillCircle(at.x, at.y, radius);
  painter.fillStyle(STAIN, alpha);
  painter.fillCircle(at.x, at.y, heart);
}

/**
 * The hone laid along the rim: its charcoal, its edges, what its kind carries
 * and its hairline. `flare`, 0..1, lights it over a glow.
 */
function paintLaid(
  painter: SignaturePainter,
  place: HonePlace,
  { edges, motion, elite, dark, nick, bead }: HoneKind,
  alpha: number,
  flare?: number,
): void {
  const twin = edges.length > 1;
  const lit = flare !== undefined;
  const colour = lit ? SPARK : STEEL_EDGE;
  const wide = EDGE_WIDE + (lit ? FLARE_SWELL * Math.sin(flare * Math.PI) : 0);
  if (lit) {
    paintGlow(painter, tangent(place, HONE_LONG + GLOW_LONGER, CHAR_OUT), flare);
  }
  for (const off of twin ? TWIN_CHARS : [CHAR_OUT]) {
    stroke(painter, tangent(place, CHAR_LONG, off), CHAR_WIDE, SHADOW, alpha);
  }
  for (const off of edges) {
    stroke(painter, tangent(place, HONE_LONG, off), wide, colour, alpha);
  }
  if (dark) {
    const line = tangent(place, HONE_LONG, 0);
    stroke(painter, line, EDGE_WIDE + DARK_WIDER, IRON_DARK, alpha);
    if (lit) {
      stroke(painter, line, wide, SPARK, DARK_LIT_ALPHA * alpha);
    }
  }
  if (nick) {
    const across = [NICK_HALF, -NICK_HALF].map((off) => step(place.middle, place.out, off));
    stroke(painter, across, wide, colour, alpha);
  }
  if (bead) {
    paintBead(painter, place, BEAD_PAST, BEAD_OUT, BEAD_RADIUS, BEAD_HEART, alpha);
  }
  if (motion) {
    stroke(painter, tangent(place, MOTION_LONG, MOTION_OUT), MOTION_WIDE, MOTION, alpha);
  }
  if (elite) {
    const off = twin ? HAIR_TWIN_OUT : HAIR_OUT;
    stroke(painter, tangent(place, HONE_LONG, off), HAIR_WIDE, ELITE_GOLD, alpha);
  }
}

// --- Critical Defenses' turned edge -----------------------------------------------------

/** How far through its flare `frame`'s ward is, 0..1, as long as the beat stands; `undefined` with no block. */
function flareOf({ guardBeat, clock }: OnBodyFrame): number | undefined {
  const since = guardBeat?.kind === "blocked" ? clock - guardBeat.at : Infinity;
  return since >= 0 && since < GUARD_BEAT_SECONDS ? since / GUARD_BEAT_SECONDS : undefined;
}

/** How far through its pulse `frame`'s ward is, 0..1; `undefined` with no refresh under way. */
function pulseOf({ renewedAt, clock }: OnBodyFrame): number | undefined {
  const since = renewedAt === null ? Infinity : clock - renewedAt;
  return since >= 0 && since < PULSE_SECONDS ? since / PULSE_SECONDS : undefined;
}

/** The edge turned out across the rim, its charcoal beside it; `lit` in the flare's spark, `swell` u wider. */
function paintTurned(
  painter: SignaturePainter,
  { middle, way, out }: HonePlace,
  alpha: number,
  lit = false,
  swell = 0,
): void {
  const from = step(middle, out, TURNED_FROM - HONE_OUT);
  const edge = [from, step(from, out, HONE_LONG)];
  const beside = edge.map((p) => step(p, way, TURNED_CHAR_ASIDE));
  stroke(painter, beside, CHAR_WIDE, SHADOW, alpha);
  const wide = EDGE_WIDE + TURNED_WIDER + swell;
  stroke(painter, edge, wide, lit ? SPARK : STEEL_EDGE, alpha);
}

/** The turned edge and its beats: lit and swelling over a glow on a block, a bright run out along it on a refresh. */
function paintDefenses(painter: SignaturePainter, place: HonePlace, frame: OnBodyFrame): void {
  const { middle, out } = place;
  const from = step(middle, out, TURNED_FROM - HONE_OUT);
  const run = (at: number, half: number): Point[] =>
    [at - half, at + half].map((k) => step(from, out, clamp01(k / HONE_LONG) * HONE_LONG));
  const flare = flareOf(frame);
  const pulse = pulseOf(frame);
  if (flare !== undefined) {
    // Under reduced motion one still: no glow growing, no edge swelling.
    const k = frame.reducedMotion ? 0 : flare;
    paintGlow(painter, run(0, HONE_LONG), k);
    paintTurned(painter, place, 1, true, FLARE_SWELL * Math.sin(k * Math.PI));
  } else {
    paintTurned(painter, place, 1, pulse !== undefined && frame.reducedMotion);
  }
  if (pulse !== undefined && !frame.reducedMotion) {
    const at = HONE_LONG * pulse;
    stroke(painter, run(at, RUN_SOFT_HALF), EDGE_WIDE + RUN_SOFT_WIDER, SPARK, RUN_SOFT_ALPHA);
    stroke(painter, run(at, RUN_HALF), EDGE_WIDE + RUN_WIDER, SPARK, 1);
  }
}

// --- The worn art -----------------------------------------------------------------------

/** Everything a hone or a seep may paint round a body. */
function rimBounds(x: number, y: number, radius: number): Box {
  const out = radius + HONE_REACH;
  return { left: x - out, top: y - out, right: x + out, bottom: y + out };
}

/**
 * How far through its flare a ward that fires is, 0..1, held at its start
 * under reduced motion; `undefined` with no message of its own just past.
 */
function firedOf({ statusId, firedAt, clock, reducedMotion }: OnBodyFrame): number | undefined {
  if (firedAt === null || KINDS[statusId]?.fires === undefined) {
    return undefined;
  }
  const since = clock - firedAt;
  if (since < 0 || since >= FIRED_SECONDS) {
    return undefined;
  }
  return reducedMotion ? 0 : since / FIRED_SECONDS;
}

/** `frame`'s hone at `alpha`, lit when `flare` is given. */
function paintHone(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  alpha: number,
  flare?: number,
): void {
  const place = placeOf(frame);
  if (place === undefined) {
    return;
  }
  const kind = KINDS[frame.statusId];
  if (kind === undefined) {
    paintTurned(painter, place, alpha);
  } else {
    paintLaid(painter, place, kind, alpha, flare);
  }
}

/** Every ward's worn look: its own hone at its own place, and the plain fade whatever ended it. */
export const critHone: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    const place = placeOf(frame);
    if (frame.statusId === "critical-defenses" && place !== undefined) {
      paintDefenses(painter, place, frame);
    } else {
      paintHone(painter, frame, 1, firedOf(frame));
    }
  },
  bounds: (x, y, _tall, radius) => rimBounds(x, y, radius),
  end: {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      paintHone(painter, frame, 1 - t);
    },
  },
};

// --- Seeping Wound ----------------------------------------------------------------------

const SEEPING = "seeping-wound";

/** How far drawn out a seep is `since` s after it landed, 0..1; whole at once under reduced motion. */
const drawnOut = (since: number, reducedMotion: boolean): number =>
  reducedMotion ? 1 : clamp01(since / SEEP_SECONDS);

/** The seep, `k` 0..1 drawn out: the hone's charcoal in a grey rim, a dull iron line down it and the elite's hairline. */
function paintSeep(painter: SignaturePainter, place: HonePlace, k: number, alpha: number): void {
  const long = CHAR_LONG * Math.max(SEEP_FROM, k);
  const line = tangent(place, long, SEEP_OUT);
  const wide = CHAR_WIDE + SEEP_WIDER;
  const rim = tangent(place, long + 2 * SEEP_RIM, SEEP_OUT);
  stroke(painter, rim, wide + 2 * SEEP_RIM, MOTION, SEEP_RIM_ALPHA * alpha);
  stroke(painter, line, wide, SHADOW, alpha);
  stroke(painter, line, SEEP_IRON, IRON_DARK, SEEP_IRON_ALPHA * alpha);
  stroke(painter, tangent(place, long, SEEP_HAIR_OUT), HAIR_WIDE, ELITE_GOLD, alpha);
}

/** The worn seep and, once it is whole, its bead while the foe holds any condition. */
function paintSeeping(painter: SignaturePainter, frame: OnBodyFrame, alpha: number): void {
  const { at, radius, worn, clock, startedAt, renewedAt, reducedMotion } = frame;
  const place = placeAt(at, radius, 0);
  // It grows with its landing, which a whole one would hide; a recast's is drawn over it whole.
  const landing = startedAt !== null && renewedAt === null;
  const k = landing ? drawnOut(clock - startedAt, reducedMotion) : 1;
  paintSeep(painter, place, k, alpha);
  if (k === 1 && worn.some((id) => findStatusDefinition(id)?.category === "condition")) {
    paintBead(painter, place, SEEP_BEAD_PAST, SEEP_OUT, SEEP_BEAD, SEEP_BEAD_HEART, alpha);
  }
}

/** The seep drawn out where the hex lands; its pulse, a message with damage alone, is declined. */
const SEEP_LAND: ImpactArt = {
  takes: (strike) => strike.hits.some((hit) => hit.applied.includes(SEEPING)),
  life: () => SEEP_SECONDS,
  paintGround: none,
  paintAir(painter, { hits, radius, age, reducedMotion }) {
    if (age > SEEP_SECONDS) {
      return;
    }
    for (const { at, applied } of hits) {
      if (applied.includes(SEEPING)) {
        paintSeep(painter, placeAt(at, radius, 0), drawnOut(age, reducedMotion), 1);
      }
    }
  },
  bounds: rimBounds,
};

const SEEP_WORN: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    paintSeeping(painter, frame, 1);
  },
  bounds: (x, y, _tall, radius) => rimBounds(x, y, radius),
  end: {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      paintSeeping(painter, frame, 1 - t);
    },
  },
};

/** Seeping Wound: the seep on the foe's rim, where the Assassin wears her own first hone. */
export const SEEPING_WOUND = capped({ impact: SEEP_LAND, onBody: SEEP_WORN });

export const STEEL_WARDS_SIGNATURES: SignatureTable = {
  // Critical Strikes, the five worn (E1, #5950).
  "assassin.way-of-the-assassin": { onBody: critHone },
  "assassin.way-of-the-master": { onBody: critHone },
  "assassin.locusts-fury": { onBody: critHone },
  "assassin.critical-defenses": { onBody: critHone },
  "assassin.deadly-haste": { onBody: critHone },
  // Critical Strikes, the three that fire (E2, #5951).
  "assassin.dark-apostasy": { onBody: critHone },
  "assassin.assassins-remedy": { onBody: critHone },
  "assassin.sharpen-daggers": { onBody: critHone },
  // Critical Strikes, the hex (E3, #5952).
  "assassin.seeping-wound": SEEPING_WOUND,
};
