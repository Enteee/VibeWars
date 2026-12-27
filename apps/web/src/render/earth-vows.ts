/**
 * The Dervish's vows (epic #5273), as the asset-designer's study draws them
 * (docs/art/5273-earth-vows-study.md, #5985): Earth Prayers' quiet marks, the
 * same packed sand as the hem of `earth-prayers.ts` with the same dark edge.
 *
 * Seven marks, each in a place of its own up the body, so all of them can be
 * worn at once: a sole under the feet, a lip and slivers inside the hem, a
 * knuckle to the right and a buckler to the left, a brow and a cap. None draws
 * the hem, none reaches past r + 6, and none turns with the body. The stance is
 * a lump of sand on the stance band, beside the Warrior's steel teeth.
 *
 * A mark comes apart in three where it sits. The other ends are told by what
 * they did: a sole broken in two stopped a knockdown, slivers coming loose
 * were spent by a hit, a lip sinking healed and a brow dropping cured. Nothing
 * leaves her in a straight line: that is the dust's strike. Under reduced
 * motion the marks are whole at once and each end is one still.
 *
 * Four answer: Vow of Strength throws an open arc of sand along every swing,
 * Sand Shards a shard from the struck foe to each beside it, Shield of Force a
 * piece of the buckler to each attacker it blocked, and Signet of Pious Light
 * a piece of what it spent to its ally. The one line that leaves her for a
 * friend sinks in; the shield's lands on a crack.
 */

import { AREA_ADJACENT, findStatusDefinition } from "@vibewars/game-core";

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { STANCE_BAND_OFFSET } from "./body-rings.js";
import {
  CRUMBLE_SECONDS,
  CRUMBLE_STILL,
  eyesAt,
  FLIGHT_SECONDS,
  formedOf,
  HEM_FROM,
  HEM_LONG,
  LOBES,
  lobeAngle,
  nearRim,
  paintLump,
  paintPiece,
  paintThorn,
  polar,
  SAND,
  scaleOf,
} from "./earth-prayers.js";
import { dustPuff, paintCrack, paintDustRing } from "./earth-strikes.js";
import { noise } from "./meteor-shower.js";
import {
  bodyBounds,
  boundsAround,
  capped,
  clamp01,
  easeOut,
  holds,
  none,
  STILL_FLASH,
  TURN,
} from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { spentByAttack } from "./steel-commands.js";
import { bodiesOf, paintRelease, reapAlpha, reapPath, releaseTravel } from "./steel-scythes.js";
import {
  around,
  clearOf,
  FADE_SECONDS,
  meleeBodies,
  snapped,
  TEETH_TURN,
  teethPlace,
} from "./steel-stances.js";
import { lerpPoint, step, stroke, turn } from "./steel-vocab.js";

// Earth Prayers, the vows (D1).

/** What a mark is laid on: a worn frame, or a body a strike touched. */
type Body = Pick<OnBodyFrame, "at" | "tall" | "radius">;

/** One lump of a mark: its middle, the way its long axis lies, and its two half axes, px at radius 14. */
interface Lump {
  readonly at: Point;
  readonly angle: number;
  readonly long: number;
  readonly deep: number;
}

type MarkPaint = (painter: SignaturePainter, frame: OnBodyFrame, formed: number) => void;
type EndPaint = (painter: SignaturePainter, frame: OnBodyFrame, t: number) => void;

function layLump(
  painter: SignaturePainter,
  { at, angle, long, deep }: Lump,
  size: number,
  scale: number,
  key: number,
  alpha = 1,
): void {
  paintLump(painter, at, angle, long * size, deep * size, scale, SAND, key, alpha);
}

/** Grains of the sand about `at`, up to `out` px off. */
function scatter(
  painter: SignaturePainter,
  at: Point,
  out: number,
  grains: number,
  scale: number,
  key: number,
  alpha: number,
): void {
  painter.fillStyle(SAND.face, alpha);
  for (let grain = 0; grain < grains; grain += 1) {
    const off = polar(at, out * noise(key, 2 * grain), TURN * noise(key, 2 * grain + 1));
    painter.fillCircle(off.x, off.y, 0.65 * scale);
  }
}

/** How far a piece drops as it comes off, px, and how much it turns, rad. */
const DROP_FALL = 3.5;
const DROP_TURN = 1.2;

/** `pieces` coming off, `t` of the way: each drops a little, turns, shrinks and sheds grains. */
function paintDrops(
  painter: SignaturePainter,
  frame: Body,
  pieces: readonly Lump[],
  t: number,
  fall = DROP_FALL,
): void {
  const scale = scaleOf(frame);
  for (const [index, piece] of pieces.entries()) {
    const at = { x: piece.at.x, y: piece.at.y + fall * scale * t * t };
    const fallen = { ...piece, at, angle: piece.angle + DROP_TURN * t };
    layLump(painter, fallen, scale * (1 - 0.5 * t), scale, index, 1 - 0.5 * t * t);
    scatter(painter, at, 6 * scale * t, 3, scale, 20 + index, 0.9 * (1 - 0.5 * t));
  }
}

// --- The cap: Mystic Regeneration ----------------------------------------------------------

/** Where the cap's lobes lie round the crown, and how far off its middle, radii. */
const CAP_AT = [0.625, 0.75, 0.875].map((share) => share * TURN);
export const CAP_OUT = 0.85;
const CAP_FALL = 5;

/** The middle the cap's lobes lie round: its middle lobe tops the head. */
const crownOf = ({ at, tall, radius }: Body): Point => ({
  x: at.x,
  y: at.y - tall + CAP_OUT * radius,
});

const capOf = (body: Body): Lump[] =>
  CAP_AT.map((angle) => ({
    at: polar(crownOf(body), CAP_OUT * body.radius, angle),
    angle: angle - Math.PI / 2,
    long: 3,
    deep: 2.1,
  }));

/** The middle lobe first, the two beside it after. */
const paintCap: MarkPaint = (painter, frame, formed) => {
  const scale = scaleOf(frame);
  for (const [index, lump] of capOf(frame).entries()) {
    const grown = clamp01(formed * 1.5 - (index === 1 ? 0 : 0.5));
    if (grown > 0) {
      layLump(painter, lump, scale * grown, scale, index);
    }
  }
};

// --- The brow: Conviction ------------------------------------------------------------------

/** How far under the eyes the brow lies, a share of the radius: on the face, clear of the head's badge and the cap. */
const BROW_DOWN = 0.05;

const browOf = ({ at, tall, radius }: Body): Lump => {
  const eyes = eyesAt(at, tall);
  return { at: { x: eyes.x, y: eyes.y + BROW_DOWN * radius }, angle: 0, long: 2.8, deep: 1.6 };
};

const paintBrow: MarkPaint = (painter, frame, formed) => {
  layLump(painter, browOf(frame), scaleOf(frame) * formed, scaleOf(frame), 0);
};

/** The brow in three across the face. */
const browPieces = (frame: OnBodyFrame): Lump[] =>
  [-1, 0, 1].map((side) => {
    const { at } = browOf(frame);
    return {
      at: { x: at.x + 1.8 * side * scaleOf(frame), y: at.y },
      angle: 0,
      long: 1.5,
      deep: 1.3,
    };
  });

// --- The lip: Vital Boon -------------------------------------------------------------------

/** The lip's rim and the three lumps on it, radii out; how far its ends stop short of the hem's, rad. */
export const LIP_OUT = 0.66;
const LIP_LUMPS_OUT = 0.57;
const LIP_SHORT = 0.015 * TURN;
const LIP_POINTS = 13;
/** The lobes that carry a lump, and what each lump is. */
const LIP_LOBES = [1, 2, 3] as const;
const LIP_LUMP = { long: 2.2, deep: 1.5 } as const;

const lipLine = ({ at, radius }: Body, out: number): Point[] =>
  Array.from({ length: LIP_POINTS }, (_, k) =>
    polar(
      at,
      radius * out,
      HEM_FROM + LIP_SHORT + (k / (LIP_POINTS - 1)) * (HEM_LONG - 2 * LIP_SHORT),
    ),
  );

const lipLumps = ({ at, radius }: Body, out: number): Lump[] =>
  LIP_LOBES.map((lobe) => ({
    at: polar(at, radius * out, lobeAngle(lobe)),
    angle: lobeAngle(lobe) - Math.PI / 2,
    ...LIP_LUMP,
  }));

const paintLip: MarkPaint = (painter, frame, formed) => {
  const scale = scaleOf(frame);
  const line = lipLine(frame, LIP_OUT);
  stroke(painter, line, 2.6 * scale, SAND.edge, 0.85 * formed);
  stroke(painter, line, 1.8 * scale, SAND.dark, formed);
  stroke(painter, line, 0.9 * scale, SAND.face, formed);
  for (const [index, lump] of lipLumps(frame, LIP_LUMPS_OUT).entries()) {
    const grown = clamp01(formed * 1.3 - Math.abs(index - 1) * 0.3);
    if (grown > 0) {
      layLump(painter, lump, scale * grown, scale, index);
    }
  }
};

// --- The knuckle: Vow of Strength ----------------------------------------------------------

/** The knuckle's two lumps, rad off the right, and its three pieces; how far past the rim, px. */
const KNUCKLE_AT = [-0.045 * TURN, 0.045 * TURN] as const;
const KNUCKLE_PIECES = [-0.055 * TURN, 0, 0.055 * TURN] as const;
const KNUCKLE_OUT = 2.3;

const knuckleOf = (frame: OnBodyFrame, angles: readonly number[], long: number): Lump[] =>
  angles.map((angle) => ({
    at: polar(frame.at, frame.radius + KNUCKLE_OUT * scaleOf(frame), angle),
    angle: angle + Math.PI / 2,
    long,
    deep: 1.4,
  }));

const paintKnuckle: MarkPaint = (painter, frame, formed) => {
  const scale = scaleOf(frame);
  for (const [index, lump] of knuckleOf(frame, KNUCKLE_AT, 2.6).entries()) {
    layLump(painter, lump, scale * formed, scale, index);
  }
};

// --- The slivers: Sand Shards --------------------------------------------------------------

/** The slivers, one in each joint between the hem's lobes, and their two ends, radii out. */
const SLIVERS = LOBES - 1;
const SLIVER_FROM = 0.72;
const SLIVER_TO = 0.46;
const SLIVER_HALF = 1.1;

const jointAngle = (index: number): number => HEM_FROM + ((index + 1) / LOBES) * HEM_LONG;

const paintSlivers: MarkPaint = (painter, frame, formed) => {
  const scale = scaleOf(frame);
  const long = (SLIVER_FROM - SLIVER_TO) * frame.radius * formed;
  for (let index = 0; index < SLIVERS; index += 1) {
    const angle = jointAngle(index);
    const from = polar(frame.at, SLIVER_FROM * frame.radius, angle);
    paintThorn(painter, from, angle + Math.PI, long, SLIVER_HALF * scale, scale, 1);
  }
};

/** The three pieces of them. */
const sliverPieces = (frame: OnBodyFrame): Lump[] =>
  [0, 1.5, 3].map((index) => ({
    at: polar(frame.at, 0.6 * frame.radius, jointAngle(index)),
    angle: jointAngle(index),
    long: 2,
    deep: 1.1,
  }));

/** How far the slivers a hit spent drop, px, and swing over as they do, rad. */
const LOOSE_FALL = 7;
const LOOSE_TURN = 0.9;

/** The fourth hit's: all four come loose whole and drop. */
const paintLoose: EndPaint = (painter, frame, t) => {
  const scale = scaleOf(frame);
  const long = (SLIVER_FROM - SLIVER_TO) * frame.radius;
  for (let index = 0; index < SLIVERS; index += 1) {
    const angle = jointAngle(index);
    const from = polar(frame.at, SLIVER_FROM * frame.radius, angle);
    const at = { x: from.x, y: from.y + LOOSE_FALL * scale * t * t };
    const way = angle + Math.PI + (index < SLIVERS / 2 ? 1 : -1) * LOOSE_TURN * t;
    paintThorn(painter, at, way, long, SLIVER_HALF * scale, scale, 1 - 0.7 * t * t);
    scatter(painter, at, 4 * scale * t, 2, scale, 30 + index, 0.8 * (1 - t));
  }
};

// --- The buckler: Shield of Force ----------------------------------------------------------

/** The buckler's arc round the left, rad, and its inner and outer edges past the rim, px. */
const BUCKLER_FROM = 0.42 * TURN;
const BUCKLER_TO = 0.58 * TURN;
export const BUCKLER_IN = 1.5;
export const BUCKLER_OUT = 5;
/** Where its pieces' middles sit past the rim, px. */
const BUCKLER_MIDDLE = 3.2;
const BUCKLER_POINTS = 9;
/** Where its three studs sit, and its three pieces come off. */
const STUDS = [0.46 * TURN, 0.5 * TURN, 0.54 * TURN] as const;

const paintBuckler: MarkPaint = (painter, frame, formed) => {
  const { at, radius } = frame;
  const scale = scaleOf(frame);
  const deep = (BUCKLER_OUT - BUCKLER_IN) * formed;
  const arc = (out: (index: number) => number): Point[] =>
    Array.from({ length: BUCKLER_POINTS }, (_, k) =>
      polar(
        at,
        radius + out(k) * scale,
        BUCKLER_FROM + (k / (BUCKLER_POINTS - 1)) * (BUCKLER_TO - BUCKLER_FROM),
      ),
    );
  const outer = arc((k) => BUCKLER_IN + deep - 0.5 * noise(7, k) * formed);
  const inner = arc(() => BUCKLER_IN);
  const plate = [...outer, ...[...inner].reverse()];
  painter.fillStyle(SAND.face, 1);
  painter.fillPoints(plate, true);
  painter.lineStyle(0.7 * scale, SAND.edge, 1);
  painter.strokePoints(plate, true);
  stroke(painter, inner, scale, SAND.dark, 1);
  const rim = arc((k) => BUCKLER_IN + deep - 0.5 * noise(7, k) * formed - 0.7);
  stroke(painter, rim.slice(1, -1), 0.6 * scale, SAND.lit, 0.8);
  painter.fillStyle(SAND.dark, 1);
  for (const angle of STUDS) {
    const stud = polar(at, radius + (BUCKLER_IN + deep / 2) * scale, angle);
    painter.fillCircle(stud.x, stud.y, 0.55 * scale * formed);
  }
};

const bucklerPieces = (frame: Body): Lump[] =>
  STUDS.map((angle) => ({
    at: polar(frame.at, frame.radius + BUCKLER_MIDDLE * scaleOf(frame), angle),
    angle: angle + Math.PI / 2,
    long: 2.8,
    deep: 1.7,
  }));

// --- The sole: Fleeting Stability ----------------------------------------------------------

/** The slab's middle past the rim, px, its half depth, and its half width, radii. */
const SOLE_DOWN = 2.4;
const SOLE_DEEP = 1;
const SOLE_HALF = 0.62;
/** The grains it sheds on the move: how many, how far behind they start and end, px, and how long one takes, s. */
const TRAIL_GRAINS = 5;
const TRAIL_FROM = 3.5;
const TRAIL_LONG = 13.5;
const TRAIL_SECONDS = 0.7;

const soleAt = (frame: OnBodyFrame): Point => ({
  x: frame.at.x,
  y: frame.at.y + frame.radius + SOLE_DOWN * scaleOf(frame),
});

const paintSole: MarkPaint = (painter, frame, formed) => {
  const scale = scaleOf(frame);
  const { x, y } = soleAt(frame);
  if (frame.moving !== undefined && !frame.reducedMotion) {
    paintTrail(painter, frame, frame.moving);
  }
  const half = SOLE_HALF * frame.radius * formed;
  const deep = SOLE_DEEP * scale;
  const slab = [
    { x: x - half, y: y - deep },
    { x: x + half, y: y - deep },
    { x: x + 0.9 * half, y: y + deep },
    { x: x - 0.9 * half, y: y + deep },
  ];
  painter.fillStyle(SAND.face, 1);
  painter.fillPoints(slab, true);
  painter.lineStyle(0.7 * scale, SAND.edge, 1);
  painter.strokePoints(slab, true);
  stroke(painter, slab.slice(2), 0.9 * scale, SAND.dark, 1);
  const lit = y - 0.4 * deep;
  stroke(
    painter,
    [
      { x: x - 0.6 * half, y: lit },
      { x: x + 0.3 * half, y: lit },
    ],
    0.5 * scale,
    SAND.lit,
    0.7,
  );
};

/** The sole's grains left behind along the way it came, smaller the farther. */
function paintTrail(painter: SignaturePainter, frame: OnBodyFrame, way: Point): void {
  const scale = scaleOf(frame);
  const sole = soleAt(frame);
  for (let grain = 0; grain < TRAIL_GRAINS; grain += 1) {
    const gone = (grain / TRAIL_GRAINS + frame.clock / TRAIL_SECONDS) % 1;
    const back = step(sole, way, -(TRAIL_FROM + TRAIL_LONG * gone) * scale);
    const at = { x: back.x, y: back.y + (noise(frame.seed, grain) - 0.5) * 2.4 * scale };
    const size = (1 - 0.6 * gone) * scale;
    painter.fillStyle(SAND.dark, 0.7 * (1 - gone));
    painter.fillCircle(at.x + 0.3 * scale, at.y + 0.5 * scale, 1.1 * size);
    painter.fillStyle(SAND.face, 1 - gone);
    painter.fillCircle(at.x, at.y, size);
  }
}

const solePieces = (frame: OnBodyFrame): Lump[] =>
  [-1, 0, 1].map((side) => {
    const { x, y } = soleAt(frame);
    return {
      at: { x: x + 0.6 * SOLE_HALF * frame.radius * side, y },
      angle: 0,
      long: 3.2,
      deep: 1.1,
    };
  });

/** How far the broken sole's halves lean out, rad, part and sink, px. */
const SPLIT_LEAN = 0.55;
const SPLIT_APART = 2.2;
const SPLIT_SINK = 2.8;

/** The sole broken in two under her by the knockdown it stopped: its halves lean out and sink. */
const paintSplit: EndPaint = (painter, frame, t) => {
  const scale = scaleOf(frame);
  const { x, y } = soleAt(frame);
  const half = SOLE_HALF * frame.radius;
  const deep = SOLE_DEEP * scale;
  const alpha = 1 - 0.6 * t;
  const crack = [
    { x, y: y - deep - 1.2 * scale },
    { x, y: y + deep + 1.2 * scale },
  ];
  stroke(painter, crack, 1.2 * scale, SAND.edge, clamp01(3 * t) * alpha);
  for (const side of [-1, 1]) {
    // Each half turns about its outer end, so the break between them opens.
    const pivot = {
      x: x + side * (half + SPLIT_APART * scale * t),
      y: y + SPLIT_SINK * scale * t,
    };
    const corner = (across: number, down: number): Point =>
      step(pivot, turn({ x: -side * across, y: down }, side * SPLIT_LEAN * t), 1);
    const slab = [
      corner(0, -deep),
      corner(0.92 * half, -deep),
      corner(0.98 * half, deep),
      corner(0.1 * half, deep),
    ];
    painter.fillStyle(SAND.face, alpha);
    painter.fillPoints(slab, true);
    painter.lineStyle(0.7 * scale, SAND.edge, alpha);
    painter.strokePoints(slab, true);
    stroke(painter, slab.slice(2), 0.9 * scale, SAND.dark, alpha);
  }
  scatter(painter, { x, y }, 4 * scale * t, 5, scale, 40, 0.9 * (1 - t));
};

// --- The worn seven ------------------------------------------------------------------------

/** One mark: its paint, the pieces it comes apart in, and how far they drop. */
interface Mark {
  /** Off the rim or under the feet: the body and its rings lie over it. */
  readonly under?: MarkPaint;
  readonly over?: MarkPaint;
  readonly pieces: (frame: OnBodyFrame) => readonly Lump[];
  readonly fall?: number;
  /** An end of its own, or `undefined` for the pieces. */
  readonly ends?: (frame: OnBodyFrame) => EndPaint | undefined;
}

function wornMark(mark: Mark): OnBodyArt {
  return {
    paintUnder(painter, frame) {
      if (holds(frame)) {
        mark.under?.(painter, frame, formedOf(frame));
      }
    },
    paintOver(painter, frame) {
      if (holds(frame)) {
        mark.over?.(painter, frame, formedOf(frame));
      }
    },
    bounds: bodyBounds(1.2, 18),
    end: {
      seconds: CRUMBLE_SECONDS,
      paint(painter, frame, t) {
        const at = frame.reducedMotion ? CRUMBLE_STILL : t;
        const own = mark.ends?.(frame);
        if (own !== undefined) {
          own(painter, frame, at);
        } else if (frame.releasedBy === null) {
          // A release spent it: the release's own ring stands alone.
          paintDrops(painter, frame, mark.pieces(frame), at, mark.fall);
        }
      },
    },
  };
}

/** An end another look draws. */
const nothing: EndPaint = none;

/**
 * The share of its health at which Vital Boon's end finds nothing to heal: a
 * Dervish's 480 of the 568 it stands at under the boon.
 */
const TOPPED = 480 / 568;

/** The skill whose own message ends the buckler at a block. */
const SHIELD_OF_FORCE = "dervish.shield-of-force";

const isCondition = (id: string): boolean => findStatusDefinition(id)?.category === "condition";

/** The seven worn, by status. */
const MARKS = {
  "mystic-regeneration": { over: paintCap, pieces: capOf, fall: CAP_FALL },
  "fleeting-stability": {
    under: paintSole,
    pieces: solePieces,
    fall: 2.5,
    ends: (frame) => (frame.stoppedKnockdown ? paintSplit : undefined),
  },
  "vital-boon": {
    over: paintLip,
    pieces: (frame) => lipLumps(frame, LIP_LUMPS_OUT),
    // Its heal sinks it (`SINK`).
    ends: (frame) => (frame.health < TOPPED ? nothing : undefined),
  },
  conviction: {
    over: paintBrow,
    pieces: browPieces,
    // Its cure drops it (`DROP`).
    ends: (frame) => (frame.worn.some(isCondition) ? nothing : undefined),
  },
  "vow-of-strength": {
    under: paintKnuckle,
    pieces: (frame) => knuckleOf(frame, KNUCKLE_PIECES, 1.8),
  },
  "sand-shards": {
    over: paintSlivers,
    pieces: sliverPieces,
    ends: (frame) => (spentByAttack(frame) ? paintLoose : undefined),
  },
  "shield-of-force": {
    under: paintBuckler,
    pieces: bucklerPieces,
    // Its catch throws them (`CATCH`).
    ends: (frame) => (frame.spentBy === SHIELD_OF_FORCE ? nothing : undefined),
  },
} as const satisfies Record<string, Mark>;

// --- The ends that give --------------------------------------------------------------------

/** A gift's beat on each body it reached, `t` 0..1. */
type Gift = (painter: SignaturePainter, body: Body, t: number) => void;

/** Vital Boon's heal: the lip sinks into the hem, its lumps slide onto the lobes. */
const paintSink: Gift = (painter, body, t) => {
  const line = lipLine(body, LIP_OUT + 0.1 * t);
  stroke(painter, line, 2.6 * (1 - 0.5 * t), SAND.edge, 0.85 * (1 - t));
  stroke(painter, line, 1.8 * (1 - 0.5 * t), SAND.dark, 1 - t);
  stroke(painter, line, 0.9, SAND.face, 1 - t);
  for (const [index, lump] of lipLumps(body, LIP_LUMPS_OUT + 0.28 * t).entries()) {
    layLump(painter, lump, 1 - 0.6 * t, 1, index, 1 - 0.8 * t);
    scatter(painter, lump.at, 1 + 3 * t, 2, 1, 50 + index, 0.9 * (1 - t));
  }
};

/** How far down the face the brow drops, px. */
const BROW_DROP = 7;

/** Conviction's cure: the brow drops down the face and is gone. */
const paintBrowDrop: Gift = (painter, body, t) => {
  const brow = browOf(body);
  const at = { x: brow.at.x, y: brow.at.y + BROW_DROP * t };
  layLump(painter, { ...brow, at, angle: 0.25 * t }, 1 - 0.3 * t, 1, 0, 1 - 0.9 * t);
  scatter(painter, at, 1 + 3 * t, 3, 1, 60, 0.9 * (1 - t));
};

/** The one moment of a gift held under reduced motion: half done. */
const GIFT_STILL = 0.5;

/** The impact of `status`'s end on each body `given`, never its cast. */
function giftArt(
  status: keyof typeof MARKS,
  given: (hit: Pick<ImpactHit, "healed" | "removedIds">) => boolean,
  paint: Gift,
): ImpactArt {
  return {
    takes: (strike) => !strike.casterApplied.includes(status) && strike.hits.some(given),
    life: (frame) => (frame.reducedMotion ? STILL_FLASH : CRUMBLE_SECONDS),
    paintGround: none,
    paintAir(painter, frame) {
      const t = frame.reducedMotion ? GIFT_STILL : clamp01(frame.age / CRUMBLE_SECONDS);
      for (const { at, tall } of frame.hits.filter(given)) {
        paint(painter, { at, tall, radius: ACTOR_RADIUS }, t);
      }
    },
    bounds: boundsAround,
  };
}

const SINK = giftArt("vital-boon", ({ healed }) => healed > 0, paintSink);
const DROP: ImpactArt = {
  ...giftArt("conviction", ({ removedIds }) => removedIds.some(isCondition), paintBrowDrop),
  removalHits: true,
};

// --- The tooth: Pious Concentration --------------------------------------------------------

/** The lump's place round the band off `facing`, 0.3 rad past either outer steel tooth, and its half axes, px. */
export const SAND_TOOTH_TURNS = [TEETH_TURN - 0.75, TEETH_TURN + 0.75] as const;
const SAND_TOOTH = { long: 2.6, deep: 2.2 } as const;

/** The sand tooth's middle: beside where the steel teeth stand on this facing, clear of the bodies' lines. */
function sandToothAt(frame: OnBodyFrame): { readonly at: Point; readonly way: Point } {
  const facing = teethPlace(frame, frame.at, "tooth")?.facing ?? snapped(frame.facing);
  const bodies = meleeBodies(frame);
  const slot = (angle: number) => {
    const way = turn(facing, angle);
    return { way, at: step(frame.at, way, frame.radius + STANCE_BAND_OFFSET * scaleOf(frame)) };
  };
  const [first, second] = SAND_TOOTH_TURNS;
  const other = slot(second);
  const near = slot(first);
  const clears = ({ at }: { readonly at: Point }): boolean =>
    clearOf(around(at, SAND_TOOTH.long * scaleOf(frame)), bodies);
  return !clears(near) && clears(other) ? other : near;
}

function paintSandTooth(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const { at, way } = sandToothAt(frame);
  const angle = Math.atan2(way.y, way.x) + Math.PI / 2;
  const scale = scaleOf(frame);
  layLump(painter, { at, angle, ...SAND_TOOTH }, scale * formed, scale, 0, alpha);
}

const PIOUS_CONCENTRATION: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    if (holds(frame)) {
      paintSandTooth(painter, frame, formedOf(frame), 1);
    }
  },
  bounds: bodyBounds(1, 8),
  // As every stance's marks: gone at once under reduced motion.
  end: {
    seconds: FADE_SECONDS,
    paint(painter, frame, t) {
      if (!frame.reducedMotion) {
        paintSandTooth(painter, frame, 1, 1 - t);
      }
    },
  },
};

// Earth Prayers, the vows that answer (D2).

/** Her own body, as a mark lies on it, where a strike's caster stands. */
const herBody = (at: Point): Body => ({ at, tall: 2 * ACTOR_RADIUS, radius: ACTOR_RADIUS });

/** The angle at `at` toward `to`. */
const toward = (at: Point, to: Point): number => Math.atan2(to.y - at.y, to.x - at.x);

/** Round the caster's hand, for an art drawn at her feet. */
const casterBounds = (hand: Point) => boundsAround(hand.x, hand.y, ACTOR_RADIUS);
/** Round a hit, for an art that flies farther than `bounds` holds. */
const hitBounds = (at: Point) => boundsAround(at.x, at.y, ACTOR_RADIUS);

// --- The arc: Vow of Strength --------------------------------------------------------------

/** How long the arc runs, s, the share of it before it fades, and its reach, u: the splash's. */
export const ARC_SECONDS = 0.3;
const ARC_WHOLE = 0.7;
export const ARC_REACH = AREA_ADJACENT;
/** Its grains, how far off the line they lie, and how long the tails behind them are, px. */
const ARC_GRAINS = 34;
const ARC_OFF = 1.7;
const ARC_TAIL = 5;

/** The arc `out` px from `feet`: the reap's own path, had it struck one body there on her facing. */
const arcAt = (feet: Point, facing: Point, out: number): readonly Point[] =>
  reapPath(feet, [step(feet, facing, out)], 1).points;

/** Every swing's: an open arc of sand along the reap, out to all it splashes, struck or missed. */
const ARC: ImpactArt = {
  takes: ({ casterApplied }) => !casterApplied.includes("vow-of-strength"),
  life: (frame) => (frame.reducedMotion ? STILL_FLASH : ARC_SECONDS),
  paintGround(painter, frame) {
    const { casterFeet: feet, shoutedFrom, reducedMotion: still, seed } = frame;
    if (feet === undefined || shoutedFrom === undefined || frame.age >= ARC.life(frame)) {
      return;
    }
    const t = still ? 1 : frame.age / ARC_SECONDS;
    const alpha = still ? 1 : clamp01((1 - t) / (1 - ARC_WHOLE));
    const line = arcAt(feet, shoutedFrom.facing, ACTOR_RADIUS + (ARC_REACH - ACTOR_RADIUS) * t);
    // The line under the grains carries the arc on pale floors, as the cast ring's does.
    stroke(painter, line, 2.6, SAND.edge, 0.35 * alpha);
    stroke(painter, line, 1.5, SAND.dark, 0.8 * alpha);
    for (let grain = 0; grain < ARC_GRAINS; grain += 1) {
      const along = ((grain + noise(seed, 3 * grain)) / ARC_GRAINS) * (line.length - 1);
      const from = line[Math.floor(along)] ?? feet;
      const on = lerpPoint(from, line[Math.ceil(along)] ?? from, along % 1);
      const angle = toward(feet, on);
      const at = polar(on, (2 * noise(seed, 3 * grain + 1) - 1) * ARC_OFF, angle);
      if (!still && grain % 2 === 0) {
        stroke(painter, [polar(at, -ARC_TAIL, angle), at], 0.7, SAND.dark, 0.7 * alpha);
      }
      painter.fillStyle(SAND.face, alpha);
      painter.fillCircle(at.x, at.y, 0.75 + 0.45 * noise(seed, 3 * grain + 2));
    }
  },
  paintAir: none,
  bounds: boundsAround,
  casterBounds,
};

// --- The shards: Sand Shards ---------------------------------------------------------------

/** How long a shard flies, s, how long it lies where it landed, and the share of that over which it goes. */
export const SHARD_FLIGHT = 0.15;
export const SHARD_SECONDS = 0.3;
const SHARD_FADE = 0.3;
/** How much of its way its tail is, and the grains shed along it. */
const SHARD_TRAIL = 0.35;
const SHARD_SHED = 2;

/** A shard `t` of its way from `from` to `to`, point first. */
function paintShard(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  t: number,
  seed: number,
): void {
  const angle = toward(from, to);
  const at = lerpPoint(from, to, t);
  const back = lerpPoint(from, to, Math.max(0, t - SHARD_TRAIL));
  stroke(painter, [back, at], 1.6, SAND.dark, 0.5);
  stroke(painter, [back, at], 0.7, SAND.face, 0.8);
  painter.fillStyle(SAND.face, 0.9);
  for (let grain = 0; grain < SHARD_SHED; grain += 1) {
    const on = lerpPoint(back, at, noise(seed, 3 * grain));
    const off = polar(on, 1.6 * noise(seed, 3 * grain + 1), TURN * noise(seed, 3 * grain + 2));
    painter.fillCircle(off.x, off.y, 0.6);
  }
  paintThorn(painter, polar(at, -2.2, angle), angle, 5.6, 1.3, 1, 1);
}

/** A hit's: a shard straight from the struck foe to each one beside it, stuck across its near rim. */
const SHARDS: ImpactArt = {
  fromSwing: true,
  takes: ({ casterApplied, hits }) => !casterApplied.includes("sand-shards") && hits.length > 0,
  life: (frame) => (frame.reducedMotion ? STILL_FLASH : SHARD_FLIGHT + SHARD_SECONDS),
  paintGround: none,
  paintAir(painter, frame) {
    const from = frame.source ?? frame.casterFeet;
    if (from === undefined) {
      return;
    }
    const since = frame.reducedMotion ? 0 : frame.age - SHARD_FLIGHT;
    for (const [index, hit] of frame.hits.entries()) {
      if (since < 0) {
        const to = nearRim(hit, from);
        const t = frame.age / SHARD_FLIGHT;
        paintShard(painter, nearRim({ at: from }, to), to, t, frame.seed + index);
      } else {
        const angle = toward(hit.at, from);
        const butt = polar(hit.at, 0.9 * ACTOR_RADIUS + 2.2, angle);
        const alpha = clamp01((1 - since / SHARD_SECONDS) / SHARD_FADE);
        paintThorn(painter, butt, angle + Math.PI, 6.8, 1.5, 1, alpha);
      }
    }
  },
  bounds: boundsAround,
  hitBounds,
  casterBounds,
  sourceBounds: hitBounds,
};

// --- The catch: Shield of Force ------------------------------------------------------------

/** How long a piece of the buckler flies, s, and how long the crack and the dust under it take to go. */
export const CATCH_FLIGHT = 0.15;
export const CATCH_SECONDS = 0.6;
/** The crack's reach, px, and its rays: a knockdown's. */
const CATCH_CRACK = 26;
const CATCH_RAYS = 7;

/** The block's: a piece of the buckler to each attacker, Earth's knockdown under it; with none near, its three pieces at her side. */
const CATCH: ImpactArt = {
  takes: ({ casterExpired }) => casterExpired.includes("shield-of-force"),
  life(frame) {
    if (frame.reducedMotion || frame.hits.length === 0) {
      return CRUMBLE_SECONDS;
    }
    return CATCH_FLIGHT + CATCH_SECONDS;
  },
  paintGround(painter, frame) {
    const { casterFeet: feet, reducedMotion: still } = frame;
    if (frame.age >= CATCH.life(frame)) {
      return;
    }
    if (frame.hits.length === 0 && feet !== undefined) {
      const her = herBody(feet);
      const t = still ? CRUMBLE_STILL : frame.age / CRUMBLE_SECONDS;
      paintDrops(painter, her, bucklerPieces(her), t);
    }
    const t = still ? 0 : (frame.age - CATCH_FLIGHT) / CATCH_SECONDS;
    if (t < 0) {
      return;
    }
    for (const [index, { at, knocked }] of frame.hits.entries()) {
      if (knocked) {
        const seed = 23 * frame.seed + index;
        paintCrack(painter, at, CATCH_CRACK, CATCH_RAYS, 1 - clamp01(2 * t - 1), seed);
        paintDustRing(painter, at, still ? 1 : easeOut(clamp01(t / 0.6)), 1 - t);
        if (!still) {
          dustPuff(painter, at, 18, t, seed);
        }
      }
    }
  },
  paintAir(painter, frame) {
    const feet = frame.casterFeet;
    if (feet === undefined || (!frame.reducedMotion && frame.age >= CATCH_FLIGHT)) {
      return;
    }
    const from = polar(feet, ACTOR_RADIUS + BUCKLER_MIDDLE, Math.PI);
    for (const [index, hit] of frame.hits.entries()) {
      const to = nearRim(hit, from);
      if (frame.reducedMotion) {
        paintLump(painter, to, toward(from, to), 3.6, 2.6, 1, SAND, 0);
      } else {
        paintPiece(painter, from, to, frame.age / CATCH_FLIGHT, frame.seed + index);
      }
    }
  },
  bounds: boundsAround,
  hitBounds,
  casterBounds,
  casterExpiredOnly: true,
};

// --- The gift: Signet of Pious Light -------------------------------------------------------

/** How long the piece takes to sink into the ally, s, after its flight. */
export const GIFT_SECONDS = 0.4;

/** The spend's: the release's ring at her feet, and one piece to the ally it healed, which takes it in. */
const GIFT: ImpactArt = {
  takes: ({ casterRemoved }) => casterRemoved.length > 0,
  life: (frame) => (frame.reducedMotion ? STILL_FLASH : FLIGHT_SECONDS + GIFT_SECONDS),
  paintGround: none,
  paintAir(painter, frame) {
    const { age, casterFeet: feet, reducedMotion: still } = frame;
    if (feet === undefined || frame.casterRemoved.length === 0 || age >= GIFT.life(frame)) {
      return;
    }
    const strength = reapAlpha(age, still);
    if (strength > 0) {
      paintRelease(painter, feet, bodiesOf(frame), releaseTravel(age, still), strength);
    }
    for (const hit of frame.hits.filter(({ healed, targeted }) => healed > 0 || targeted)) {
      // Her own piece has nowhere to fly: it lies on the front of her hem and sinks.
      const own = hit.at.x === feet.x && hit.at.y === feet.y;
      const t = still ? 0 : (age - FLIGHT_SECONDS) / GIFT_SECONDS;
      if (t < 0 && !own) {
        const to = nearRim(hit, feet);
        paintPiece(painter, nearRim({ at: feet }, to), to, age / FLIGHT_SECONDS, frame.seed);
      } else {
        const angle = own ? Math.PI / 2 : toward(hit.at, feet);
        const sunk = clamp01(t);
        const at = polar(hit.at, (0.95 - 0.25 * sunk) * ACTOR_RADIUS, angle);
        const piece = { at, angle: angle + Math.PI / 2, long: 3.2, deep: 2.3 };
        layLump(painter, piece, 1 - 0.4 * sunk, 1, 0, 1 - 0.7 * sunk);
      }
    }
  },
  bounds: boundsAround,
  hitBounds,
  casterBounds,
  // An ally at full health gets no heal: what she spent goes all the same.
  emptyTarget: true,
};

export const EARTH_VOWS_SIGNATURES: SignatureTable = {
  "dervish.mystic-regeneration": { onBody: wornMark(MARKS["mystic-regeneration"]) },
  "dervish.fleeting-stability": { onBody: wornMark(MARKS["fleeting-stability"]) },
  "dervish.vital-boon": capped({ onBody: wornMark(MARKS["vital-boon"]), impact: SINK }),
  "dervish.conviction": capped({ onBody: wornMark(MARKS.conviction), impact: DROP }),
  "dervish.vow-of-strength": capped({
    onBody: wornMark(MARKS["vow-of-strength"]),
    impact: ARC,
  }),
  "dervish.sand-shards": capped({ onBody: wornMark(MARKS["sand-shards"]), impact: SHARDS }),
  [SHIELD_OF_FORCE]: capped({ onBody: wornMark(MARKS["shield-of-force"]), impact: CATCH }),
  "dervish.pious-concentration": { onBody: PIOUS_CONCENTRATION },
  "dervish.signet-of-pious-light": capped({ impact: GIFT }),
};
