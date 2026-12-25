/**
 * The Assassin's Deadly Arts board F, the thrown daggers and the palms (epic
 * #5273), as the asset-designer's study draws them
 * (docs/art/5273-steel-thrown-study.md, #5953): the three thrown (F1, #5963),
 * Dancing Daggers, Disrupting Dagger and Crippling Dagger, and the palms and
 * the chain readers (F2, #5964), Iron Palm, Mantis Touch, Expunge
 * Enchantments, Vampiric Assault, Impale and Entangling Asp.
 *
 * The thrown blade is A's dagger, point first in the air, a charcoal smear
 * behind its hilt and its flattened shadow on the floor under it: no gold,
 * which is the javelin's. The three of Dancing Daggers leave in one tick on
 * one line, so the fan is the art's: each flies its own lane by its seed.
 * The flight promises nothing, since any shot can be dodged.
 *
 * Landed, the blade stands out of the foe, a third buried, for the hit's
 * 300 ms, and where it stands says the step: at A's chest landing for a hit,
 * laid level across the brow when it interrupted, at the foot line when it
 * crippled. Dancing Daggers leaves A's opening under its three. A shot and
 * its landing are not joined, so a stick's lane is its strike's own seed.
 *
 * A palm is D's open hand, no blade and no blur, and the mark under it says
 * the step: A's opening, A's latch, or nothing under the grasp that strips.
 * Each reader of a chain mark adds one thing to A's and B's art: the drop
 * under a dual that drank, the blade driven down into a dual's two shadows,
 * the coil out of a lead's opening.
 * Keyed on `skillId` only; no amount drives a look.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import { AIR_CAP, capped, clamp01, none, STILL_FLASH } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  ProjectileArt,
  ProjectileFrame,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { strikeBounds, swingOf } from "./steel-blows.js";
import { laidPalmOf, PALM_CAST, paintPalm } from "./steel-crits.js";
import {
  BLADE,
  dual,
  GUARD_WIDE,
  guardEnds,
  HILT_REACH,
  inBands,
  type Landing,
  landingOf,
  latchOf,
  MAIN_HAND,
  OFF_HAND,
  paintBlade,
  paintCloth,
  paintLatch,
  paintOpening,
  paintShadow,
  reach,
  SHADOW,
  thrustAlpha,
  thrustOf,
  thrustOn,
} from "./steel-daggers.js";
import { bandsOf } from "./steel-hammers.js";
import { shotBodies } from "./steel-spears.js";
import {
  along,
  type BarBody,
  CASTER_TALL,
  chestAt,
  STEEL_EDGE,
  step,
  stroke,
  turn,
  WOUND,
} from "./steel-vocab.js";

// --- The thrown blade -------------------------------------------------------------------

/** The smear behind the hilt: its length, half its width there, the least worth drawing, u; and the share of the flight it grows over. */
const SMEAR = 14;
const SMEAR_HALF = 1.6;
const SMEAR_LEAST = 2;
const SMEAR_GROWN = 0.2;
/** How far round the smear the bands are kept off, u. */
const SMEAR_REACH = 0.8;
/** The floor shadow: how far past the hilt it runs, its drop down the screen, half its width, u; its strength. */
const SHADOW_PAST = 4;
const SHADOW_DROP = 2.8;
const SHADOW_HALF = 1.4;
const SHADOW_ALPHA = 0.85;
/** A lane of the fan: how far off the line, u, and how far turned, rad, at mid-flight. */
const LANE = 2.4;
const LANE_TURN = 0.16;
/** What the blade's own width adds round its line, u: the guard's half. */
const BLADE_ROUND = 3;

/** One of the fan's three: left of the line, on it, right of it. */
type Lane = -1 | 0 | 1;

/** The lane a `seed` takes: three in a row take all three. */
export function laneOf(seed: number): Lane {
  const lane = seed % 3;
  return lane === 0 ? -1 : lane === 1 ? 0 : 1;
}

/** Where a thrown blade's tip is on `lane` and the way it points: together at the hand and the entry, apart between. */
export function thrownAt(
  frame: ProjectileFrame,
  lane: Lane,
): { readonly tip: Point; readonly way: Point } {
  const line = { x: Math.cos(frame.heading), y: Math.sin(frame.heading) };
  const fan = lane * Math.sin(Math.PI * clamp01(frame.t));
  return {
    tip: step(frame.at, turn(line, Math.PI / 2), LANE * fan),
    way: turn(line, LANE_TURN * fan),
  };
}

/** The smear: a charcoal taper from the hilt `length` u back along `way`, cut at the first band. */
function paintSmear(
  painter: SignaturePainter,
  hilt: Point,
  way: Point,
  length: number,
  bodies: readonly BarBody[],
  alpha: number,
): void {
  const back = reach(hilt, step(hilt, way, -length), bodies, SMEAR_REACH);
  if (Math.hypot(back.x - hilt.x, back.y - hilt.y) < SMEAR_LEAST) {
    return;
  }
  const side = turn(way, Math.PI / 2);
  paintCloth(painter, [step(hilt, side, SMEAR_HALF), back, step(hilt, side, -SMEAR_HALF)], alpha);
}

/** The blade's line dropped to the floor under it, at half its height on the screen. */
function floorShadow(tip: Point, way: Point): readonly [Point, Point, Point] {
  const flat = (p: Point): Point => ({ x: p.x, y: tip.y + (p.y - tip.y) * 0.5 + SHADOW_DROP });
  const near = flat(tip);
  const far = flat(step(tip, way, -(BLADE + SHADOW_PAST)));
  const across = turn(along(near, far), Math.PI / 2);
  return [near, step(far, across, SHADOW_HALF), step(far, across, -SHADOW_HALF)];
}

/** The box round `points`, grown by `by`. */
function boxOf(points: readonly Point[], by: number): Box {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return {
    left: Math.min(...xs) - by,
    top: Math.min(...ys) - by,
    right: Math.max(...xs) + by,
    bottom: Math.max(...ys) + by,
  };
}

/** The thrown blade in flight, on the lane `laneFor` gives its seed. */
function flight(laneFor: (seed: number) => Lane): ProjectileArt {
  return {
    paintGround(painter, frame) {
      const { tip, way } = thrownAt(frame, laneFor(frame.seed));
      paintCloth(painter, floorShadow(tip, way), SHADOW_ALPHA);
    },
    paintAir(painter, frame) {
      const { tip, way } = thrownAt(frame, laneFor(frame.seed));
      const hilt = step(tip, way, -BLADE);
      if (!frame.reducedMotion) {
        const length = SMEAR * clamp01(frame.t / SMEAR_GROWN);
        paintSmear(painter, hilt, way, length, shotBodies(frame), 1);
      }
      paintBlade(painter, hilt, tip, way, 1, { guard: true, elite: false });
    },
    bounds(frame) {
      const { tip, way } = thrownAt(frame, laneFor(frame.seed));
      const back = step(tip, way, -(BLADE + SMEAR));
      return boxOf([tip, back, ...floorShadow(tip, way)], BLADE_ROUND);
    },
  };
}

/** One blade, on the line. */
const THROWN_BLADE = flight(() => 0);
/** One of three in a fan, each its own shot. */
const THROWN_FAN = flight(laneOf);

// --- The stick --------------------------------------------------------------------------

/** How long a blade stands in the foe, s, and the share of that it is whole for. */
export const STICK_SECONDS = 0.3;
const STICK_WHOLE = 0.8;
/** How much of the blade is in the foe, u; at the foot line, a graze. */
const BURIED = 3;
const FOOT_BURIED = 1.8;
/** The brow, from the body's centre: up and in from the rim on the Assassin's side, u. */
const BROW_UP = ACTOR_RADIUS - 4;
const BROW_IN = ACTOR_RADIUS - 7;
/** The foot line, from the body's centre: down, and toward the Assassin, u. */
const FOOT_DOWN = ACTOR_RADIUS - 2;
const FOOT_IN = ACTOR_RADIUS - 6;
/** The smear's last breath as it lands: its length, u, and the share of the stick's life it goes over. */
const BREATH = SMEAR / 2;
const BREATH_SHARE = 1 / 3;
/** What the flight's lane is worth on the stick, and how far an outer one stands back, u. */
const STICK_LANE = 0.8;
const LANE_BACK = 1.2;

/** Where a blade stands: A's chest landing, across the brow, or at the foot line. */
export type Place = "chest" | "brow" | "foot";

/** A blade standing in a foe: its tip and the way it points, in. */
export interface Stick {
  readonly tip: Point;
  readonly way: Point;
}

/** The stick in `hit` at `place`; none at the chest when no landing clears. */
export function stickOf(frame: ImpactFrame, hit: ImpactHit, place: Place): Stick | undefined {
  const centre = chestAt(hit.at, hit.tall);
  const toward = along(chestAt(swingOf(frame, hit).from, CASTER_TALL), centre);
  switch (place) {
    case "chest": {
      const land = landingOf(frame, hit);
      if (land === undefined) {
        return undefined;
      }
      const { way } = thrustOf(step(land.at, toward, -BLADE), land, bandsOf(frame));
      return { tip: step(land.at, way, BURIED), way };
    }
    case "brow": {
      const way = { x: toward.x >= 0 ? 1 : -1, y: 0 };
      const brow = { x: centre.x - way.x * BROW_IN, y: centre.y - BROW_UP };
      return { tip: step(brow, way, BURIED), way };
    }
    case "foot": {
      const foot = { x: centre.x - toward.x * FOOT_IN, y: centre.y + FOOT_DOWN };
      return { tip: step(foot, toward, FOOT_BURIED), way: toward };
    }
  }
}

/** `stick` on its `lane`: off to the side, turned, an outer one a little back, as the fan flew. */
export function onLane({ tip, way }: Stick, lane: Lane): Stick {
  const aside = step(tip, turn(way, Math.PI / 2), LANE * STICK_LANE * lane);
  return {
    tip: step(aside, way, -LANE_BACK * Math.abs(lane)),
    way: turn(way, LANE_TURN * STICK_LANE * lane),
  };
}

/** What stands for the hit's 300 ms, its strength at the frame's age: whole, then a short fade; whole under reduced motion. */
export function heldAlpha({ age, reducedMotion }: ImpactFrame): number {
  const life = clamp01(age / STICK_SECONDS);
  return life >= 1 ? 0 : reducedMotion ? 1 : 1 - clamp01((life - STICK_WHOLE) / (1 - STICK_WHOLE));
}

/**
 * The stick at the frame's age, `length` long, cut where its hilt would enter
 * a band; nothing when only its buried part is left. A thrown one has the
 * smear's last `breath`.
 */
function paintStick(
  painter: SignaturePainter,
  frame: ImpactFrame,
  { tip, way }: Stick,
  { length = BLADE, breath = true } = {},
): void {
  const life = clamp01(frame.age / STICK_SECONDS);
  const alpha = heldAlpha(frame);
  if (alpha <= 0) {
    return;
  }
  const bodies = bandsOf(frame);
  const whole = step(tip, way, -length);
  const hilt = reach(tip, whole, bodies, HILT_REACH);
  if (inBands(tip, bodies, HILT_REACH) || Math.hypot(hilt.x - tip.x, hilt.y - tip.y) <= BURIED) {
    return;
  }
  if (breath && !frame.reducedMotion && life < BREATH_SHARE) {
    paintSmear(painter, hilt, way, BREATH, bodies, alpha * (1 - life / BREATH_SHARE));
  }
  const guard = !guardEnds(hilt, way).some((p) => inBands(p, bodies, GUARD_WIDE / 2));
  paintBlade(painter, hilt, tip, way, alpha, { guard, elite: false });
}

/** A thrown blade's landing: the stick at the place `placeOf` reads off the hit. */
function landing(placeOf: (hit: ImpactHit) => Place): ImpactArt {
  return {
    life: () => STICK_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      for (const hit of frame.hits) {
        const stick = hit.damage > 0 ? stickOf(frame, hit, placeOf(hit)) : undefined;
        if (stick !== undefined) {
          paintStick(painter, frame, stick);
        }
      }
    },
    bounds: strikeBounds,
  };
}

/** One of Dancing Daggers' three: A's opening, and the stick on its lane over it. */
const FAN_LANDING: ImpactArt = {
  life: () => AIR_CAP,
  paintGround: none,
  paintAir(painter, frame) {
    const alpha = thrustAlpha(frame.age, frame.reducedMotion);
    for (const hit of frame.hits) {
      const land = hit.damage > 0 ? landingOf(frame, hit) : undefined;
      const stick = land === undefined ? undefined : stickOf(frame, hit, "chest");
      if (land === undefined || stick === undefined) {
        continue;
      }
      if (alpha > 0) {
        paintOpening(painter, land, bandsOf(frame), alpha);
      }
      paintStick(painter, frame, onLane(stick, laneOf(frame.seed)));
    }
  },
  bounds: strikeBounds,
};

// --- The palms --------------------------------------------------------------------------

/** How open the hand is that takes and lays nothing. */
const GRASP = 0.15;
/** The shove's strokes: each one's place across the push, how far behind the palm it ends, its length and widths, u. */
const SHOVE_OFF = [2.2, -2.2] as const;
const SHOVE_BACK = 3.4;
const SHOVE = 7;
const SHOVE_WIDE = 1.8;
const SHOVE_RIM = 0.45;
const SHOVE_LEAST = 2;

/** The body a skill was used on, with its landing. */
export interface Aimed {
  readonly hit: ImpactHit;
  readonly land: Landing;
}

/** The body the skill was used on, with its landing; none when no landing clears. */
export function aimedAt(frame: ImpactFrame): Aimed | undefined {
  const hit = frame.hits.find((one) => one.targeted);
  const land = hit && landingOf(frame, hit);
  return hit === undefined || land === undefined ? undefined : { hit, land };
}

/** The shove behind a palm at `palm`: two charcoal strokes from her side in to it, each cut at the band. */
function paintShove(
  painter: SignaturePainter,
  palm: Point,
  way: Point,
  bodies: readonly BarBody[],
  alpha: number,
): void {
  for (const off of SHOVE_OFF) {
    const to = step(step(palm, turn(way, Math.PI / 2), off), way, -SHOVE_BACK);
    const from = reach(to, step(to, way, -SHOVE), bodies, SHOVE_WIDE / 2);
    if (
      inBands(to, bodies, SHOVE_WIDE / 2) ||
      Math.hypot(to.x - from.x, to.y - from.y) < SHOVE_LEAST
    ) {
      continue;
    }
    stroke(painter, [from, to], SHOVE_WIDE, SHADOW, 0.85 * alpha);
    stroke(painter, [from, to], SHOVE_RIM, STEEL_EDGE, 0.6 * alpha);
  }
}

/**
 * A palm's land: `open` wide, over the `mark` its skill places, the shove behind
 * it when it knocked the foe down; no shove under reduced motion, being motion.
 */
export function palmLand(mark: "opening" | "latch" | "none", open = 1): ImpactArt {
  return {
    // A strip that found nothing sends no event, and the hand still grasps.
    ...(mark === "none" ? { emptyTarget: true as const } : {}),
    life: () => AIR_CAP,
    paintGround: none,
    paintAir(painter, frame) {
      const alpha = thrustAlpha(frame.age, frame.reducedMotion);
      const aimed = aimedAt(frame);
      if (alpha <= 0 || aimed === undefined) {
        return;
      }
      const { hit, land } = aimed;
      const bodies = bandsOf(frame);
      if (mark !== "none") {
        paintOpening(painter, land, bodies, alpha);
      }
      if (mark === "latch") {
        paintLatch(painter, land, latchOf(land, bodies), alpha, false);
      }
      const palm = laidPalmOf(land, bodies, frame.casterFeet === undefined);
      if (palm === undefined) {
        return;
      }
      if (mark === "opening" && hit.knocked && !frame.reducedMotion) {
        const way = along(chestAt(swingOf(frame, hit).from, CASTER_TALL), palm.at);
        paintShove(painter, palm.at, way, bodies, heldAlpha(frame));
      }
      paintPalm(painter, palm.at, open, palm.thumb, alpha);
    },
    bounds: strikeBounds,
  };
}

// --- The chain readers ------------------------------------------------------------------

/** One landed vampiric blow is two damage events, the blow and its steal: a third says both blades landed. */
const BOTH_DRANK = 3;
/** The drop: its size, how far out of the landing it hangs and how far down the screen, u. */
const DROP = 2.4;
const DROP_OUT = 2;
const DROP_DOWN = 5.2;
/** The driven blade: its length, how far out of the landing it stands and how deep, u; the ghost's strength. */
const DRIVEN = BLADE + 1;
const DRIVEN_OUT = 1.5;
const DRIVEN_IN = BURIED / 2;
const GHOST = 0.55;
/** The asp: how far round the rim, rad, how long it takes, s, its pieces; how far off the rim, its sway, its widths and its head, u. */
export const ASP_COIL = 1.7;
export const ASP_SECONDS = 0.15;
const ASP_PIECES = 18;
const ASP_OUT = 1.2;
const ASP_SWAY = 1.4;
const ASP_WIDE = 1.6;
const ASP_RIM = 0.45;
const ASP_HEAD = 3.2;
const ASP_HEAD_OUT = 2.4;

/** The way out of the foe at `land`. */
const outOf = (land: Landing): Point => ({ x: Math.cos(land.angle), y: Math.sin(land.angle) });

/** The steal's one bead under the landing, wound red with a lit fleck, left out in a band. */
function paintDrop(
  painter: SignaturePainter,
  land: Landing,
  bodies: readonly BarBody[],
  alpha: number,
): void {
  const out = step(land.at, outOf(land), DROP_OUT);
  const at = { x: out.x, y: out.y + DROP_DOWN };
  if (inBands(at, bodies, DROP)) {
    return;
  }
  painter.fillStyle(WOUND, alpha);
  painter.fillPoints(
    [
      { x: at.x, y: at.y - DROP * 1.1 },
      { x: at.x + DROP * 0.55, y: at.y },
      { x: at.x - DROP * 0.55, y: at.y },
    ],
    true,
  );
  painter.fillCircle(at.x, at.y + 0.3, DROP * 0.6);
  painter.fillStyle(STEEL_EDGE, 0.8 * alpha);
  painter.fillCircle(at.x - 0.4, at.y, DROP * 0.22);
}

/** `art`, a dual's, with the drop over it on a foe any blow landed on. */
function drinking(art: ImpactArt): ImpactArt {
  return {
    ...art,
    paintAir(painter, frame) {
      art.paintAir(painter, frame);
      const alpha = thrustAlpha(frame.age, frame.reducedMotion);
      const aimed = aimedAt(frame);
      if (alpha > 0 && aimed !== undefined && aimed.hit.damage > 0) {
        paintDrop(painter, aimed.land, bandsOf(frame), alpha);
      }
    },
  };
}

/** The dual's ghost, under what reads its mark: its two shadows again, faint; a still flash under reduced motion. */
export function paintDualGhost(painter: SignaturePainter, frame: ImpactFrame): void {
  const aimed = aimedAt(frame);
  const gone = frame.reducedMotion && frame.age >= STILL_FLASH;
  const alpha = gone ? 0 : GHOST * heldAlpha(frame);
  if (aimed === undefined || alpha <= 0) {
    return;
  }
  for (const side of [MAIN_HAND, OFF_HAND]) {
    const thrust = thrustOn(frame, aimed.hit, aimed.land, side);
    if (thrust !== undefined) {
      paintShadow(painter, thrust, bandsOf(frame), alpha);
    }
  }
}

/** Impale's land: the dual's ghost, and the blade point down in its landing; they go together. */
const DRIVEN_DOWN: ImpactArt = {
  life: () => STICK_SECONDS,
  paintGround: paintDualGhost,
  paintAir(painter, frame) {
    const land = aimedAt(frame)?.land;
    if (land === undefined) {
      return;
    }
    const mouth = step(land.at, outOf(land), DRIVEN_OUT);
    const tip = { x: mouth.x, y: mouth.y + DRIVEN_IN };
    paintStick(painter, frame, { tip, way: { x: 0, y: 1 } }, { length: DRIVEN, breath: false });
  },
  bounds: strikeBounds,
};

/** The coil's line out of `land` round the near rim of the body centred at `centre`, `grown` 0..1 of it, cut at the first band. */
export function coilOf(
  centre: Point,
  land: Landing,
  grown: number,
  bodies: readonly BarBody[],
): readonly Point[] {
  // From either side it runs by the bottom of the body, which is the near one on the screen.
  const way = Math.cos(land.angle) <= 0 ? -1 : 1;
  const points: Point[] = [];
  for (let index = 0; index <= ASP_PIECES; index += 1) {
    const share = Math.min(index / ASP_PIECES, grown);
    const angle = land.angle + way * ASP_COIL * share;
    const out = ACTOR_RADIUS + ASP_OUT + Math.sin(share * Math.PI * 3) * ASP_SWAY;
    const p = step(centre, { x: Math.cos(angle), y: Math.sin(angle) }, out);
    if (inBands(p, bodies, ASP_WIDE / 2)) {
      break;
    }
    points.push(p);
    if (share === grown) {
      break;
    }
  }
  return points;
}

/** Entangling Asp's land: A's opening, the lead it reads, and the coil out of it with its steel head. */
const ASP_LAND: ImpactArt = {
  life: () => STICK_SECONDS,
  paintGround: none,
  paintAir(painter, frame) {
    const alpha = heldAlpha(frame);
    const aimed = aimedAt(frame);
    if (alpha <= 0 || aimed === undefined) {
      return;
    }
    const { hit, land } = aimed;
    const bodies = bandsOf(frame);
    paintOpening(painter, land, bodies, alpha);
    const grown = frame.reducedMotion ? 1 : clamp01(frame.age / ASP_SECONDS);
    const coil = coilOf(chestAt(hit.at, hit.tall), land, grown, bodies);
    const [neck, end] = coil.slice(-2);
    if (neck === undefined || end === undefined) {
      return;
    }
    stroke(painter, coil, ASP_WIDE, SHADOW, 0.95 * alpha);
    stroke(painter, coil, ASP_RIM, STEEL_EDGE, 0.7 * alpha);
    const way = along(neck, end);
    const tip = step(end, way, ASP_HEAD_OUT);
    if (!inBands(tip, bodies, HILT_REACH)) {
      const hilt = step(tip, way, -ASP_HEAD);
      paintBlade(painter, hilt, tip, way, alpha, { guard: true, elite: false });
    }
  },
  bounds: strikeBounds,
};

// --- The skills -------------------------------------------------------------------------

/** Dancing Daggers (#5963): three in a fan, three sticks at the chest and the opening they place. */
export const DANCING_DAGGERS = capped({ projectile: THROWN_FAN, impact: FAN_LANDING });

/** Disrupting Dagger (#5963): one blade, laid across the brow when it interrupted. */
export const DISRUPTING_DAGGER = capped({
  projectile: THROWN_BLADE,
  impact: landing((hit) => (hit.interrupted ? "brow" : "chest")),
});

/** Crippling Dagger (#5963): one blade, at the foot line when it crippled. */
export const CRIPPLING_DAGGER = capped({
  projectile: THROWN_BLADE,
  impact: landing((hit) => (hit.applied.includes("crippled") ? "foot" : "chest")),
});

/** Iron Palm (#5964): the hand on the opening it places, and the shove when it knocked the foe down. */
export const IRON_PALM = capped({ cast: PALM_CAST, impact: palmLand("opening") });

/** Mantis Touch (#5964): the hand on the latch it closes; the Crippled dust is the renderer's. */
export const MANTIS_TOUCH = capped({ cast: PALM_CAST, impact: palmLand("latch") });

/** Expunge Enchantments (#5964): the hand closed over nothing; the strip's motes are the renderer's. */
export const EXPUNGE_ENCHANTMENTS = capped({ cast: PALM_CAST, impact: palmLand("none", GRASP) });

const VAMPIRIC_DUAL = dual("assassin.vampiric-assault", { bothAt: BOTH_DRANK });

/** Vampiric Assault (#5964): B's dual, its second star on the steal's own count, and the drop. */
export const VAMPIRIC_ASSAULT = capped({
  ...VAMPIRIC_DUAL,
  ...(VAMPIRIC_DUAL.impact === undefined ? {} : { impact: drinking(VAMPIRIC_DUAL.impact) }),
});

/** Impale (#5964): the blade driven down into the dual it reads. */
export const IMPALE = capped({ impact: DRIVEN_DOWN });

/** Entangling Asp (#5964): the coil out of the lead it reads. */
export const ENTANGLING_ASP = capped({ impact: ASP_LAND });

export const STEEL_THROWN_SIGNATURES: SignatureTable = {
  // Deadly Arts, the three thrown (F1, #5963).
  "assassin.dancing-daggers": DANCING_DAGGERS,
  "assassin.disrupting-dagger": DISRUPTING_DAGGER,
  "assassin.crippling-dagger": CRIPPLING_DAGGER,
  // Deadly Arts, the palms and the chain readers (F2, #5964).
  "assassin.iron-palm": IRON_PALM,
  "assassin.mantis-touch": MANTIS_TOUCH,
  "assassin.expunge-enchantments": EXPUNGE_ENCHANTMENTS,
  "assassin.vampiric-assault": VAMPIRIC_ASSAULT,
  "assassin.impale": IMPALE,
  "assassin.entangling-asp": ENTANGLING_ASP,
};
