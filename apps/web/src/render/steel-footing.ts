/**
 * The Steel footing (#5616), after `docs/art/5273-steel-footing-study.md`:
 * board K, Tactics, the Warrior keeping its feet. The worn half:
 *
 * - **The footing mark** (Balanced Stance, Steady Stance worn): one
 *   iron-outlined steel sole along the bottom of B's band, ±0.38 rad round
 *   screen down whatever `facing`, r+0.2..r+2.4, lit on its outer edge,
 *   with cleats under it to r+3.6: Balanced's two at its ends, Steady's one
 *   anchor in its middle and A's gold hairline along it. It stops where
 *   B's plate would begin, and keeps off J's flanks and the top. In game
 *   both read only as "the band weighted at its bottom"; which stance is
 *   worn is the status icon's to say.
 * - **The drill** (Soldier's Stance, Soldier's Speed worn): B's teeth and
 *   B's stride, unchanged in shape and place, lit with a spark-white tick
 *   on each tip while the body wears a shout or chant, the whole mark at
 *   40% while it wears none. A state, never a guess at when a shout landed.
 *
 * Taken, B's taking ring; ended, B's spend or fade, from the mark's own
 * alpha. Steady's stop pays its Energy with A's glint, on the trigger's
 * message; Healing Signet's heal is C's breath.
 *
 * The blows (#5617):
 *
 * - **The blows** (Thrill of Victory, Soldier's Strike, Desperation Blow,
 *   Drunken Blow): A's plain, quick and heavy blow on every struck foe hit,
 *   never on the Warrior's own, the edge held out of the crowd's bands too;
 *   E's crit mark on the point of the bite.
 * - **The condition** (Desperation, Drunken): A's wound for a Deep Wound, H's
 *   vein for a Bleeding and H's parted tendon for a Crippled, on H's chest
 *   line without H's blade; nothing of ours for a Weakness.
 * - **The self-fall** (Desperation, Drunken): A's fall under the Warrior's
 *   own hit (its feet the Warrior's), in the blow's strike, its ticks thrown
 *   away from the foe, with K's clamp: flattened about the feet to 1, 0.75
 *   or 0.55, the first at which A's rim clears every band, never less, then
 *   cut by segment where a band still holds it. The two falls are one look.
 * - **The push** (Shove, elite): H's lead-in, a blunt level ram with two
 *   chevrons and the gold hairline, a flat palm on the foe's near rim; at
 *   the chest, raised 3 u from due north, else the waist, else the knee,
 *   else left out. Then A's fall under the foe, clamped, when it went down.
 *
 * No amount drives a look.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { capped } from "./signature-kit.js";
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
  blowAlpha,
  blowImpact,
  type Blow,
  FALL_AT,
  FALL_SECONDS,
  floorAlpha,
  gash,
  handBounds,
  HEAVY,
  HEAVY_BITE,
  LIGHT,
  type Payoff,
  PLAIN,
  STAMP_SECONDS,
  strikeBounds,
  struck,
  swingOf,
  TRIGGER_GLINT,
} from "./steel-blows.js";
import { DIM, shouted } from "./steel-blocks.js";
import { BREATH } from "./steel-signets.js";
import { paintCritFlash } from "./steel-sweeps.js";
import {
  cutOf,
  leadOf,
  MARK_REACH,
  overAny,
  paintLead,
  paintTendon,
  SPLASH_DROPS,
  vein,
} from "./steel-swords.js";
import {
  paintStride,
  paintTaken,
  paintTeeth,
  STANCE_REACH,
  stanceEnd,
  strideTip,
  teethTips,
  THROWN,
  type StanceMarks,
} from "./steel-stances.js";
import {
  along,
  type BarBody,
  biteAt,
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  IRON,
  overBand,
  paintFall,
  SPARK,
  type StampClamp,
  stampRing,
  star,
  step,
  STEEL,
  STEEL_EDGE,
  stroke,
  SWING_REACH,
} from "./steel-vocab.js";

/** The two footing marks: Balanced's two cleats, Steady's anchor and hairline. */
export type FootKind = "balanced" | "steady";

/** The sole's half span round straight down, rad: it ends where B's plate (π/4 ± 0.42) would begin. */
export const SOLE = 0.38;
/** Screen down. */
const DOWN = Math.PI / 2;
/** The sole's inner and outer edges past the body's rim, u. */
export const SOLE_IN = 0.2;
export const SOLE_OUT = 2.4;
/** How far past the rim the cleats reach, u. */
export const CLEAT = 3.6;
/** Where Steady's gold hairline runs, past the rim, u. */
const HAIR_AT = 1.3;
/** Balanced's cleats: their half-width at the root and how far in from the sole's ends, rad. */
const END_CLEAT = 0.07;
/** Steady's anchor's half-width at the root, rad. */
const ANCHOR = 0.11;
/** How many steps the sole's arcs take. */
const ARC_STEPS = 10;

const OUTLINE = 0.8;
const EDGE = 0.6;
const CLEAT_EDGE = 0.5;
const HAIR = 0.5;

/** The drill's lit tick: a six-point spark on each tip, u across. */
export const TICK = 1.6;

function round(angle: number): Point {
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

/** A point round feet `at`, `past` the rim of `radius`, at screen angle `angle`. */
function on(at: Point, radius: number, past: number, angle: number): Point {
  return step(at, round(angle), radius + past);
}

/** An arc across the sole's span, `past` the rim, its ends left off when `inner`. */
function soleArc(at: Point, radius: number, past: number, inner = false): Point[] {
  const points: Point[] = [];
  for (let index = inner ? 1 : 0; index <= (inner ? ARC_STEPS - 1 : ARC_STEPS); index += 1) {
    points.push(on(at, radius, past, DOWN - SOLE + (index / ARC_STEPS) * SOLE * 2));
  }
  return points;
}

/** Iron-outlined steel. */
function skin(painter: SignaturePainter, points: readonly Point[], alpha: number): void {
  painter.fillStyle(STEEL, alpha);
  painter.fillPoints(points, true);
  painter.lineStyle(OUTLINE, IRON, alpha);
  painter.strokePoints(points, true);
}

/** A cleat under the sole at `angle`, `half` rad wide at its root, lit on its foot. */
function paintCleat(
  painter: SignaturePainter,
  at: Point,
  radius: number,
  angle: number,
  half: number,
  alpha: number,
): void {
  const points = [
    on(at, radius, SOLE_OUT - 0.2, angle - half),
    on(at, radius, CLEAT, angle - half * 0.35),
    on(at, radius, CLEAT, angle + half * 0.35),
    on(at, radius, SOLE_OUT - 0.2, angle + half),
  ];
  skin(painter, points, alpha);
  stroke(painter, points.slice(1, 3), CLEAT_EDGE, STEEL_EDGE, alpha);
}

/** The footing mark round feet `at`: the sole, its cleats, and Steady's hairline. */
export function paintFooting(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  kind: FootKind,
  at: Point,
  alpha: number,
): void {
  const r = frame.radius;
  const outer = soleArc(at, r, SOLE_OUT);
  // The cleats first, so the sole lies over their roots.
  if (kind === "balanced") {
    paintCleat(painter, at, r, DOWN - SOLE + END_CLEAT, END_CLEAT, alpha);
    paintCleat(painter, at, r, DOWN + SOLE - END_CLEAT, END_CLEAT, alpha);
  } else {
    paintCleat(painter, at, r, DOWN, ANCHOR, alpha);
  }
  skin(painter, [...soleArc(at, r, SOLE_IN), ...outer.slice().reverse()], alpha);
  stroke(painter, outer.slice(1, ARC_STEPS), EDGE, STEEL_EDGE, alpha);
  if (kind === "steady") {
    stroke(painter, soleArc(at, r, HAIR_AT, true), HAIR, ELITE_GOLD, alpha);
  }
}

/** The two drills: Soldier's Stance's teeth, Soldier's Speed's stride. */
export type DrillKind = "teeth" | "stride";

/** The drill round feet `at`: B's mark, lit with a tick on each tip while shouted, else at 40%. */
export function paintDrill(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  kind: DrillKind,
  at: Point,
  alpha: number,
): void {
  const lit = shouted(frame.worn);
  const a = alpha * (lit ? 1 : DIM);
  if (kind === "teeth") {
    paintTeeth(painter, frame, at, "tooth", true, a);
  } else {
    paintStride(painter, frame, at, false, a);
  }
  if (lit) {
    const tips = kind === "teeth" ? teethTips(frame, at, "tooth") : strideTip(frame, at);
    for (const tip of tips) {
      star(painter, tip, TICK / 2, SPARK, a, 6);
    }
  }
}

/** A footing stance's bounds: B's teeth and stride, the tick past them, and the spend's throw. */
function footingBounds(x: number, y: number, _tall: number, radius: number) {
  const reach = radius + STANCE_REACH + TICK / 2 + THROWN + OUTLINE;
  return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
}

/** A worn stance of board K: `marks` in the band, B's taking ring, and B's end from the marks' own alpha. */
function wornFooting(marks: StanceMarks): OnBodyArt {
  return {
    paintUnder() {
      // The marks are in the band.
    },
    paintOver(painter, frame) {
      marks(painter, frame, frame.at, 1);
      paintTaken(painter, frame);
    },
    bounds: footingBounds,
    end: stanceEnd(marks),
  };
}

/** Healing Signet (#5616): C's breath, at the caster's hit a heal gave health. */
export const HEALING_SIGNET: SkillSignature = { impact: BREATH };
/** Balanced Stance (#5616): the sole with two cleats. */
export const BALANCED_STANCE: SkillSignature = {
  onBody: wornFooting((painter, frame, at, alpha) => {
    paintFooting(painter, frame, "balanced", at, alpha);
  }),
};
/** Steady Stance (#5616): the sole with the anchor and the gold hairline; its stop's Energy, A's glint. */
export const STEADY_STANCE = capped({
  onBody: wornFooting((painter, frame, at, alpha) => {
    paintFooting(painter, frame, "steady", at, alpha);
  }),
  impact: TRIGGER_GLINT,
});
/** Soldier's Stance (#5616): B's three teeth, the middle gold-haired, lit with a shout or chant. */
export const SOLDIERS_STANCE: SkillSignature = {
  onBody: wornFooting((painter, frame, at, alpha) => {
    paintDrill(painter, frame, "teeth", at, alpha);
  }),
};
/** Soldier's Speed (#5616): B's stride, lit with a shout or chant. */
export const SOLDIERS_SPEED: SkillSignature = {
  onBody: wornFooting((painter, frame, at, alpha) => {
    paintDrill(painter, frame, "stride", at, alpha);
  }),
};

// --- Board K2, the blows (#5617) ---------------------------------------------------------

/** K's clamp: the fall flattened about the feet to the first of these at which A's rim clears every band, never less. */
export const FLATTENS = [1, 0.75, 0.55] as const;
/** The least flatten: in a crowd, what still lies in a band is cut away, never shrunk further. */
export const FLAT_LEAST = 0.55;
/** How far round a fall's point the clamp looks: half A's 1.6 rim and ticks. */
const CUT_REACH = 0.8;

/** The push's ram: its length and half thickness, and where its lit top line runs, u. */
export const RAM = 12;
export const RAM_HALF = 2.4;
const RAM_LIT = 0.55;
/** Where the ram's two chevrons sit along it, and their half size, u. */
export const CHEVRONS = [0.3, 0.62] as const;
const CHEVRON = 1.8;
/** The flat palm: its half height, how deep it stands back from its face, and how far in from the near rim it presses, u. */
export const PALM = 5.5;
const PALM_DEEP = 2.2;
export const PALM_IN = 1.5;
/** Where the ram meets the palm, back from its face, u. */
const RAM_END = 1.8;
/** The push raised over the chest, when the foe stands in the Warrior's own band, u. */
export const RAISE = 3;
/** How far round the ram and the palm the bands are kept off, u. */
const PUSH_REACH = 1.5;
/** The contact dot's radius, u. */
const CONTACT = 0.9;

/** Whether a mark of `reach` round `p` lies over the r+8 line of any of `bodies`. */
function overBodies(p: Point, reach: number, bodies: readonly BarBody[]): boolean {
  return bodies.some((body) =>
    [-reach, reach].some((dx) => overBand({ x: p.x + dx, y: p.y - reach }, body)),
  );
}

/**
 * Whether `hit` is the Warrior's own: its knockdown in the blow's own
 * message, keyed on its feet being the Warrior's (both lifted feet), never
 * on `casterDown`.
 */
export function ownHit(frame: ImpactFrame, hit: ImpactHit): boolean {
  return hit.at.x === frame.casterFeet?.x && hit.at.y === frame.casterFeet.y;
}

/** Every body in the frame whose bars a fall keeps out of: the Warrior and every hit. */
function everyBody(frame: ImpactFrame): BarBody[] {
  const hits = frame.hits.map((each) => ({ at: each.at, tall: each.tall }));
  return frame.casterFeet === undefined
    ? hits
    : [{ at: frame.casterFeet, tall: CASTER_TALL }, ...hits];
}

/**
 * The bodies a mark on the foe `hit` is held under: the foe, and the
 * Warrior and every other hit but one whose band the foe's chest already
 * stands in, where the blow lands on it over that line (as board H).
 */
function heldBy(frame: ImpactFrame, hit: ImpactHit): BarBody[] {
  const chest = chestAt(hit.at, hit.tall);
  const foe = { at: hit.at, tall: hit.tall };
  return [foe, ...everyBody(frame).filter((body) => body.at !== hit.at && !overBand(chest, body))];
}

/**
 * K's clamp on A's fall at `feet`, thrown from `from`: flattened about the
 * feet to the first of `FLATTENS` at which A's rim clears every body's band,
 * never below `FLAT_LEAST`; then whatever still lies in a band is cut.
 */
export function clampOf(feet: Point, from: Point, bodies: readonly BarBody[]): StampClamp {
  const keep = (p: Point): boolean => !overBodies(p, CUT_REACH, bodies);
  const flat = FLATTENS.find((k) => stampRing(feet, from, 2, k).rim.every(keep)) ?? FLAT_LEAST;
  return { flat, keep };
}

/** A's fall at `feet`, its ticks thrown away from `from`, with A's timing and K's clamp. */
export function paintClampedFall(
  painter: SignaturePainter,
  frame: ImpactFrame,
  feet: Point,
  from: Point,
): void {
  const age = frame.reducedMotion ? 0 : frame.age - FALL_AT;
  const alpha = age < 0 ? 0 : floorAlpha(age, FALL_SECONDS - FALL_AT, frame.reducedMotion);
  if (alpha > 0) {
    paintFall(painter, feet, from, frame.seed, alpha, clampOf(feet, from, everyBody(frame)));
  }
}

/**
 * Where the self-fall's ticks are thrown from: the foe the blow targeted;
 * with no foe hit (a block or a miss), a point ahead along the Warrior's
 * own `facing`, so they fall back from it.
 */
export function selfFallFrom(frame: ImpactFrame, own: ImpactHit): Point {
  const foe = frame.hits.find((each) => each.targeted && !ownHit(frame, each));
  return foe?.at ?? step(own.at, own.facing, SWING_REACH);
}

/** The self-fall: A's fall, clamped, under the Warrior's own fallen hit, in the blow's own strike. */
export function paintSelfFall(painter: SignaturePainter, frame: ImpactFrame): void {
  for (const own of frame.hits) {
    if (own.knocked && ownHit(frame, own)) {
      paintClampedFall(painter, frame, own.at, selfFallFrom(frame, own));
    }
  }
}

/** E's crit mark on a critted foe hit: the flash on the point of A's bite of `blow`, held off every band. */
export function critOn(blow: Blow): Payoff {
  return (painter, frame, hit, swing) => {
    const alpha = blowAlpha(frame.age, frame.reducedMotion);
    if (!hit.critical || alpha <= 0) {
      return;
    }
    const bite = biteAt(swing.chest, swing.centre);
    const at = step(bite, along(swing.centre, bite), 2 * blow.bite);
    if (!overBodies(at, MARK_REACH, heldBy(frame, hit))) {
      paintCritFlash(painter, at, 1, alpha);
    }
  };
}

/**
 * The rolled condition's mark, over the renderer's cue: A's wound for a
 * Deep Wound; H's vein for a Bleeding and H's parted tendon for a Crippled,
 * on H's level line through the chest, without H's blade; none for a
 * Weakness.
 */
export const condition: Payoff = (painter, frame, hit, swing) => {
  gash(painter, frame, hit, swing);
  const alpha = blowAlpha(frame.age, frame.reducedMotion);
  const bleeds = hit.applied.includes("bleeding");
  const cripples = hit.applied.includes("crippled");
  if (alpha <= 0 || (!bleeds && !cripples)) {
    return;
  }
  const cut = cutOf(frame, hit, {});
  vein(painter, frame, hit, cut, alpha);
  if (cripples) {
    paintTendon(painter, cut, alpha);
  }
};

/** Every payoff of `payoffs`, in turn. */
function each(...payoffs: readonly Payoff[]): Payoff {
  return (painter, frame, hit, swing) => {
    for (const payoff of payoffs) {
      payoff(painter, frame, hit, swing);
    }
  };
}

/** The other hits a blow's edge onto `hit` keeps out of: all but one whose band the foe's chest stands in. */
function crowdOf(frame: ImpactFrame, hit: ImpactHit): BarBody[] {
  const chest = chestAt(hit.at, hit.tall);
  return frame.hits.filter((other) => other !== hit && !overBand(chest, other));
}

/**
 * A K blow: A's `blow` on every struck foe hit, never on the Warrior's own,
 * its edge held out of the crowd's bands too, with E's crit mark.
 */
function footingBlow(blow: Blow, payoff?: Payoff): ImpactArt {
  const crit = critOn(blow);
  return blowImpact(blow, payoff === undefined ? crit : each(payoff, crit), ownHit, crowdOf);
}

/** The two falls' one look: A's heavy blow and the condition on the foe, and the self-fall under the Warrior. */
function fallingBlow(): ImpactArt {
  const blow = footingBlow(HEAVY_BLOW, condition);
  return {
    ...blow,
    paintGround(painter, frame) {
      blow.paintGround(painter, frame);
      paintSelfFall(painter, frame);
    },
    hitBounds: (at) => strikeBounds(at.x, at.y),
  };
}

/** The push onto one foe, as drawn: its way, the ram's line and its two ends, and the lead-in. */
export interface Push {
  /** Which way it pushes, -1 west, 1 east. */
  readonly way: number;
  /** The ram's height. */
  readonly y: number;
  /** The ram's back end, where the lead-in arrives. */
  readonly root: Point;
  /** The palm's face, pressed to the foe's near rim. */
  readonly tip: Point;
  readonly lead: readonly Point[];
}

/** The ram's and the palm's outline, and points along their sides, for the band test. */
function pushOutline(way: number, root: Point, tip: Point): Point[] {
  const y = tip.y;
  const points: Point[] = [];
  for (let index = 0; index <= 6; index += 1) {
    const x = root.x + ((tip.x - root.x) * index) / 6;
    points.push({ x, y: y - RAM_HALF }, { x, y: y + RAM_HALF });
  }
  for (let index = 0; index <= 4; index += 1) {
    const dy = PALM * (index / 2 - 1);
    points.push({ x: tip.x, y: y + dy }, { x: tip.x - way * PALM_DEEP, y: y + dy });
  }
  return points;
}

/**
 * The push onto `hit`: on H's slash line, from the Warrior's side, at the
 * first of the chest, the waist and the knee whose ram and palm clear every
 * band, raised 3 u over the chest first where the foe stands in the
 * Warrior's own band (the foe due north). None if none clears.
 */
export function pushOf(frame: ImpactFrame, hit: ImpactHit): Push | undefined {
  const cut = cutOf(frame, hit, {});
  const way = cut.way;
  const chest = chestAt(hit.at, hit.tall);
  const north =
    frame.casterFeet !== undefined && overBand(chest, { at: frame.casterFeet, tall: CASTER_TALL });
  const heights = [
    ...(north ? [cut.y - RAISE] : []),
    ...SPLASH_DROPS.map((drop) => cut.centre.y + drop),
  ];
  for (const y of heights) {
    const tip = { x: hit.at.x - way * (ACTOR_RADIUS - PALM_IN), y };
    const root = { x: tip.x - way * RAM, y };
    if (pushOutline(way, root, tip).some((p) => overAny(p, PUSH_REACH, cut.bands))) {
      continue;
    }
    const lead =
      frame.caster === undefined || frame.casterFeet === undefined
        ? []
        : leadOf(frame.caster, root, way, cut.bands);
    return { way, y, root, tip, lead };
  }
  return undefined;
}

/**
 * The push: H's lead-in, then the blunt level ram, iron-outlined steel lit
 * along its top, two iron chevrons on it pointing in and, for an `elite`, A's
 * gold hairline, ending on the flat palm pressed to the foe's near rim, its
 * face lit, a spark at the contact.
 */
export function paintPush(
  painter: SignaturePainter,
  push: Push,
  alpha: number,
  elite: boolean,
): void {
  const { way, y, root, tip } = push;
  paintLead(painter, push.lead, alpha);
  const back = tip.x - way * RAM_END;
  skin(
    painter,
    [
      { x: root.x, y: y - RAM_HALF },
      { x: back, y: y - RAM_HALF },
      { x: back, y: y + RAM_HALF },
      { x: root.x, y: y + RAM_HALF },
    ],
    alpha,
  );
  stroke(
    painter,
    [
      { x: root.x + way * 0.5, y: y - RAM_HALF * RAM_LIT },
      { x: back, y: y - RAM_HALF * RAM_LIT },
    ],
    EDGE,
    STEEL_EDGE,
    alpha,
  );
  if (elite) {
    stroke(
      painter,
      [
        { x: root.x + way, y: y + 0.3 },
        { x: back, y: y + 0.3 },
      ],
      HAIR,
      ELITE_GOLD,
      alpha,
    );
  }
  for (const k of CHEVRONS) {
    const x = root.x + way * RAM * k;
    stroke(
      painter,
      [
        { x, y: y - CHEVRON },
        { x: x + way * CHEVRON, y },
        { x, y: y + CHEVRON },
      ],
      0.7,
      IRON,
      alpha,
    );
  }
  skin(
    painter,
    [
      { x: tip.x - way * PALM_DEEP, y: y - PALM },
      { x: tip.x, y: y - PALM + 0.6 },
      { x: tip.x, y: y + PALM - 0.6 },
      { x: tip.x - way * PALM_DEEP, y: y + PALM },
    ],
    alpha,
  );
  stroke(
    painter,
    [
      { x: tip.x, y: y - PALM + 1 },
      { x: tip.x, y: y + PALM - 1 },
    ],
    EDGE,
    STEEL_EDGE,
    alpha,
  );
  painter.fillStyle(SPARK, 0.9 * alpha);
  painter.fillCircle(tip.x, y, CONTACT);
}

/** Shove's impact: the push on every struck foe, then A's fall under it, clamped, when it went down. */
const SHOVE_IMPACT: ImpactArt = {
  life: (frame) => (frame.hits.some((hit) => hit.knocked) ? FALL_SECONDS : STAMP_SECONDS),
  paintGround(painter, frame) {
    for (const hit of struck(frame)) {
      if (hit.knocked && !ownHit(frame, hit)) {
        paintClampedFall(painter, frame, hit.at, swingOf(frame, hit).from);
      }
    }
  },
  paintAir(painter, frame) {
    const alpha = blowAlpha(frame.age, frame.reducedMotion);
    if (alpha <= 0) {
      return;
    }
    for (const hit of struck(frame)) {
      const push = ownHit(frame, hit) ? undefined : pushOf(frame, hit);
      if (push !== undefined) {
        paintPush(painter, push, alpha, true);
      }
    }
  },
  bounds: strikeBounds,
  casterBounds: handBounds,
};

/** A's quick blow, Protector's Strike's; and A's heavy blow, Body Blow's. */
const QUICK_BLOW: Blow = { edge: { short: true }, bite: 1, stamp: LIGHT, quick: true };
const HEAVY_BLOW: Blow = { edge: {}, bite: HEAVY_BITE, stamp: HEAVY };

/** Thrill of Victory (#5617): A's plain blow; its strikes compare amounts, and are cut. */
export const THRILL_OF_VICTORY = capped({ impact: footingBlow(PLAIN) });
/** Desperation Blow and Drunken Blow (#5617): A's heavy blow, the rolled condition's mark, and the self-fall, one strike; one look. */
export const DESPERATION_BLOW = capped({ impact: fallingBlow() });
/** Soldier's Strike (#5617): A's quick blow; its unblockable state is on no field. */
export const SOLDIERS_STRIKE = capped({ impact: footingBlow(QUICK_BLOW) });
/** Shove (#5617, elite): the push, then A's fall under the foe when it went down. */
export const SHOVE = capped({ impact: SHOVE_IMPACT });

export const STEEL_FOOTING_SIGNATURES: SignatureTable = {
  // Tactics: the worn footing (#5616).
  "warrior.healing-signet": HEALING_SIGNET,
  "warrior.balanced-stance": BALANCED_STANCE,
  "warrior.steady-stance": STEADY_STANCE,
  "warrior.soldiers-stance": SOLDIERS_STANCE,
  "warrior.soldiers-speed": SOLDIERS_SPEED,
  // Tactics: the blows (#5617).
  "warrior.thrill-of-victory": THRILL_OF_VICTORY,
  "warrior.desperation-blow": DESPERATION_BLOW,
  "warrior.soldiers-strike": SOLDIERS_STRIKE,
  "warrior.drunken-blow": DESPERATION_BLOW,
  "warrior.shove": SHOVE,
};
