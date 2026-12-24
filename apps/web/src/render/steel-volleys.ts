import { AREA_IN_THE_AREA } from "@vibewars/game-core";

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import { capped, clamp01, easeOut } from "./signature-kit.js";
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
  CHEST_AT,
  PLAIN,
  SMEAR_HALF,
  SPRITE_BACK,
  SPRITE_FRONT,
  STEEL_IRON,
  STEEL_SPINE,
  STRIKE_SECONDS,
  ageOf,
  ahead,
  landing,
  paintFlight,
  rim,
  shaft,
  side,
  smear,
  smearLength,
  sparks,
  strikeAir,
  strikeBounds,
  strikeGround,
  struck,
  tip,
  under,
  unit,
  vanes,
  type Arrow,
  type Landing,
} from "./steel-arrows.js";
import { IRON, STEEL, STEEL_EDGE, paintSpark, turn } from "./steel-vocab.js";

/**
 * The steel volleys (#5499, Ranger slice 1C of #5273): Marksmanship board C,
 * from `docs/art/5273-steel-volleys-study.md`. The arrow itself changes: how
 * many fly, how fast, on what path, and what happens when one is blocked.
 * Every flight is board A's smear (`steel-arrows.ts`) changed in one way and
 * keyed on the skill id alone: the fanned tail, the twin, the forked tail,
 * the ghost, the call, the cross and the lob. The land is board A's strike,
 * plus the twin strike or the fork on two blows, Precision's bullseye, and
 * Splinter's burst on a block. The draw is cut, as on boards A and B.
 *
 * Nothing keys on an amount, and nothing loops. Under reduced motion each
 * flight is a still at the sprite, and each land holds one frame.
 */

/** The fanned tail: three tines frayed off the smear's tail, their spread, rad, and length, px. */
const TINES = [-0.38, 0, 0.38] as const;
const TINE_LONG = 7;
/**
 * The arrow sprite's footprint about its middle with its outline, px, read off
 * `public/icons/projectile/arrow.svg`: the shaft's half width, how far its tail and head reach.
 */
export const SPRITE_SHAFT_HALF = 2.4;
export const SPRITE_TAIL_REACH = 11;
export const SPRITE_HEAD_REACH = 15;
/** The twin: its two shafts clear of the sprite's shaft either side, px, their heads, and how far they lead its head. */
const TWIN_APART = 4.5;
const TWIN_HEAD = 2.4;
const TWIN_LEAD = 6;
/** The forked tail: each half of the V's turn off the line, rad, and its half width, px. */
const FORK_SPLAY = 0.2;
const FORK_HALF = 1.5;
/** The ghost: how faint, and its half width, px. */
const GHOST_ALPHA = 0.4;
/** The call's hairline over its iron. */
const CALL_ALPHA = 0.75;
/** The cross: its turn off the line, rad, how far behind the head it crosses the smear (past the sprite's tail), and how long, px. */
const CROSS_TURN = 0.9;
const CROSS_BEHIND = 26;
const CROSS_LONG = 18;
const CROSS_HALF = 1.3;
/** The lob's apex, as a share of the distance flown. */
export const LOB_APEX = 0.18;
/** The lob's shaft head, px. */
const LOB_HEAD = 3;

/** The twin strike: the two shafts' spacing across the line, px. */
const TWIN_STAND = 2.6;
/** The fork: each shaft's turn off the line, rad. */
const FORK_STAND = 0.3;
/** The bullseye: its two rings round the entry, px; the outer stays inside r+5. */
const BULLSEYE = [3, 5.5] as const;
/** The burst: how far ahead of the rim the guard is, px, its spark, and how long it flies, s. */
const GUARD_AHEAD = 2;
const BURST_SPARK = 5;
const BURST_SECONDS = 0.3;
/** The slivers: their spread off the line back, rad, how far they fly and how long each is, px. */
const SLIVERS = [-1.1, -0.55, 0, 0.55, 1.1] as const;
const SLIVER_REACH = 10;
const SLIVER_LONG = 3.5;
/** The snapped rear flung back: how far, px, and how long it is, px. */
const REAR_FLUNG = 9;
const REAR_LONG = 8;
/** A sliver standing in a splashed foe: how much shows, px. */
const SLIVER_SHOWING = 6;

/** How each flight changes board A's smear. */
type Flight = "plain" | "fan" | "twin" | "fork" | "ghost" | "call" | "cross" | "lob";
/** How each land adds to board A's strike. */
type Land = "strike" | "twin" | "fork" | "bullseye" | "burst";

export interface Volley {
  readonly arrow: Arrow;
  readonly flight: Flight;
  readonly land: Land;
}

// --- The flights ------------------------------------------------------------------

const wayOf = (heading: number): Point => ({ x: Math.cos(heading), y: Math.sin(heading) });

/** Where the sprite's head is, and how far it has flown from where it left. */
function headOf(frame: ProjectileFrame): { readonly head: Point; readonly flown: number } {
  const head = ahead(frame.at, wayOf(frame.heading), SPRITE_FRONT);
  return { head, flown: Math.hypot(head.x - frame.from.x, head.y - frame.from.y) };
}

/** The fanned tail: three tines off the smear's tail, one of a spread. */
function paintTines(painter: SignaturePainter, frame: ProjectileFrame, long: number): void {
  const way = wayOf(frame.heading);
  const { head, flown } = headOf(frame);
  const reach = Math.min(long, flown);
  if (reach <= TINE_LONG) {
    return;
  }
  const root = ahead(head, way, -(reach - TINE_LONG * 0.5));
  for (const spread of TINES) {
    const end = ahead(root, turn(way, spread), -TINE_LONG);
    painter.lineStyle(1.8, STEEL_IRON, 0.9);
    painter.lineBetween(root.x, root.y, end.x, end.y);
    painter.lineStyle(0.8, STEEL_SPINE, 0.95);
    painter.lineBetween(root.x, root.y, end.x, end.y);
  }
}

/** The twin: two shafts side by side under the one smear, either side of the sprite and leading it. */
function paintTwin(painter: SignaturePainter, frame: ProjectileFrame): void {
  const way = wayOf(frame.heading);
  const across = side(way);
  const { flown } = headOf(frame);
  if (flown <= SPRITE_FRONT + SPRITE_BACK) {
    return;
  }
  for (const sign of [1, -1]) {
    const head = ahead(ahead(frame.at, way, SPRITE_FRONT + TWIN_LEAD), across, TWIN_APART * sign);
    const back = ahead(ahead(frame.at, way, -SPRITE_BACK), across, TWIN_APART * sign);
    painter.lineStyle(2.2, STEEL_IRON, 0.9);
    painter.lineBetween(back.x, back.y, head.x, head.y);
    painter.lineStyle(1, STEEL_SPINE, 1);
    painter.lineBetween(back.x, back.y, head.x, head.y);
    tip(painter, head, way, TWIN_HEAD);
  }
}

/** The forked tail: the smear split in a V behind the head, promising no count; board A's vanes and rim. */
function paintFork(
  painter: SignaturePainter,
  frame: ProjectileFrame,
  arrow: Arrow,
  long: number,
): void {
  const way = wayOf(frame.heading);
  const { head, flown } = headOf(frame);
  const reach = Math.min(long, flown);
  if (reach <= 0) {
    return;
  }
  for (const sign of [1, -1]) {
    smear(painter, head, turn(way, FORK_SPLAY * sign), reach, FORK_HALF, 1);
  }
  if (flown > SPRITE_FRONT + SPRITE_BACK) {
    vanes(painter, ahead(frame.at, way, -SPRITE_BACK), way);
  }
  if (arrow.elite) {
    rim(painter, head, way, 3);
  }
}

/** The ghost: a fainter smear one length behind the lead. */
function paintGhost(painter: SignaturePainter, frame: ProjectileFrame, long: number): void {
  const way = wayOf(frame.heading);
  const { head, flown } = headOf(frame);
  const reach = Math.min(long, flown - long);
  if (reach <= 0) {
    return;
  }
  smear(painter, ahead(head, way, -long), way, reach, SMEAR_HALF, GHOST_ALPHA);
}

/** Draws one stroke of the call, from `a` to `b`. */
type CallStroke = (a: Point, b: Point, width: number, colour: number, alpha: number) => void;

/**
 * The call: a thin bright line from the head to where the arrow lands, drawn
 * by `line`: straight, or cut at the bars as the Paragon's is (#5756).
 */
export function paintCall(
  painter: SignaturePainter,
  frame: ProjectileFrame,
  line: CallStroke = (a, b, width, colour, alpha) => {
    painter.lineStyle(width, colour, alpha);
    painter.lineBetween(a.x, a.y, b.x, b.y);
  },
): void {
  const { head } = headOf(frame);
  const way = wayOf(frame.heading);
  // Never past the target: the line runs out as the head reaches it.
  const left = (frame.to.x - head.x) * way.x + (frame.to.y - head.y) * way.y;
  if (left <= 0) {
    return;
  }
  line(head, frame.to, 1.8, IRON, 0.45 * CALL_ALPHA);
  line(head, frame.to, 0.7, STEEL_EDGE, CALL_ALPHA);
}

/** The cross: a short second streak crossing the smear behind the head. */
function paintCross(painter: SignaturePainter, frame: ProjectileFrame, long: number): void {
  const way = wayOf(frame.heading);
  const { head, flown } = headOf(frame);
  if (Math.min(long, flown) <= CROSS_BEHIND + CROSS_LONG * 0.5) {
    return;
  }
  const middle = ahead(head, way, -CROSS_BEHIND);
  const slant = turn(way, CROSS_TURN);
  smear(painter, ahead(middle, slant, CROSS_LONG * 0.5), slant, CROSS_LONG, CROSS_HALF, 1);
}

/** Where the lob is at `t`, lifted off the straight line, and its tangent there. */
export function lobAt(
  from: Point,
  to: Point,
  t: number,
): { readonly at: Point; readonly heading: number } {
  const apex = LOB_APEX * Math.hypot(to.x - from.x, to.y - from.y);
  const lift = 4 * apex * t * (1 - t);
  const at = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t - lift };
  const tangent = { x: to.x - from.x, y: to.y - from.y - 4 * apex * (1 - 2 * t) };
  return { at, heading: Math.atan2(tangent.y, tangent.x) };
}

/** The lob's box: the straight line, raised to its apex, px. */
export function lobBounds(frame: ProjectileFrame): Box {
  const { from, to } = frame;
  const apex = LOB_APEX * Math.hypot(to.x - from.x, to.y - from.y);
  return {
    left: Math.min(from.x, to.x),
    top: Math.min(from.y, to.y) - apex,
    right: Math.max(from.x, to.x),
    bottom: Math.max(from.y, to.y),
  };
}

/** The call's box: the head to the target. */
export function callBounds(frame: ProjectileFrame): Box {
  return {
    left: Math.min(frame.at.x, frame.to.x),
    top: Math.min(frame.at.y, frame.to.y),
    right: Math.max(frame.at.x, frame.to.x),
    bottom: Math.max(frame.at.y, frame.to.y),
  };
}

/** The lob: our own shaft and its short smear on the arc, the sprite on its line under it. */
function paintLob(
  painter: SignaturePainter,
  frame: ProjectileFrame,
  arrow: Arrow,
  long: number,
): void {
  const lob = lobAt(frame.from, frame.to, frame.t);
  const lifted: ProjectileFrame = { ...frame, at: lob.at, heading: lob.heading };
  paintFlight(painter, lifted, arrow, long);
  const way = wayOf(lob.heading);
  const head = ahead(lob.at, way, SPRITE_FRONT);
  const back = ahead(lob.at, way, -SPRITE_BACK);
  painter.lineStyle(2.4, STEEL_IRON, 1);
  painter.lineBetween(back.x, back.y, head.x, head.y);
  painter.lineStyle(1.1, STEEL, 1);
  painter.lineBetween(back.x, back.y, head.x, head.y);
  tip(painter, head, way, LOB_HEAD);
  vanes(painter, back, way);
}

export function flightOf(volley: Volley): ProjectileArt {
  const { arrow } = volley;
  const long = smearLength(arrow.id);
  const art: ProjectileArt = {
    // The line shadow under the sprite is the renderer's, under the lob too.
    paintGround() {
      // Its look is all in the air.
    },
    paintAir(painter, frame) {
      switch (volley.flight) {
        case "lob":
          paintLob(painter, frame, arrow, long);
          return;
        case "fork":
          // The V is the smear.
          paintFork(painter, frame, arrow, long);
          return;
        default:
          break;
      }
      if (volley.flight === "ghost") {
        paintGhost(painter, frame, long);
      }
      paintFlight(painter, frame, arrow, long);
      if (volley.flight === "fan") {
        paintTines(painter, frame, long);
      } else if (volley.flight === "twin") {
        paintTwin(painter, frame);
      } else if (volley.flight === "call") {
        paintCall(painter, frame);
      } else if (volley.flight === "cross") {
        paintCross(painter, frame, long);
      }
    },
  };
  if (volley.flight === "lob") {
    return { ...art, bounds: lobBounds };
  }
  if (volley.flight === "call") {
    return { ...art, bounds: callBounds };
  }
  return art;
}

// --- The lands --------------------------------------------------------------------

/** A strike's fade: whole, then gone over its last quarter; whole under reduced motion. */
function fadeOf(frame: ImpactFrame): number {
  return frame.reducedMotion
    ? 1
    : 1 - clamp01((ageOf(frame) - STRIKE_SECONDS * 0.75) / (STRIKE_SECONDS * 0.25));
}

const SHAFT_PLAIN = { barbed: false, hot: false, needle: false } as const;

/** The twin strike: two shafts standing side by side, board A's sparks once. */
function twinStrike(painter: SignaturePainter, frame: ImpactFrame, place: Landing): void {
  const across = side(place.way);
  for (const sign of [1, -1]) {
    const entry = ahead(place.entry, across, TWIN_STAND * sign);
    shaft(painter, { ...place, entry }, fadeOf(frame), SHAFT_PLAIN);
  }
  sparks(painter, place, ageOf(frame));
}

/** The fork: two shafts standing in a V from the one entry. */
function forkStrike(painter: SignaturePainter, frame: ImpactFrame, place: Landing): void {
  for (const sign of [1, -1]) {
    const way = turn(place.way, FORK_STAND * sign);
    shaft(painter, { ...place, way }, fadeOf(frame), SHAFT_PLAIN);
  }
  sparks(painter, place, ageOf(frame));
}

/** The bullseye: two thin rings round the entry, under the strike. */
function bullseye(painter: SignaturePainter, frame: ImpactFrame, place: Landing): void {
  const fade = fadeOf(frame);
  const open = frame.reducedMotion ? 1 : easeOut(clamp01(ageOf(frame) / 0.12));
  for (const ring of BULLSEYE) {
    const radius = ring * (0.7 + 0.3 * open);
    painter.lineStyle(1.6, IRON, 0.7 * fade);
    painter.strokeCircle(place.entry.x, place.entry.y, radius);
    painter.lineStyle(0.7, STEEL_EDGE, 0.95 * fade);
    painter.strokeCircle(place.entry.x, place.entry.y, radius);
  }
}

/** Where a blocked arrow meets the guard: just short of the near rim, on the line. */
function guardOf(place: Landing): Point {
  return under(ahead(place.middle, place.way, -(place.radius + GUARD_AHEAD)), place.top);
}

/**
 * The burst: the shaft breaks at the guard, its rear flung back and the
 * slivers fanning off it, the parry's spark at the break. No shaft stands.
 */
function burst(painter: SignaturePainter, frame: ImpactFrame, place: Landing): void {
  const age = ageOf(frame);
  const t = frame.reducedMotion ? 0.5 : clamp01(age / BURST_SECONDS);
  if (t >= 1) {
    return;
  }
  const alpha = 1 - t * t;
  const guard = guardOf(place);
  const back = { x: -place.way.x, y: -place.way.y };
  paintSpark(painter, guard, BURST_SPARK * (1 - 0.4 * t), alpha);
  const flung = REAR_FLUNG * easeOut(t);
  const rear = turn(back, 0.6 * t);
  const near = under(ahead(guard, rear, 2 + flung), place.top);
  const far = under(ahead(near, rear, REAR_LONG), place.top);
  painter.lineStyle(3, STEEL_IRON, alpha);
  painter.lineBetween(near.x, near.y, far.x, far.y);
  painter.lineStyle(1.6, STEEL, alpha);
  painter.lineBetween(near.x, near.y, far.x, far.y);
  vanes(painter, far, unit(near.x - far.x, near.y - far.y));
  for (const spread of SLIVERS) {
    const dir = turn(back, spread);
    const reach = SLIVER_REACH * easeOut(t);
    const from = under(ahead(guard, dir, 2 + reach), place.top);
    const to = under(ahead(from, dir, SLIVER_LONG), place.top);
    painter.lineStyle(2, IRON, alpha);
    painter.lineBetween(from.x, from.y, to.x, to.y);
    painter.lineStyle(1, STEEL_EDGE, alpha);
    painter.lineBetween(from.x, from.y, to.x, to.y);
  }
}

/** A sliver standing in a foe the splinters splashed, along the line from the guard. */
function sliver(
  painter: SignaturePainter,
  frame: ImpactFrame,
  guard: Point,
  hit: ImpactHit,
  arrow: Arrow,
): void {
  const place = landing(frame, hit, arrow, CHEST_AT);
  const way = unit(place.middle.x - guard.x, place.middle.y - guard.y);
  const entry = ahead(place.middle, way, -place.radius * 0.45);
  const end = under(ahead(entry, way, -SLIVER_SHOWING), place.top);
  const fade = fadeOf(frame);
  painter.lineStyle(2.4, STEEL_IRON, fade);
  painter.lineBetween(entry.x, entry.y, end.x, end.y);
  painter.lineStyle(1, STEEL_EDGE, fade);
  painter.lineBetween(entry.x, entry.y, end.x, end.y);
}

/** Splinter's box: board A's strike grown out to every foe its splash can reach. */
export function splinterBounds(x: number, y: number, radius: number): Box {
  const strike = strikeBounds(x, y, radius);
  const reach = AREA_IN_THE_AREA + ACTOR_RADIUS;
  return {
    left: strike.left - reach,
    top: strike.top - reach,
    right: strike.right + reach,
    bottom: strike.bottom + reach,
  };
}

function landOf(volley: Volley): ImpactArt {
  const { arrow } = volley;
  const life = (): number => STRIKE_SECONDS;
  return {
    life,
    paintGround(painter, frame) {
      const hit = struck(frame);
      // A blocked Splinter never landed: no push.
      if (hit === undefined || frame.age >= life() || (volley.land === "burst" && hit.blocked)) {
        return;
      }
      strikeGround(painter, frame, hit, arrow);
    },
    paintAir(painter, frame) {
      const hit = struck(frame);
      if (hit === undefined || frame.age >= life()) {
        return;
      }
      const place = landing(frame, hit, arrow, CHEST_AT);
      if (volley.land === "burst" && hit.blocked) {
        burst(painter, frame, place);
        const guard = guardOf(place);
        for (const other of frame.hits) {
          if (other !== hit && other.damage >= 1) {
            sliver(painter, frame, guard, other, arrow);
          }
        }
        return;
      }
      if (volley.land === "twin" && hit.damage >= 2) {
        twinStrike(painter, frame, place);
        return;
      }
      if (volley.land === "fork" && hit.damage >= 2) {
        forkStrike(painter, frame, place);
        return;
      }
      if (volley.land === "bullseye") {
        bullseye(painter, frame, place);
      }
      strikeAir(painter, frame, hit, arrow);
    },
    bounds: volley.land === "burst" ? splinterBounds : strikeBounds,
  };
}

function volleySignature(volley: Volley): SkillSignature {
  return capped({ projectile: flightOf(volley), impact: landOf(volley) });
}

// --- The ten ----------------------------------------------------------------------

/** Barrage: the fanned smear, gold on every arrow, board A's strike and the push at 0.8 on each foe. */
export const BARRAGE = volleySignature({
  arrow: { ...PLAIN, id: "ranger.barrage", elite: true, push: 0.8 },
  flight: "fan",
  land: "strike",
});
/** Volley: Barrage's fan without the gold. */
export const VOLLEY = volleySignature({
  arrow: { ...PLAIN, id: "ranger.volley", push: 0.8 },
  flight: "fan",
  land: "strike",
});
/** Splinter Shot: the plain smear; blocked, the burst and a sliver in each splashed foe. */
export const SPLINTER_SHOT = volleySignature({
  arrow: { ...PLAIN, id: "ranger.splinter-shot", push: 0.8 },
  flight: "plain",
  land: "burst",
});
/** Arcing Shot: the lob over the sprite's line, board A's strike and the push at 0.8. */
export const ARCING_SHOT = volleySignature({
  arrow: { ...PLAIN, id: "ranger.arcing-shot", push: 0.8 },
  flight: "lob",
  land: "strike",
});
/** Crossfire: the cross on every flight, no ally look; the strike and the push at 0.8. */
export const CROSSFIRE = volleySignature({
  arrow: { ...PLAIN, id: "ranger.crossfire", push: 0.8 },
  flight: "cross",
  land: "strike",
});
/** Precision Shot: the plain smear, the bullseye under the strike, the push at 0.8. */
export const PRECISION_SHOT = volleySignature({
  arrow: { ...PLAIN, id: "ranger.precision-shot", push: 0.8 },
  flight: "plain",
  land: "bullseye",
});
/** Dual Shot: the twin; both blows, the twin strike; one, board A's. No push. */
export const DUAL_SHOT = volleySignature({
  arrow: { ...PLAIN, id: "ranger.dual-shot" },
  flight: "twin",
  land: "twin",
});
/** Forked Arrow: the forked tail; both blows, the fork; one, board A's. No push. */
export const FORKED_ARROW = volleySignature({
  arrow: { ...PLAIN, id: "ranger.forked-arrow" },
  flight: "fork",
  land: "fork",
});
/** Called Shot: the call over the smear, board A's strike, no push. */
export const CALLED_SHOT = volleySignature({
  arrow: { ...PLAIN, id: "ranger.called-shot" },
  flight: "call",
  land: "strike",
});
/** Quick Shot: the ghost behind a gold-rimmed lead, board A's strike, no push. */
export const QUICK_SHOT = volleySignature({
  arrow: { ...PLAIN, id: "ranger.quick-shot", elite: true },
  flight: "ghost",
  land: "strike",
});

export const STEEL_VOLLEYS_SIGNATURES: SignatureTable = {
  // Marksmanship, the volleys (#5499).
  "ranger.barrage": BARRAGE,
  "ranger.volley": VOLLEY,
  "ranger.splinter-shot": SPLINTER_SHOT,
  "ranger.arcing-shot": ARCING_SHOT,
  "ranger.crossfire": CROSSFIRE,
  "ranger.precision-shot": PRECISION_SHOT,
  "ranger.dual-shot": DUAL_SHOT,
  "ranger.forked-arrow": FORKED_ARROW,
  "ranger.called-shot": CALLED_SHOT,
  "ranger.quick-shot": QUICK_SHOT,
};
