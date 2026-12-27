import type { CreatureLook } from "@vibewars/game-core";

import { creatureOutline, isSummonedLook } from "./creature-shape.js";
import { DARK_CAST } from "./dark-statuses.js";
import {
  DARK_DEEP,
  DARK_RIM,
  DARK_SMOKE,
  MAROON_LIT,
  darkPulse,
  darkSmoke,
  droplet,
  seeded,
  smokePool,
  tendril,
  wavePath,
} from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { clamp01, none, TURN } from "./signature-kit.js";
import type {
  CastArt,
  CastFrame,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { stackBadge } from "./sprite-stack.js";

/**
 * Death Magic, the rise and the vanish (#5407, ADR-0070), Necromancer
 * slice 4A of #5273 (docs/art/5273-dark-risen-study.md). Every animate is
 * cast the same way, the call: a smoke tendril from the hand along the
 * ground to the corpse the skill picks, a dark pulse where it arrives. A
 * minion is a figure, not a body: it comes up through smoke that curls
 * down off it and pools, bone splinters flying, 400 ms, and it goes the
 * same way backward, 500 ms, leaving nothing. Smoke that curls down is
 * the risen's; the Curses' smoke rises. Under the figure, one drip per
 * pip of the rot. Aura of the Lich wears the crown on its master's top rim.
 */

export const BONE = 0xd8d0bc;
const BONE_SHADE = 0x9a927f;
const GAP = 0x2a2230;
const FLESH = 0xb9a58f;
const FLESH_SHADE = 0x8c7a66;
const SEAM = 0x4a3a30;
const VAMP = 0x7a1f2b;

// --- The call -----------------------------------------------------------------

/** How long the call takes to run 70 % of the way, s: the rest follows the cast. */
const CALL_FIRST = 0.7;
const CALL_SHARE = 0.7;
/** How long the pulse on a called corpse lasts once the cast lets go, s. */
const PULSE_SECONDS = 0.35;
/** The call's width and wave, px. */
const CALL_WIDTH = 2.4;
const CALL_AMP = 3;
const CALL_SAG = 6;

/** How far the call has run, 0..1: 70 % in the cast's first 0.7 s, all of it as it lets go; `undefined` stopped short. */
export function callReach(frame: CastFrame): number | undefined {
  const { beat } = frame;
  if (beat.phase === "stopped") {
    return undefined;
  }
  if (frame.reducedMotion || beat.phase === "released") {
    return 1;
  }
  const elapsed = beat.progress * beat.seconds;
  const first = Math.min(CALL_FIRST, CALL_SHARE * beat.seconds);
  return elapsed < first
    ? (CALL_SHARE * elapsed) / first
    : CALL_SHARE +
        (1 - CALL_SHARE) * clamp01((elapsed - first) / Math.max(0.01, beat.seconds - first));
}

/** The first `k` of the path `points`, cut between two points. */
function upTo(points: readonly Point[], k: number): Point[] {
  const at = clamp01(k) * (points.length - 1);
  const whole = Math.floor(at);
  const out = points.slice(0, whole + 1);
  const next = points[whole + 1];
  const last = points[whole];
  if (next !== undefined && last !== undefined && at > whole) {
    const t = at - whole;
    out.push({ x: last.x + (next.x - last.x) * t, y: last.y + (next.y - last.y) * t });
  }
  return out;
}

/**
 * The animates' cast: the Dark hand smoke, and from the hand one call to
 * each corpse in `frame.corpses`. With none, the hand's smoke alone.
 */
const CALL: CastArt = {
  paintGround(painter, frame) {
    DARK_CAST.paintGround(painter, frame);
    const reach = callReach(frame);
    if (reach === undefined) {
      return;
    }
    frame.corpses.forEach((corpse, index) => {
      const path = wavePath(
        frame.hand,
        corpse,
        CALL_AMP,
        CALL_SAG,
        seeded(frame.seed + index * 131),
      );
      tendril(painter, upTo(path, reach), CALL_WIDTH, 0.9);
      if (frame.beat.phase === "released") {
        const strength = frame.reducedMotion ? 1 : 1 - clamp01(frame.beat.since / PULSE_SECONDS);
        darkPulse(painter, corpse, 6, strength);
      }
    });
  },
  paintAir(painter, frame) {
    DARK_CAST.paintAir(painter, frame);
  },
};

// --- The figures ----------------------------------------------------------------

/** The Necromancer's minions: every look that rises and vanishes. */
export type RisenLook =
  | "bone-minion"
  | "bone-horror"
  | "bone-fiend"
  | "vampiric-horror"
  | "shambling-horror"
  | "jagged-horror"
  | "flesh-golem";

/** A figure's height above its plate and its ribs' half-width, px, and how many ribs; none for flesh. */
interface Figure {
  readonly tall: number;
  readonly wide: number;
  readonly ribs: number;
  /** How far it leans forward per px it stands, the shambling stoop. */
  readonly lean: number;
  /** The smoke pool's size beside a horror's. */
  readonly pool: number;
}

const FIGURES: Readonly<Record<RisenLook, Figure>> = {
  "bone-minion": { tall: 15, wide: 5, ribs: 3, lean: 0, pool: 0.8 },
  "bone-horror": { tall: 21, wide: 7, ribs: 4, lean: 0, pool: 1 },
  "bone-fiend": { tall: 21, wide: 7, ribs: 4, lean: 0, pool: 1 },
  "vampiric-horror": { tall: 21, wide: 7, ribs: 4, lean: 0, pool: 1 },
  "shambling-horror": { tall: 19, wide: 7, ribs: 4, lean: 0.25, pool: 1 },
  "jagged-horror": { tall: 20, wide: 7, ribs: 4, lean: 0, pool: 1 },
  "flesh-golem": { tall: 27, wide: 10, ribs: 0, lean: 0, pool: 1.4 },
};

/** Whether `look` is a minion that rises and vanishes. */
export function isRisenLook(look: CreatureLook | undefined): look is RisenLook {
  return look !== undefined && look in FIGURES;
}

/** `count` points round `at`, `rx` by `ry`. */
function ellipse(at: Point, rx: number, ry: number, count = 12): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * TURN;
    return { x: at.x + Math.cos(angle) * rx, y: at.y + Math.sin(angle) * ry };
  });
}

/**
 * The figure of `look` standing on `feet`, `k` of its height up (it rises
 * and folds by this), at `alpha`; `glow` lights the vampiric ribs. Kinds
 * are told by silhouette: three ribs or four, the fiend's spike, the
 * vampiric glow, the shambling stoop with one arm down, the jagged spurs,
 * the golem's flesh with two seams and a fist each side.
 */
function figure(
  painter: SignaturePainter,
  feet: Point,
  look: RisenLook,
  k: number,
  alpha: number,
  glow: boolean,
): void {
  if (k <= 0 || alpha <= 0) {
    return;
  }
  const { tall, wide, ribs, lean } = FIGURES[look];
  const h = tall * k;
  const at = (share: number, dx = 0): Point => ({
    x: feet.x + dx + lean * share * h,
    y: feet.y - share * h,
  });
  const line = (from: Point, to: Point, width: number, colour: number): void => {
    painter.lineStyle(width, colour, alpha);
    painter.lineBetween(from.x, from.y, to.x, to.y);
  };
  if (look === "flesh-golem") {
    for (const side of [-1, 1]) {
      line(at(0, side * wide * 0.45), at(0.3, side * wide * 0.4), 3.2, FLESH_SHADE);
    }
    const middle = at(0.6);
    painter.fillStyle(FLESH, alpha);
    painter.fillPoints(ellipse(middle, wide, h * 0.32), true);
    painter.lineStyle(1, SEAM, 0.8 * alpha);
    painter.strokePoints(ellipse(middle, wide, h * 0.32), true);
    for (const share of [0.5, 0.68]) {
      line(at(share, -wide * 0.85), at(share + 0.03, wide * 0.85), 1, SEAM);
    }
    for (const side of [-1, 1]) {
      const fist = at(0.36, side * (wide + 2));
      painter.fillStyle(FLESH_SHADE, alpha);
      painter.fillCircle(fist.x, fist.y, 3);
      painter.fillStyle(FLESH, alpha);
      painter.fillCircle(fist.x, fist.y, 2.2);
    }
    const head = at(0.95);
    painter.fillStyle(FLESH, alpha);
    painter.fillCircle(head.x, head.y, 2.8);
    line(at(0.95, -1.8), at(0.95, 1.8), 0.8, SEAM);
    return;
  }
  for (const side of [-1, 1]) {
    line(at(0, side * wide * 0.35), at(0.32, side * wide * 0.22), 1.4, BONE);
  }
  // The cage: dark between the ribs, so a figure reads on pale marble by its gaps.
  const cage = at(0.6);
  painter.fillStyle(GAP, 0.85 * alpha);
  painter.fillPoints(ellipse(cage, wide * 0.85, h * 0.2), true);
  if (look === "vampiric-horror" && glow) {
    painter.fillStyle(VAMP, alpha);
    painter.fillCircle(cage.x, cage.y, wide * 0.5);
    painter.fillStyle(MAROON_LIT, alpha);
    painter.fillCircle(cage.x, cage.y, wide * 0.2);
  }
  line(at(0.32), at(0.84), 1.2, BONE_SHADE);
  painter.fillStyle(BONE, alpha);
  painter.fillPoints(ellipse(at(0.34), wide * 0.5, 1.4, 8), true);
  for (let rib = 0; rib < ribs; rib += 1) {
    const share = 0.46 + (rib * 0.3) / Math.max(1, ribs - 1);
    painter.lineStyle(1.3, BONE, alpha);
    painter.strokePoints(ellipse(at(share), wide * (0.85 - 0.08 * Math.abs(rib - 1.5)), 1.3), true);
  }
  if (look === "shambling-horror") {
    // One arm hanging off the leaning shoulder, nearly to the ground.
    const fist = at(0.1, wide + 1);
    line(at(0.8, wide * 0.8), fist, 1.4, BONE);
    painter.fillStyle(BONE, alpha);
    painter.fillCircle(fist.x, fist.y, 1.6);
  }
  if (look === "jagged-horror") {
    for (const side of [-1, 1]) {
      for (const [share, out] of [
        [0.8, 5],
        [0.7, 4],
      ] as const) {
        const a = at(share - 0.03, side * wide * 0.8);
        const b = at(share + 0.05, side * wide * 0.8);
        const tip = at(share + 0.1, side * (wide + out));
        painter.fillStyle(BONE, alpha);
        painter.fillTriangle(a.x, a.y, b.x, b.y, tip.x, tip.y);
      }
    }
  }
  const skull = at(0.9);
  const round = Math.min(3.6, wide * 0.5);
  painter.fillStyle(BONE, alpha);
  painter.fillCircle(skull.x, skull.y, round);
  painter.fillStyle(GAP, alpha);
  painter.fillCircle(skull.x - round * 0.38, skull.y, round * 0.24);
  painter.fillCircle(skull.x + round * 0.38, skull.y, round * 0.24);
  if (look === "bone-fiend") {
    // The figure's only line above a skull: a spike up and back off the shoulders, a knob at its tip.
    const tip = at(1.18, -wide * 1.1);
    line(at(0.76, -wide * 0.5), tip, 1.6, BONE);
    painter.fillStyle(BONE, alpha);
    painter.fillCircle(tip.x, tip.y, 1.4);
  }
}

// --- The rise and the vanish ----------------------------------------------------

/** One frame of a rise or a vanish, as its art sees it. */
export interface RisenFrame {
  /** The figure's feet, world px, lifted by its layer. */
  readonly at: Point;
  /** Its plate's radius, world px, and colour. */
  readonly radius: number;
  readonly team: number;
  /** How far the beat is, 0..1. */
  readonly t: number;
  readonly reducedMotion: boolean;
  readonly seed: number;
}

/** A minion's rise or vanish, a beat of `seconds`, drawn where it stands. */
export interface RisenArt {
  readonly seconds: number;
  /** Paints what lies on the ground: under bodies. */
  paintGround(painter: SignaturePainter, frame: RisenFrame): void;
  /** Paints the figure and its smoke: over bodies. */
  paintAir(painter: SignaturePainter, frame: RisenFrame): void;
  /** Everything it may paint for a figure at `x`, `y` on a plate `radius` round, world px. */
  bounds(x: number, y: number, radius: number): Box;
}

export const RISE_SECONDS = 0.4;
export const VANISH_SECONDS = 0.5;
/** How far a splinter flies, px at most, and how high a figure's spike and smoke reach past it. */
const FLUNG = 31;
const SPLINTERS = 5;

/** Reduced motion holds the beat at its middle (#5407): half up, pooled, no splinters. */
function beatOf(frame: RisenFrame): number {
  return frame.reducedMotion ? 0.5 : clamp01(frame.t);
}

function risenBounds(look: RisenLook): RisenArt["bounds"] {
  const { tall, wide } = FIGURES[look];
  return (x, y, radius) => {
    const side = Math.max(FLUNG + 6, wide * 2 + 8, radius * 1.3);
    return {
      left: x - side,
      top: y - Math.max(tall * 1.25, FLUNG) - 8,
      right: x + side,
      bottom: y + Math.max(12, radius * 1.3),
    };
  };
}

function rise(look: RisenLook): RisenArt {
  const shape = FIGURES[look];
  return {
    seconds: RISE_SECONDS,
    paintGround(painter, frame) {
      const t = beatOf(frame);
      smokePool(
        painter,
        frame.at,
        (6 + 8 * Math.min(1, t * 1.4)) * shape.pool,
        0.9 * (1 - t * 0.4),
      );
    },
    paintAir(painter, frame) {
      const t = beatOf(frame);
      const k = clamp01((t - 0.15) / 0.75);
      const { at } = frame;
      if (!frame.reducedMotion) {
        darkSmoke(
          painter,
          { x: at.x, y: at.y - shape.tall * k * 0.6 },
          at.y + 2,
          frame.seed,
          t < 0.5 ? 0.5 + t : 1.5 - t,
          Math.min(1, 1.6 - t * 1.2) * 0.7,
          4,
        );
      }
      figure(painter, at, look, k, 1, look !== "vampiric-horror" || t >= 0.6);
      if (frame.reducedMotion || t <= 0.2 || t >= 0.95) {
        return;
      }
      const rnd = seeded(frame.seed + 7);
      for (let index = 0; index < SPLINTERS; index += 1) {
        const angle = -TURN / 4 + (index - (SPLINTERS - 1) / 2) * 0.5;
        const d = { x: Math.cos(angle), y: Math.sin(angle) };
        const far = 10 + 14 * t + rnd() * 4;
        const p = { x: at.x + d.x * far, y: at.y + d.y * far };
        painter.lineStyle(1.2, BONE, 0.9 * (1 - t));
        painter.lineBetween(p.x, p.y, p.x + d.x * 2.5, p.y + d.y * 2.5);
        if (look === "vampiric-horror" && index % 2 === 0) {
          // The wet rise: maroon droplets flung up with the splinters.
          droplet(painter, { x: p.x - d.x * 4, y: p.y - d.y * 4 }, 1.1, d, 0.5, 1 - t);
        }
      }
    },
    bounds: risenBounds(look),
  };
}

/** How much of a vanish's smoke is left at `t`: all of it, thinning to none over its last 30 %. */
function gone(t: number): number {
  return 1 - clamp01((t - 0.7) / 0.3);
}

function vanish(look: RisenLook): RisenArt {
  const shape = FIGURES[look];
  return {
    seconds: VANISH_SECONDS,
    paintGround(painter, frame) {
      const t = beatOf(frame);
      const { at } = frame;
      painter.fillStyle(frame.team, 1 - t);
      painter.fillPoints(creatureOutline(at.x, at.y, frame.radius), true);
      smokePool(painter, at, 8 * (0.6 + 0.6 * t) * shape.pool, 0.85 * gone(t));
    },
    paintAir(painter, frame) {
      const t = beatOf(frame);
      const { at } = frame;
      const k = 1 - t * 0.6;
      figure(painter, at, look, k, 1 - t, true);
      if (!frame.reducedMotion) {
        darkSmoke(
          painter,
          { x: at.x, y: at.y - shape.tall * 0.5 * k },
          at.y + 2,
          frame.seed,
          0.4 + t * 0.8,
          (1 - t * 0.5) * 0.8 * gone(t),
          3,
        );
      }
    },
    bounds: risenBounds(look),
  };
}

/** Each minion's rise and vanish, keyed on its look, not its skill (#5407). */
export const RISEN_LOOKS: Readonly<Record<RisenLook, { rise: RisenArt; vanish: RisenArt }>> =
  Object.fromEntries(
    (Object.keys(FIGURES) as RisenLook[]).map((look) => [
      look,
      { rise: rise(look), vanish: vanish(look) },
    ]),
  ) as Record<RisenLook, { rise: RisenArt; vanish: RisenArt }>;

/** Where a minion was last seen: what its vanish needs once it is gone. */
export interface RisenSeen {
  readonly position: Point;
  readonly look: RisenLook;
  readonly layer: number;
  readonly radius: number;
  readonly team: number;
}

/** What `risenChanges` reads off a body. */
export interface RisenBody {
  readonly id: string;
  readonly position: Point;
  readonly layer: number;
  readonly radius: number;
  readonly creatureLook: CreatureLook | undefined;
  readonly dead: boolean;
}

/**
 * The minions that arrived and left between `previous` and `actors`, and
 * what to remember for the next snapshot. An arrival is a living minion
 * whose id was not seen; a departure, a seen id that is gone. With no
 * `previous`, a scene's first snapshot, nothing arrived.
 */
export function risenChanges<T extends RisenBody>(
  previous: ReadonlyMap<string, RisenSeen> | undefined,
  actors: readonly T[],
  teamOf: (actor: T) => number,
): {
  arrived: T[];
  left: RisenSeen[];
  seen: Map<string, RisenSeen>;
} {
  const seen = new Map<string, RisenSeen>();
  const arrived: T[] = [];
  for (const actor of actors) {
    const look = actor.creatureLook;
    if (!isRisenLook(look) || actor.dead) {
      continue;
    }
    seen.set(actor.id, {
      position: actor.position,
      look,
      layer: actor.layer,
      radius: actor.radius,
      team: teamOf(actor),
    });
    if (previous !== undefined && !previous.has(actor.id)) {
      arrived.push(actor);
    }
  }
  const left =
    previous === undefined
      ? []
      : [...previous].filter(([id]) => !seen.has(id)).map(([, last]) => last);
  return { arrived, left, seen };
}

/**
 * The minions (#5408) and spirits (#6035) in `before` with no body in `now`,
 * by id, as they last stood: a spent one, or one a strike killed, dead or
 * alive when last seen.
 */
export function summonedLeft<T extends RisenBody>(
  before: readonly T[],
  now: readonly T[],
): Map<string, T> {
  const here = new Set(now.map(({ id }) => id));
  return new Map(
    before.flatMap((body) =>
      isSummonedLook(body.creatureLook) && !here.has(body.id) ? [[body.id, body] as const] : [],
    ),
  );
}

/**
 * The body a strike's `id` lands on: the one drawn, or a minion or spirit
 * that left at the last snapshot change and was not seen by the strike yet,
 * `gone` (#5408): Taste of Death kills its minion, which may leave before
 * its message is read. `undefined` for neither.
 */
export function struckBody<T extends RisenBody>(
  id: string,
  drawn: readonly T[],
  left: ReadonlyMap<string, T>,
  seen: boolean,
): { readonly body: T; readonly gone: boolean } | undefined {
  const body = drawn.find((each) => each.id === id);
  if (body !== undefined) {
    return { body, gone: false };
  }
  const last = seen ? undefined : left.get(id);
  return last === undefined ? undefined : { body: last, gone: true };
}

/** How late a second bone minion out of the same corpse starts, s, and how near counts as the same. */
export const MINION_STAGGER = 0.15;
const STAGGER_REACH = 20;

/**
 * Each arrival's delay, s, in `arrived` order: a bone minion starts
 * `MINION_STAGGER` late when another bone minion before it arrived within
 * 20 px, Animate Bone Minions' second figure one beat behind the first.
 */
export function riseDelays(arrived: readonly RisenBody[]): number[] {
  return arrived.map((actor, index) =>
    actor.creatureLook === "bone-minion" &&
    arrived
      .slice(0, index)
      .some(
        (other) =>
          other.creatureLook === "bone-minion" &&
          Math.hypot(other.position.x - actor.position.x, other.position.y - actor.position.y) <=
            STAGGER_REACH,
      )
      ? MINION_STAGGER
      : 0,
  );
}

// --- The rot --------------------------------------------------------------------

/** The most drips the rot shows. */
const ROT_CAP = 4;
/** How long a drip takes from the ribs to the plate, s. */
const DRIP_SECONDS = 1.2;

/** How many drips a minion's rot shows: one per pip it degenerates, four at most. */
export function rotDrips(healthPips: number): number {
  return Math.min(ROT_CAP, Math.max(0, -healthPips));
}

/**
 * The rot (#5407): `count` smoke drips off the ribs of `look` standing on
 * `feet`, each falling onto the plate, where it leaves a blot with a lit
 * back for dark floors. Under reduced motion each drip stands, whole.
 */
export function paintRot(
  painter: SignaturePainter,
  feet: Point,
  look: RisenLook,
  count: number,
  clock: number,
  reducedMotion: boolean,
  seed: number,
): void {
  const { tall, wide } = FIGURES[look];
  const rnd = seeded(seed);
  for (let index = 0; index < count; index += 1) {
    const x = feet.x + (rnd() - 0.5) * wide * 1.6;
    const from = feet.y - tall * (0.35 + rnd() * 0.3);
    const phase = reducedMotion ? 0 : (clock / DRIP_SECONDS + index * 0.27 + rnd()) % 1;
    painter.fillStyle(DARK_RIM, 0.3);
    painter.fillCircle(x, feet.y + 1, 2);
    painter.fillStyle(DARK_DEEP, 0.7);
    painter.fillCircle(x, feet.y + 1, 1.5);
    for (let step = 0; step < 4; step += 1) {
      const t = reducedMotion ? step / 4 : clamp01(phase - step * 0.06);
      painter.fillStyle(
        DARK_SMOKE,
        (0.8 - (step / 4) * 0.4) * (reducedMotion ? 1 : 1 - phase * 0.3),
      );
      painter.fillCircle(
        x + Math.sin(t * 5 + index) * 0.8,
        from + (feet.y - from) * t,
        1.4 * (1 - step * 0.12),
      );
    }
  }
}

// --- Aura of the Lich: the crown -----------------------------------------------

/** How long the crown grows in over the master, s. */
const CROWN_GROW = 0.6;
/** How high each horn stands over the top rim, px: inside r+6. */
const CROWN_HORN = 5;
/** How far out of the badge's rim a horn's base stands, px. */
const CROWN_GAP = 1.5;

/**
 * The stack badge's disc over `frame`'s body (ADR-0057): its centre and
 * radius, the rim included, the same numbers the arena paints it with.
 */
function crownBadge(frame: OnBodyFrame): { readonly at: Point; readonly radius: number } {
  const badge = stackBadge(frame.radius, frame.tall / frame.radius);
  return { at: { x: frame.at.x, y: frame.at.y - badge.rise }, radius: badge.radius + 1 };
}

/** How far the smoke drifts down under the badge over its loop, px. */
const CROWN_DRIFT = 1.5;

/**
 * The lowest the crown's smoke reaches over `frame`'s body, grown in and
 * at the bottom of its drift: what a mark on the chest keeps under (#5408).
 */
export function crownLowest(frame: OnBodyFrame): number {
  const badge = crownBadge(frame);
  return badge.at.y + badge.radius + 1.8 + CROWN_DRIFT + 1.8 + 1.3;
}

/**
 * The crown (#5407, #5435): two bone horns flanking the master's stack
 * badge, smoke curling between them under the badge's lower edge.
 */
function paintCrown(painter: SignaturePainter, frame: OnBodyFrame): void {
  const grown =
    frame.reducedMotion || frame.startedAt === null
      ? 1
      : clamp01((frame.clock - frame.startedAt) / CROWN_GROW);
  const top = frame.at.y - frame.tall;
  const { x } = frame.at;
  const badge = crownBadge(frame);
  const spread = badge.radius - 1 + CROWN_GAP;
  for (const side of [-1, 1]) {
    const base = { x: x + side * spread, y: top + 2 };
    // Leaning outward, away from the badge.
    const tip = { x: base.x + side * 1.2, y: base.y - CROWN_HORN * grown };
    painter.fillStyle(BONE, 0.95);
    painter.fillTriangle(base.x - 1.6, base.y, base.x + 1.6, base.y, tip.x, tip.y);
  }
  const drift = frame.reducedMotion ? 0.5 : (frame.clock * 0.6 + frame.seed * 0.01) % 1;
  // Under the disc's lowest point, so the badge never hides it.
  const under = badge.at.y + badge.radius;
  for (const side of [-1, 1]) {
    const at = { x: x + side * spread * 0.4, y: under + 1.8 * grown + drift * CROWN_DRIFT };
    painter.fillStyle(DARK_SMOKE, 0.8 * grown);
    painter.fillCircle(at.x, at.y, 1.8 * grown);
    painter.fillStyle(DARK_SMOKE, 0.5 * grown);
    painter.fillCircle(at.x, at.y + 1.8 * grown, 1.3 * grown);
  }
}

const CROWN: OnBodyArt = {
  paintUnder: none,
  paintOver: paintCrown,
  bounds: (x, y, tall, radius) => ({
    left: x - radius - 6,
    top: y - tall - 6,
    right: x + radius + 6,
    bottom: y,
  }),
};

// --- The seven ------------------------------------------------------------------

/** Every animate (#5407): the call. The rest is the rise and vanish, keyed on the look. */
export const ANIMATE: SkillSignature = { cast: CALL };
/** Aura of the Lich: one call per fresh corpse in earshot, and the crown worn. */
export const AURA_OF_THE_LICH: SkillSignature = { cast: CALL, onBody: CROWN };

export const DARK_RISEN_SIGNATURES: SignatureTable = {
  // Death Magic: the rise and the vanish (#5407).
  "necromancer.animate-bone-horror": ANIMATE,
  "necromancer.animate-bone-minions": ANIMATE,
  "necromancer.animate-bone-fiend": ANIMATE,
  "necromancer.animate-vampiric-horror": ANIMATE,
  "necromancer.animate-shambling-horror": ANIMATE,
  "necromancer.animate-flesh-golem": ANIMATE,
  "necromancer.aura-of-the-lich": AURA_OF_THE_LICH,
};
