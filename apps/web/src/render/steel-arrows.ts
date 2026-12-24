import { getSkill } from "@vibewars/game-core";

import type { Box } from "./graphics-cull.js";
import { capped, clamp01, easeOut, none } from "./signature-kit.js";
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

/**
 * The steel arrows (#5472, Ranger slice 1A of #5273): Marksmanship board A,
 * from `docs/art/5273-steel-arrows-study.md`. A skill arrow is the bow's own
 * shot: the renderer's sprite, shadow, gold star and condition cues stay,
 * and these looks draw around them. Three beats are drawn here: the smear in
 * flight, the strike on the body (sparks thrown back and the shaft standing
 * in it) and the payoff, a push on the floor, a handover in a condition's
 * colour, the drain or the pierce. The draw beat is cut: an attack has no
 * cast art.
 *
 * Every look is pure and the same size on every shot: nothing keys on an
 * amount, and nothing loops. Under reduced motion each strike holds one
 * frame, over the body for the house's still flash and on the floor for its
 * life; the smear is a still drawn at the sprite.
 */

/** Steel's colours: the lit spine and the sparks, the steel, the iron outline. */
export const STEEL_SPINE = 0xdfe6ec;
export const STEEL = 0xaab4be;
export const STEEL_IRON = 0x4a4f55;
/** The Ranger's fletch: the one green on the board, on the vanes only. */
export const FLETCH = 0x8fd36b;
/** An elite arrow's rim on its head: the study's gold, not `ELITE_GOLD`. */
export const ELITE_RIM = 0xe8c26a;
/** The handovers' colours, the cues they hand to: dust, a drop, a flame. */
export const BARB_DUST = 0xc9b48a;
export const CUT_DROP = 0xff7b72;
export const BRAND_FLAME = 0xffa657;
/** The drain's energy blue. */
export const DRAIN_BLUE = 0x7cc4ff;

/** The smear's length at the longbow's speed, px; a faster arrow's is longer by as much. */
export const SMEAR_LENGTH = 38;
/** How far ahead of the sprite's middle its head sits, and its tail behind, px (`SPRITE_HEAD`). */
export const SPRITE_FRONT = 10;
export const SPRITE_BACK = 10;
/** The smear's half width at the head, px, tapering to nothing at its tail. */
export const SMEAR_HALF = 2.2;
/** The vanes: how long, how far they splay, px. */
export const VANE_LONG = 5;
export const VANE_SPLAY = 2.6;
/** The shriek's speed lines: their offsets beside the smear, px, and how long. */
const SHRIEK_OFFSETS = [4.5, 7] as const;
const SHRIEK_LONG = 12;

/** How long a strike plays, s: the standing shaft, the longest beat. */
export const STRIKE_SECONDS = 0.5;
/** How long a handover's mark plays before the renderer's cue is the read, s. */
export const HANDOVER_SECONDS = 0.4;
/** Under reduced motion: the age the held frame is drawn at, s. */
const STILL_AGE = 0.08;
/** The sparks: how many, how long they fly, s, how far, px, and their spread off the line, rad. */
const SPARKS = [-0.9, -0.3, 0.3, 0.9] as const;
const SPARK_SECONDS = 0.18;
const SPARK_REACH = 9;
/** The shaft showing out of the body, px, and how deep its tip sits inside the near rim, radii. */
export const SHAFT_SHOWING = 18;
const SHAFT_IN = 0.45;
/** The needle's strike, as a share of the plain one. */
const NEEDLE_STRIKE = 0.85;
/** Where a strike enters: the chest, or low on the legs for a barb, as shares of its height up. */
export const CHEST_AT = 0.5;
const LEGS_AT = 0.18;
/** How far over the head anything may reach, px: nothing at r+8. */
export const OVER_HEAD = 6;
/** The push: a half-ring on the floor behind the foe, past its rim, px, and its flattening. */
const PUSH_PAST = 3;
const PUSH_FLAT = 0.5;
const PUSH_OPEN = 0.1;
/** The pierce: the head out the far side, px past the far rim. */
export const PIERCE_PAST = 7;
/** The drain's star at the entry, px, and its motes off the head. */
const DRAIN_STAR = 4.5;
const DRAIN_RISE = 4;

/** How a skill arrow looks, beat by beat. */
export interface Arrow {
  /** Its catalog id: its speed, and so its smear's length, is read from there. */
  readonly id: string;
  readonly elite: boolean;
  /** Screaming Shot's speed lines beside the smear. */
  readonly shriek: boolean;
  /** Needling Shot's thin shaft and small head. */
  readonly needle: boolean;
  /** A smaller strike, as the needle's, with no needle look: an arrow with no weapon roll (#5488). */
  readonly small: boolean;
  /** The push's scale, 0 for none. */
  readonly push: number;
  /** Melandru's: the push only with crippled applied, its bonus's proxy. */
  readonly pushWhenCrippled: boolean;
  /** Whether the strike always lands on the legs: the barb's skills. */
  readonly low: boolean;
  /** Whether the head comes out the far side: armor penetration, per skill. */
  readonly pierce: boolean;
  /** The sparks' angles off the line back, rad: one spark each (#5506). */
  readonly spread: readonly number[];
  /** The sparks' reach, as a share of the plain strike's. */
  readonly sparkReach: number;
  /** How much of the standing shaft shows, px: less for a shaft driven in. */
  readonly showing: number;
}

export const PLAIN: Omit<Arrow, "id"> = {
  elite: false,
  shriek: false,
  needle: false,
  small: false,
  push: 0,
  pushWhenCrippled: false,
  low: false,
  pierce: false,
  spread: SPARKS,
  sparkReach: 1,
  showing: SHAFT_SHOWING,
};

/** The smear's length for `id`, px: 38 times its catalog speed over the bow's. */
export function smearLength(id: string): number {
  return SMEAR_LENGTH * (getSkill(id)?.attack?.flightSpeed?.multiplier ?? 1);
}

export const unit = (x: number, y: number): Point => {
  const length = Math.hypot(x, y);
  return length === 0 ? { x: 1, y: 0 } : { x: x / length, y: y / length };
};
export const ahead = (from: Point, way: Point, by: number): Point => ({
  x: from.x + way.x * by,
  y: from.y + way.y * by,
});
export const side = (way: Point): Point => ({ x: -way.y, y: way.x });

// --- The flight -------------------------------------------------------------------

/** A shot's smear, vanes and rim around the sprite: drawn at the sprite, never ahead of where it left. */
export function flight(arrow: Arrow): ProjectileArt {
  const long = smearLength(arrow.id);
  return {
    // The plain shot's line shadow is the renderer's.
    paintGround: none,
    paintAir(painter, frame) {
      paintFlight(painter, frame, arrow, long);
    },
  };
}

export function paintFlight(
  painter: SignaturePainter,
  frame: ProjectileFrame,
  arrow: Arrow,
  long: number,
): void {
  const way = { x: Math.cos(frame.heading), y: Math.sin(frame.heading) };
  const across = side(way);
  const head = ahead(frame.at, way, SPRITE_FRONT);
  const flown = Math.hypot(head.x - frame.from.x, head.y - frame.from.y);
  const reach = Math.min(long, flown);
  if (reach <= 0) {
    return;
  }
  smear(painter, head, way, reach, arrow.needle ? SMEAR_HALF * 0.7 : SMEAR_HALF, 1);
  if (arrow.shriek) {
    for (const offset of SHRIEK_OFFSETS) {
      for (const sign of [1, -1]) {
        const start = ahead(ahead(head, way, -4 - offset), across, offset * sign);
        const end = ahead(start, way, -Math.min(SHRIEK_LONG, reach));
        painter.lineStyle(0.7, STEEL_SPINE, 0.8);
        painter.lineBetween(start.x, start.y, end.x, end.y);
      }
    }
  }
  if (arrow.needle) {
    const back = ahead(frame.at, way, -SPRITE_BACK);
    painter.lineStyle(1, STEEL_SPINE, 1);
    painter.lineBetween(back.x, back.y, head.x, head.y);
    tip(painter, head, way, 2.2, STEEL_SPINE);
  }
  if (flown > SPRITE_FRONT + SPRITE_BACK) {
    vanes(painter, ahead(frame.at, way, -SPRITE_BACK), way);
  }
  if (arrow.elite) {
    rim(painter, head, way, arrow.needle ? 2.2 : 3);
  }
}

/** A smear: a steel streak `reach` px back from `head` along `way`, `half` px wide there, its spine lit. */
export function smear(
  painter: SignaturePainter,
  head: Point,
  way: Point,
  reach: number,
  half: number,
  alpha: number,
): void {
  const across = side(way);
  const tail = ahead(head, way, -reach);
  const streak = [ahead(head, across, half), tail, ahead(head, across, -half)];
  painter.fillStyle(STEEL, 0.75 * alpha);
  painter.fillPoints(streak, true);
  painter.lineStyle(1, STEEL_IRON, 0.9 * alpha);
  painter.strokePoints(streak, true);
  const spine = ahead(head, way, -reach * 0.7);
  painter.lineStyle(0.8, STEEL_SPINE, 0.95 * alpha);
  painter.lineBetween(head.x, head.y, spine.x, spine.y);
}

/** Green vanes at `nock`, splayed back from the line `way`. */
export function vanes(painter: SignaturePainter, nock: Point, way: Point): void {
  const across = side(way);
  const back = ahead(nock, way, -VANE_LONG);
  for (const sign of [1, -1]) {
    const blade = [
      ahead(nock, way, 1),
      ahead(back, across, VANE_SPLAY * sign),
      ahead(back, way, 1.2),
    ];
    painter.fillStyle(FLETCH, 1);
    painter.fillPoints(blade, true);
    painter.lineStyle(0.7, STEEL_IRON, 0.9);
    painter.strokePoints(blade, true);
  }
}

/** A steel arrowhead at `point`, pointing along `way`, `size` px long. */
export function tip(
  painter: SignaturePainter,
  point: Point,
  way: Point,
  size: number,
  fill = STEEL,
): void {
  const across = side(way);
  const base = ahead(point, way, -size);
  const head = [
    ahead(point, way, size * 0.4),
    ahead(base, across, size * 0.6),
    ahead(base, across, -size * 0.6),
  ];
  painter.fillStyle(fill, 1);
  painter.fillPoints(head, true);
  painter.lineStyle(0.8, STEEL_IRON, 1);
  painter.strokePoints(head, true);
}

/** An elite's gold rim round the head at `point`. */
export function rim(painter: SignaturePainter, point: Point, way: Point, size: number): void {
  const across = side(way);
  const base = ahead(point, way, -size);
  painter.lineStyle(1.1, ELITE_RIM, 1);
  painter.strokePoints(
    [
      ahead(base, across, size * 0.75),
      ahead(point, way, size * 0.6),
      ahead(base, across, -size * 0.75),
    ],
    false,
  );
}

// --- The land ---------------------------------------------------------------------

/** How a strike sits on its body: where it enters, the line it flew, how big. */
export interface Landing {
  readonly hit: ImpactHit;
  /** The body's middle at the entry's height, and its radius. */
  readonly middle: Point;
  readonly radius: number;
  /** The line of flight: toward the body, a unit vector. */
  readonly way: Point;
  /** Where the shaft's tip sits in the body. */
  readonly entry: Point;
  readonly scale: number;
  /** The highest a mark may go, px: under the head's r+8. */
  readonly top: number;
  /** The arrow's sparks and shaft, as `Arrow` has them. */
  readonly spread: readonly number[];
  readonly sparkReach: number;
  readonly showing: number;
}

/** The body a strike landed on: the first hit with damage; `undefined` for none. */
export function struck(frame: ImpactFrame): ImpactHit | undefined {
  return frame.hits.find((hit) => hit.damage >= 1);
}

export function landing(frame: ImpactFrame, hit: ImpactHit, arrow: Arrow, height: number): Landing {
  const radius = frame.radius;
  const middle = { x: hit.at.x, y: hit.at.y - hit.tall * height };
  // Along the line from the hand, or against the way it faces once its caster has gone.
  const way =
    frame.caster === undefined
      ? unit(-hit.facing.x, -hit.facing.y)
      : unit(middle.x - frame.caster.x, middle.y - frame.caster.y);
  return {
    hit,
    middle,
    radius,
    way,
    entry: ahead(middle, way, -radius * SHAFT_IN),
    scale: arrow.needle || arrow.small ? NEEDLE_STRIKE : 1,
    top: hit.at.y - hit.tall - OVER_HEAD,
    spread: arrow.spread,
    sparkReach: arrow.sparkReach,
    showing: arrow.showing,
  };
}

/** The age a strike is drawn at: held still under reduced motion. */
export function ageOf(frame: ImpactFrame): number {
  return frame.reducedMotion ? STILL_AGE : frame.age;
}

/** A point held under the head's reach. */
export function under(point: Point, top: number): Point {
  return { x: point.x, y: Math.max(point.y, top) };
}

/** The sparks thrown back off the entry along the line of flight: four, unless the arrow says. */
export function sparks(painter: SignaturePainter, land: Landing, age: number): void {
  const t = clamp01(age / SPARK_SECONDS);
  if (t >= 1) {
    return;
  }
  const back = { x: -land.way.x, y: -land.way.y };
  for (const spread of land.spread) {
    const cos = Math.cos(spread);
    const sin = Math.sin(spread);
    const dir = { x: back.x * cos - back.y * sin, y: back.x * sin + back.y * cos };
    const reach = SPARK_REACH * land.sparkReach * land.scale * easeOut(t);
    const from = under(ahead(land.entry, dir, reach * 0.4), land.top);
    const to = under(ahead(land.entry, dir, 2 + reach), land.top);
    painter.lineStyle(1.3, STEEL_SPINE, 1 - t);
    painter.lineBetween(from.x, from.y, to.x, to.y);
  }
}

/** The shaft standing in the body at the line's angle, 18 px of it showing unless driven in, its vanes at the end. */
export function shaft(
  painter: SignaturePainter,
  land: Landing,
  alpha: number,
  options: { readonly barbed: boolean; readonly hot: boolean; readonly needle: boolean },
): void {
  const showing = land.showing * land.scale;
  // Its vanes reach past its end: held under the head with them.
  const end = under(ahead(land.entry, land.way, -showing), land.top + VANE_LONG + 1);
  const width = options.needle ? 1 : 1.6;
  painter.lineStyle(width + 1.4, STEEL_IRON, alpha);
  painter.lineBetween(land.entry.x, land.entry.y, end.x, end.y);
  painter.lineStyle(width, options.needle ? STEEL_SPINE : STEEL, alpha);
  painter.lineBetween(land.entry.x, land.entry.y, end.x, end.y);
  const way = unit(land.entry.x - end.x, land.entry.y - end.y);
  if (options.barbed) {
    const across = side(way);
    for (const along of [4, 8]) {
      const root = ahead(land.entry, way, -along * land.scale);
      for (const sign of [1, -1]) {
        const barb = under(ahead(ahead(root, way, -2.2), across, 2.2 * sign), land.top);
        painter.lineStyle(1.2, STEEL_IRON, alpha);
        painter.lineBetween(root.x, root.y, barb.x, barb.y);
      }
    }
  }
  if (options.hot) {
    const hot = ahead(land.entry, way, -5);
    painter.lineStyle(width + 0.4, BRAND_FLAME, alpha);
    painter.lineBetween(land.entry.x, land.entry.y, hot.x, hot.y);
  }
  vanes(painter, end, way);
}

// --- The payoffs ------------------------------------------------------------------

/**
 * The push: a flat iron half-ring on the floor behind the foe, opening toward the Ranger.
 * Its scale weighs the stroke, never the radius, so a weaker push still clears the rim.
 */
export function push(
  painter: SignaturePainter,
  land: Landing,
  scale: number,
  age: number,
  still: boolean,
): void {
  const open = still ? 1 : easeOut(clamp01(age / PUSH_OPEN));
  const fade = still ? 1 : 1 - clamp01((age - STRIKE_SECONDS * 0.6) / (STRIKE_SECONDS * 0.4));
  const feet = land.hit.at;
  const ground = unit(land.way.x, land.way.y / PUSH_FLAT);
  const facing = Math.atan2(ground.y, ground.x);
  const radius = (land.radius + PUSH_PAST) * (0.85 + 0.15 * open);
  const arc = (r: number): Point[] =>
    Array.from({ length: 13 }, (_, index) => {
      const angle = facing - Math.PI / 2 + (index / 12) * Math.PI;
      return { x: feet.x + Math.cos(angle) * r, y: feet.y + Math.sin(angle) * r * PUSH_FLAT };
    });
  painter.lineStyle(3.2 * scale, STEEL_IRON, 0.85 * fade);
  painter.strokePoints(arc(radius), false);
  painter.lineStyle(1, STEEL_SPINE, 0.75 * fade);
  painter.strokePoints(arc(radius + 1.8 * scale), false);
}

/** The barb's dust: three puffs behind the feet, the way the arrow drove. */
function dust(painter: SignaturePainter, land: Landing, t: number): void {
  const ground = unit(land.way.x, land.way.y);
  dustPuffs(painter, land.hit.at, land.radius * 0.35, ground, side(ground), t);
}

/**
 * The barb's three dust puffs, `t` through their life: from `out` px past
 * `feet` on along `ground`, set out along `across`, swelling, rising and
 * fading. Board A's dust, and board N's hobble behind a foe's feet (#5656).
 */
export function dustPuffs(
  painter: SignaturePainter,
  feet: Point,
  out: number,
  ground: Point,
  across: Point,
  t: number,
): void {
  for (const [index, offset] of [-1, 0, 1].entries()) {
    const puff = ahead(ahead(feet, ground, out + index * 2.5), across, offset * 4.5);
    const radius = 2.2 + 1.4 * easeOut(t);
    const alpha = 1 - t * t;
    painter.fillStyle(BARB_DUST, 0.85 * alpha);
    painter.fillCircle(puff.x, puff.y - 1.5 * t, radius);
    painter.lineStyle(0.7, STEEL_IRON, 0.6 * alpha);
    painter.strokeCircle(puff.x, puff.y - 1.5 * t, radius);
  }
}

/** The cut: three drops falling off the entry. */
function cut(painter: SignaturePainter, land: Landing, t: number): void {
  for (const [index, offset] of [-2.5, 0.5, 3].entries()) {
    const fall = clamp01(t * 1.4 - index * 0.15) * 8;
    const drop = { x: land.entry.x + offset, y: land.entry.y + 1 + fall };
    painter.fillStyle(CUT_DROP, 1 - t * t);
    painter.fillCircle(drop.x, drop.y, 1.6);
    painter.lineStyle(0.6, STEEL_IRON, 0.7 * (1 - t * t));
    painter.strokeCircle(drop.x, drop.y, 1.6);
  }
}

/**
 * The brand: three tongues of flame at `entry`, `t` through their life, held
 * under `top`. Board A's, and the Paragon's off a standing spear (#5756).
 */
export function paintBrand(painter: SignaturePainter, entry: Point, top: number, t: number): void {
  const alpha = 1 - t * t;
  for (const [index, offset] of [-3, 0, 3].entries()) {
    const tall = (index === 1 ? 6 : 4.5) * (0.7 + 0.3 * Math.sin(Math.PI * clamp01(t * 2)));
    const base = { x: entry.x + offset, y: entry.y };
    const peak = under({ x: base.x + offset * 0.2, y: base.y - tall }, top);
    painter.fillStyle(BRAND_FLAME, alpha);
    painter.fillTriangle(base.x - 1.6, base.y, base.x + 1.6, base.y, peak.x, peak.y);
  }
}

/** The drain: a blue four-point star at the entry, two motes rising off the head. */
function drain(painter: SignaturePainter, land: Landing, t: number): void {
  const alpha = 1 - t * t;
  const { entry } = land;
  const star = DRAIN_STAR * (0.6 + 0.4 * easeOut(clamp01(t * 3)));
  painter.fillStyle(DRAIN_BLUE, alpha);
  painter.fillPoints(
    [
      { x: entry.x, y: entry.y - star },
      { x: entry.x + star * 0.3, y: entry.y - star * 0.3 },
      { x: entry.x + star, y: entry.y },
      { x: entry.x + star * 0.3, y: entry.y + star * 0.3 },
      { x: entry.x, y: entry.y + star },
      { x: entry.x - star * 0.3, y: entry.y + star * 0.3 },
      { x: entry.x - star, y: entry.y },
      { x: entry.x - star * 0.3, y: entry.y - star * 0.3 },
    ],
    true,
  );
  const head = land.hit.at.y - land.hit.tall;
  for (const offset of [-3, 3]) {
    const mote = {
      x: land.hit.at.x + offset,
      y: Math.max(head + 3 - DRAIN_RISE * t, land.top + 1.5),
    };
    painter.fillStyle(DRAIN_BLUE, alpha);
    painter.fillCircle(mote.x, mote.y, 1.4);
  }
}

/** The pierce: the head out the far side, past the far rim. */
function pierce(painter: SignaturePainter, land: Landing, alpha: number): void {
  if (alpha <= 0) {
    return;
  }
  // Out the far side, held under the head when that side is up the screen.
  const size = 3.4 * land.scale;
  const out = under(ahead(land.middle, land.way, land.radius + PIERCE_PAST), land.top + size);
  tip(painter, out, land.way, size);
}

/** A strike's box: its body, the shaft standing out of it, and its push and pierce past the rim. */
export function strikeBounds(x: number, y: number, radius: number): Box {
  const shaft = radius * SHAFT_IN + SHAFT_SHOWING + VANE_LONG + VANE_SPLAY;
  const reach = Math.max(radius + PIERCE_PAST + 4, shaft) + 2;
  return { left: x - reach, top: y - 60, right: x + reach, bottom: y + reach };
}

/** `hit`'s push on the floor, as `arrow` has it: none at 0, Melandru's only with crippled. */
export function strikeGround(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  arrow: Arrow,
): void {
  if (arrow.push === 0 || (arrow.pushWhenCrippled && !hit.applied.includes("crippled"))) {
    return;
  }
  const place = landing(frame, hit, arrow, CHEST_AT);
  push(painter, place, arrow.push, ageOf(frame), frame.reducedMotion);
}

/** `hit`'s strike over the body: the sparks, the standing shaft and the payoffs it carried. */
export function strikeAir(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  arrow: Arrow,
): void {
  const crippled = hit.applied.includes("crippled");
  const bleeding = hit.applied.includes("bleeding");
  const burning = hit.applied.includes("burning");
  const low = arrow.low || (crippled && !bleeding);
  const place = landing(frame, hit, arrow, low ? LEGS_AT : CHEST_AT);
  const age = ageOf(frame);
  const still = frame.reducedMotion;
  const fade = still ? 1 : 1 - clamp01((age - STRIKE_SECONDS * 0.75) / (STRIKE_SECONDS * 0.25));
  const handing = still || age < HANDOVER_SECONDS;
  const t = still ? 0.5 : clamp01(age / HANDOVER_SECONDS);
  if (arrow.pierce) {
    pierce(painter, place, fade);
  }
  shaft(painter, place, fade, {
    barbed: crippled,
    hot: burning && handing,
    needle: arrow.needle,
  });
  sparks(painter, place, age);
  if (!handing) {
    return;
  }
  if (crippled) {
    dust(painter, place, t);
  }
  if (bleeding) {
    cut(painter, place, t);
  }
  if (burning) {
    paintBrand(painter, place.entry, place.top, t);
  }
  if (hit.energyLost >= 1) {
    drain(painter, place, t);
  }
}

/** A shot's strike: the sparks, the standing shaft and the payoffs its hit carried. */
function land(arrow: Arrow): ImpactArt {
  const life = (): number => STRIKE_SECONDS;
  return {
    life,
    paintGround(painter, frame) {
      const hit = struck(frame);
      if (hit !== undefined && frame.age < life()) {
        strikeGround(painter, frame, hit, arrow);
      }
    },
    paintAir(painter, frame) {
      const hit = struck(frame);
      if (hit !== undefined && frame.age < life()) {
        strikeAir(painter, frame, hit, arrow);
      }
    },
    bounds: strikeBounds,
  };
}

// --- The twelve -------------------------------------------------------------------

function arrowSignature(arrow: Arrow): SkillSignature {
  return capped({ projectile: flight(arrow), impact: land(arrow) });
}

/** Power Shot: the baseline, the plain smear, the strike at the chest and the push at 1. */
export const POWER_SHOT = arrowSignature({ ...PLAIN, id: "ranger.power-shot", push: 1 });
/** Pin Down: the strike on the legs, the barb with crippled; no push. */
export const PIN_DOWN = arrowSignature({ ...PLAIN, id: "ranger.pin-down", low: true });
/** Crippling Shot: Pin Down's, the head rimmed gold. */
export const CRIPPLING_SHOT = arrowSignature({
  ...PLAIN,
  id: "ranger.crippling-shot",
  elite: true,
  low: true,
});
/** Hunter's Shot: the strike and the cut with bleeding; no push. */
export const HUNTERS_SHOT = arrowSignature({ ...PLAIN, id: "ranger.hunters-shot" });
/** Screaming Shot: the shriek on every flight, the push at 0.8, the cut within earshot. */
export const SCREAMING_SHOT = arrowSignature({
  ...PLAIN,
  id: "ranger.screaming-shot",
  shriek: true,
  push: 0.8,
});
/** Melandru's Shot: gold, the cut; with crippled, the barb at the feet and the push at 0.8. */
export const MELANDRUS_SHOT = arrowSignature({
  ...PLAIN,
  id: "ranger.melandrus-shot",
  elite: true,
  push: 0.8,
  pushWhenCrippled: true,
});
/** Burning Arrow: gold, the push at 0.8 and the brand with burning. */
export const BURNING_ARROW = arrowSignature({
  ...PLAIN,
  id: "ranger.burning-arrow",
  elite: true,
  push: 0.8,
});
/** Debilitating Shot: the strike and the drain; no push. */
export const DEBILITATING_SHOT = arrowSignature({ ...PLAIN, id: "ranger.debilitating-shot" });
/** Penetrating Attack: the pierce and the push at 0.8. */
export const PENETRATING_ATTACK = arrowSignature({
  ...PLAIN,
  id: "ranger.penetrating-attack",
  push: 0.8,
  pierce: true,
});
/** Sundering Attack: Penetrating's twin, the same look on purpose. */
export const SUNDERING_ATTACK = arrowSignature({
  ...PLAIN,
  id: "ranger.sundering-attack",
  push: 0.8,
  pierce: true,
});
/** Focused Shot: the long smear, three times the plain, and the push at 1. */
export const FOCUSED_SHOT = arrowSignature({ ...PLAIN, id: "ranger.focused-shot", push: 1 });
/** Needling Shot: the needle under a smear at 1.5, a smaller strike, the push at 0.8. */
export const NEEDLING_SHOT = arrowSignature({
  ...PLAIN,
  id: "ranger.needling-shot",
  needle: true,
  push: 0.8,
});

export const STEEL_ARROWS_SIGNATURES: SignatureTable = {
  // Marksmanship, the arrows (#5472).
  "ranger.power-shot": POWER_SHOT,
  "ranger.pin-down": PIN_DOWN,
  "ranger.crippling-shot": CRIPPLING_SHOT,
  "ranger.hunters-shot": HUNTERS_SHOT,
  "ranger.screaming-shot": SCREAMING_SHOT,
  "ranger.melandrus-shot": MELANDRUS_SHOT,
  "ranger.burning-arrow": BURNING_ARROW,
  "ranger.debilitating-shot": DEBILITATING_SHOT,
  "ranger.penetrating-attack": PENETRATING_ATTACK,
  "ranger.sundering-attack": SUNDERING_ATTACK,
  "ranger.focused-shot": FOCUSED_SHOT,
  "ranger.needling-shot": NEEDLING_SHOT,
};
