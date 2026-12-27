/**
 * The Dervish's zeals (epic #5273), as the asset-designer's study draws them
 * (docs/art/5273-holy-zeal-study.md, #5986): Mysticism's nine enchantments of
 * Holy's light. A Monk's Holy is held in a place, a brand or a lamp; a
 * Dervish's is worn all round.
 *
 * Each zeal lays the **wash**: the rim lit from inside, no heart, no edge and
 * nothing past it. Washes sum, so how many she wears reads as brightness: one
 * wash, painted by the first zeal on her for all of them, under every tell; the
 * four guards (`holy-avatars.ts`) lay theirs in the same sum.
 * Which she wears is the **tell**, a small gold mark in a slot of its own on
 * the lower half of the rim, fixed in view: the tongue (harm goes out), the
 * bead (energy comes back), the bar (health comes back) and the hollow
 * (something removed). A tell sits in a dark **seat**, for a figure has no
 * disc under it and gold is lost on a pale floor.
 *
 * Four of the nine burst as they are cast: the ray lands on her own feet and
 * the ring runs to the reach, a foe there or not. An end is the light going
 * out upward. What it gives comes in a message of its own: a ring with no ray
 * strikes, motes are energy and only energy, a bloom is health, a smudge
 * lifting is a cure. An engine's answer is its tell **flared**, white at its
 * core, with what it paid. Under reduced motion each stands still, and an end
 * dims in place.
 */

import { AREA_ADJACENT, AREA_NEARBY } from "@vibewars/game-core";

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { polar } from "./earth-prayers.js";
import type { Box } from "./graphics-cull.js";
import { smudgeLift } from "./holy-bond.js";
import { bloom, HEAL_SECONDS } from "./holy-mend.js";
import {
  flashRing,
  HOLY_CORE,
  HOLY_GOLD,
  HOLY_LIGHT,
  holyMotes,
  holyRay,
  RAY_HEIGHT,
  rayBeat,
} from "./holy-strikes.js";
import { answerBloom } from "./holy-worn.js";
import { bodyBounds, capped, chestOf, clamp01, holds, none } from "./signature-kit.js";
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
import { ELITE_GOLD, stroke } from "./steel-vocab.js";

// Holy, the zeals (E1).

// --- The wash ----------------------------------------------------------------------------

/** How deep inside the rim the wash reaches, u, and how strong it is at the rim. */
export const WASH_IN = 3.5;
export const WASH_ALPHA = 0.36;
/** The rings it is laid in, inside out. */
const WASH_RINGS = 7;
/** The bend of its fade: this share of its depth in from the rim it is down to this share of its light. */
const WASH_BEND = 0.4;
const WASH_BEND_LIGHT = 0.35;

/** The wash's light `share` of its depth in from the rim: 1 at the rim, 0 at its foot. */
function washLight(share: number): number {
  return share < WASH_BEND
    ? 1 - ((1 - WASH_BEND_LIGHT) * share) / WASH_BEND
    : (WASH_BEND_LIGHT * (1 - share)) / (1 - WASH_BEND);
}

/** The wash of `zeals` zeals in one round `body`, `grown` 0..1 in from the rim: as bright as one laid over the other. */
export function paintWash(
  painter: SignaturePainter,
  body: Body,
  grown: number,
  zeals: number,
): void {
  const ring = (WASH_IN * scaleOf(body) * grown) / WASH_RINGS;
  for (let index = 0; index < WASH_RINGS; index += 1) {
    const light = 1 - (1 - WASH_ALPHA * washLight(index / WASH_RINGS)) ** zeals;
    if (light > 0) {
      painter.lineStyle(ring, HOLY_LIGHT, light);
      painter.strokeCircle(body.at.x, body.at.y, body.radius - (index + 0.5) * ring);
    }
  }
}

// --- The tells ---------------------------------------------------------------------------

/** How far inside the rim the slots lie, u, and the turn from one to the next, from the right. */
export const SLOT_IN = 2.2;
export const SLOT_TURN = Math.PI / 8;
/** Two pieces of one tell, centre to centre along the rim, u. */
export const PIECE_APART = 1.8;

type Piece = "tongue" | "bead" | "bar" | "hollow";

interface Tell {
  /** 0 at the right, 4 at the bottom, 8 at the left. */
  readonly slot: number;
  readonly pieces: readonly Piece[];
  readonly tone: number;
}

/** Which zeal each tell says. No two of two pieces are neighbours, so none crowds the next. */
export const TELLS = {
  "balthazars-rage": { slot: 0, pieces: ["tongue", "tongue"], tone: HOLY_GOLD },
  "heart-of-holy-flame": { slot: 1, pieces: ["tongue"], tone: HOLY_GOLD },
  "zealous-renewal": { slot: 2, pieces: ["tongue", "bead"], tone: HOLY_GOLD },
  "mystic-corruption": { slot: 3, pieces: ["hollow"], tone: HOLY_GOLD },
  "pious-renewal": { slot: 4, pieces: ["bead", "bar"], tone: ELITE_GOLD },
  "mystic-vigor": { slot: 5, pieces: ["bar"], tone: HOLY_GOLD },
  "eremites-zeal": { slot: 6, pieces: ["bead", "bead"], tone: HOLY_GOLD },
  "arcane-zeal": { slot: 7, pieces: ["bead"], tone: ELITE_GOLD },
  meditation: { slot: 8, pieces: ["hollow", "bead"], tone: HOLY_GOLD },
} as const satisfies Record<string, Tell>;
export type ZealId = keyof typeof TELLS;

/** The Mysticism enchantments with no slot, whose washes sum with the zeals' (`holy-avatars.ts`, #6034). */
export const GUARDS = [
  "vow-of-silence",
  "intimidating-aura",
  "faithful-intervention",
  "watchful-intervention",
] as const;
export type GuardId = (typeof GUARDS)[number];

/** A body as a zeal lies on it. */
type Body = Pick<OnBodyFrame, "at" | "radius">;

/** A zeal's size scale: 1 on a body of radius 14, the study's. */
const scaleOf = (body: Body): number => body.radius / ACTOR_RADIUS;

/** The middle of `id`'s slot on `body`. */
export function slotAt(body: Body, id: ZealId): Point {
  return polar(body.at, body.radius - SLOT_IN * scaleOf(body), TELLS[id].slot * SLOT_TURN);
}

/** One piece where it lies: its middle, the way out of the body, and the body's scale. */
export interface Place {
  readonly at: Point;
  readonly angle: number;
  readonly scale: number;
}

/** `out` u toward the rim and `aside` u along it from a piece's middle. */
function from({ at, angle, scale }: Place, out: number, aside: number): Point {
  return {
    x: at.x + (Math.cos(angle) * out - Math.sin(angle) * aside) * scale,
    y: at.y + (Math.sin(angle) * out + Math.cos(angle) * aside) * scale,
  };
}

/** Half a tongue's width at its base, how far in that lies and how far out its tip, u. */
const TONGUE_HALF = 0.85;
const TONGUE_BASE = -1.1;
const TONGUE_TIP = SLOT_IN - 0.2;
/** The steps each side of a tongue is drawn in. */
const TONGUE_STEPS = 5;

/** A tongue's outline, `half` u wide at its base: two bowed sides meeting at the tip. */
function tongueShape(place: Place, half: number): Point[] {
  const side = (way: number): Point[] =>
    Array.from({ length: TONGUE_STEPS }, (_, step) => {
      const t = step / TONGUE_STEPS;
      const out = (1 - t) ** 2 * TONGUE_BASE + t ** 2 * TONGUE_TIP;
      const aside = (1 - t) ** 2 * half + 2 * t * (1 - t) * 0.9 * half;
      return from(place, out, way * aside);
    });
  return [...side(1), from(place, TONGUE_TIP, 0), ...side(-1).reverse()];
}

/** The steps each round end of a bar is drawn in. */
const BAR_STEPS = 8;

/** A flared bar's outline, `half` u thick each way from its line, its ends round: one shape, so no light doubles. */
function barShape(place: Place, half: number): Point[] {
  const end = (way: number): Point[] =>
    Array.from({ length: BAR_STEPS + 1 }, (_, step) => {
      const turn = (step / BAR_STEPS) * Math.PI;
      return from(place, way * Math.cos(turn) * half, way * (BAR_HALF + Math.sin(turn) * half));
    });
  return [...end(1), ...end(-1)];
}

/** A bead's radius, a hollow's and its line's width, u. */
const BEAD = 0.9;
const HOLLOW = 1;
const HOLLOW_LINE = 0.6;
/** A bar's width and half its length without its round ends, u: 2.6 u over all. */
export const BAR = 1;
const BAR_HALF = 0.8;
/** How far a soft halo reaches past a piece, and its light. */
const HALO = 1.5;
const HALO_ALPHA = 0.3;
const PIECE_ALPHA = 0.95;
/** How far a flared halo reaches, pieces, and the most it may, u: inside the rim. */
export const FLARE_HALO = 2.5;
export const FLARE_MOST = 2.1;
const FLARE_ALPHA = 0.6;
/** A flare's white core, pieces. */
const FLARE_CORE = 0.6;

/** A bar where it lies, `half` u each way without its round ends: its gold and its halo in `tone`. */
export function paintBar(
  painter: SignaturePainter,
  place: Place,
  half: number,
  tone: number,
  alpha: number,
): void {
  const ends = [from(place, 0, -half), from(place, 0, half)];
  stroke(painter, ends, BAR * 1.8 * place.scale, HOLY_LIGHT, HALO_ALPHA * alpha);
  stroke(painter, ends, BAR * place.scale, tone, PIECE_ALPHA * alpha);
  painter.fillStyle(tone, PIECE_ALPHA * alpha);
  for (const end of ends) {
    painter.fillCircle(end.x, end.y, (BAR / 2) * place.scale);
  }
}

/** A piece's gold and its halo in `tone`, its flare, and how far out its seat is full, u, round a point `out` u off. */
interface PieceLook {
  readonly seat: { readonly reach: number; readonly out: number };
  paint(painter: SignaturePainter, place: Place, tone: number, alpha: number): void;
  /** Flared: the swollen halo, out to `reach` u, and over it the piece, white at its core. None on a tongue, no engine's. */
  readonly flare?: {
    readonly reach: number;
    halo(painter: SignaturePainter, place: Place, alpha: number): void;
    paint(painter: SignaturePainter, place: Place, tone: number, alpha: number): void;
  };
}

/** A round piece's flared halo, `radius` u its own. */
function roundHalo(radius: number): Pick<NonNullable<PieceLook["flare"]>, "reach" | "halo"> {
  const reach = Math.min(FLARE_MOST, radius * FLARE_HALO);
  return {
    reach,
    halo(painter, { at, scale }, alpha) {
      painter.fillStyle(HOLY_GOLD, FLARE_ALPHA * alpha);
      painter.fillCircle(at.x, at.y, reach * scale);
    },
  };
}

const PIECES: Readonly<Record<Piece, PieceLook>> = {
  tongue: {
    seat: { reach: (TONGUE_TIP - TONGUE_BASE) / 2, out: (TONGUE_TIP + TONGUE_BASE) / 2 },
    paint(painter, place, tone, alpha) {
      painter.fillStyle(HOLY_LIGHT, HALO_ALPHA * alpha);
      painter.fillPoints(tongueShape(place, TONGUE_HALF * HALO), true);
      painter.fillStyle(tone, PIECE_ALPHA * alpha);
      painter.fillPoints(tongueShape(place, TONGUE_HALF), true);
    },
  },
  bead: {
    seat: { reach: BEAD, out: 0 },
    paint(painter, { at, scale }, tone, alpha) {
      painter.fillStyle(HOLY_LIGHT, HALO_ALPHA * alpha);
      painter.fillCircle(at.x, at.y, BEAD * HALO * scale);
      painter.fillStyle(tone, PIECE_ALPHA * alpha);
      painter.fillCircle(at.x, at.y, BEAD * scale);
    },
    flare: {
      ...roundHalo(BEAD),
      paint(painter, { at, scale }, tone, alpha) {
        painter.fillStyle(tone, PIECE_ALPHA * alpha);
        painter.fillCircle(at.x, at.y, BEAD * scale);
        painter.fillStyle(HOLY_CORE, alpha);
        painter.fillCircle(at.x, at.y, BEAD * FLARE_CORE * scale);
      },
    },
  },
  bar: {
    seat: { reach: BAR_HALF + BAR / 2, out: 0 },
    paint(painter, place, tone, alpha) {
      paintBar(painter, place, BAR_HALF, tone, alpha);
    },
    flare: {
      reach: BAR_HALF + (BAR / 2) * FLARE_HALO,
      halo(painter, place, alpha) {
        painter.fillStyle(HOLY_GOLD, FLARE_ALPHA * alpha);
        painter.fillPoints(barShape(place, (BAR / 2) * FLARE_HALO), true);
      },
      paint(painter, place, tone, alpha) {
        painter.fillStyle(tone, PIECE_ALPHA * alpha);
        painter.fillPoints(barShape(place, BAR / 2), true);
        painter.fillStyle(HOLY_CORE, alpha);
        painter.fillPoints(barShape(place, (BAR / 2) * FLARE_CORE), true);
      },
    },
  },
  hollow: {
    seat: { reach: HOLLOW + HOLLOW_LINE / 2, out: 0 },
    paint(painter, { at, scale }, tone, alpha) {
      painter.fillStyle(HOLY_LIGHT, HALO_ALPHA * alpha);
      painter.fillCircle(at.x, at.y, HOLLOW * HALO * scale);
      painter.lineStyle(HOLLOW_LINE * scale, tone, PIECE_ALPHA * alpha);
      painter.strokeCircle(at.x, at.y, HOLLOW * scale);
    },
    // Its white fills the hole, inside the line.
    flare: {
      ...roundHalo(HOLLOW),
      paint(painter, { at, scale }, tone, alpha) {
        painter.lineStyle(HOLLOW_LINE * scale, tone, PIECE_ALPHA * alpha);
        painter.strokeCircle(at.x, at.y, HOLLOW * scale);
        painter.fillStyle(HOLY_CORE, alpha);
        painter.fillCircle(at.x, at.y, (HOLLOW - HOLLOW_LINE / 2) * scale);
      },
    },
  },
};

/** A seat's dark, how strong it is under its piece and how far past it that feathers out, u. */
export const SEAT = 0x000000;
export const SEAT_ALPHA = 0.8;
export const SEAT_FEATHER = 0.9;
/** The discs a seat is laid in: each a step stronger, the last the piece's own size. */
const SEAT_DISCS = 4;

/** The seat round `at`, `strong` at its darkest, full out to `reach` px and feathered `feather` px past it. */
export function paintSeat(
  painter: SignaturePainter,
  at: Point,
  reach: number,
  feather: number,
  alpha: number,
  strong = SEAT_ALPHA,
): void {
  let laid = 0;
  for (let disc = 1; disc <= SEAT_DISCS; disc += 1) {
    const dark = (strong * alpha * disc) / SEAT_DISCS;
    // What this disc must add over the ones under it for `dark` in all.
    painter.fillStyle(SEAT, (dark - laid) / (1 - laid));
    painter.fillCircle(at.x, at.y, reach + feather * (1 - disc / SEAT_DISCS));
    laid = dark;
  }
}

/** The pieces of `id`'s tell where they lie on `body`, risen `lift` radii. */
function piecesOf(body: Body, id: ZealId, lift: number): { look: PieceLook; place: Place }[] {
  const { slot, pieces }: Tell = TELLS[id];
  const middle = slotAt(body, id);
  const slotPlace = {
    at: { x: middle.x, y: middle.y - lift * body.radius },
    angle: slot * SLOT_TURN,
    scale: scaleOf(body),
  };
  return pieces.map((piece, index) => ({
    look: PIECES[piece],
    place: {
      ...slotPlace,
      at: from(slotPlace, 0, (index - (pieces.length - 1) / 2) * PIECE_APART),
    },
  }));
}

/** `id`'s tell in its slot on `body`, risen `lift` radii, at `alpha`. */
function paintTell(
  painter: SignaturePainter,
  body: Body,
  id: ZealId,
  alpha: number,
  lift = 0,
): void {
  if (alpha <= 0) {
    return;
  }
  const { tone } = TELLS[id];
  const scale = scaleOf(body);
  const placed = piecesOf(body, id, lift);
  // Both seats first, so neither darkens the other's gold.
  for (const { look, place } of placed) {
    const { reach, out } = look.seat;
    paintSeat(painter, from(place, out, 0), reach * scale, SEAT_FEATHER * scale, alpha);
  }
  for (const { look, place } of placed) {
    look.paint(painter, place, tone, alpha);
  }
}

// --- Worn, and the light going out -------------------------------------------------------

/** How long the wash takes to grow in from the rim, s, and the share of it at which the tell lights. */
export const GROW_SECONDS = 0.3;
export const TELL_FROM = 0.6;
/** How long the light takes to go out, s, and how far the tell rises in it, radii. */
export const OUT_SECONDS = 0.6;
export const OUT_RISE = 0.25;

/** How far worn zeal `id` has grown, 0..1: whole under reduced motion and with no start. */
function grownOf({ clock, reducedMotion, wornStartedAt }: OnBodyFrame, id: string): number {
  const startedAt = wornStartedAt.get(id) ?? null;
  return reducedMotion || startedAt === null ? 1 : clamp01((clock - startedAt) / GROW_SECONDS);
}

/** How far the mark of worn `id` is lit, 0..1: late in the wash's growing. */
export const litOf = (frame: OnBodyFrame, id: string): number =>
  clamp01((grownOf(frame, id) - TELL_FROM) / (1 - TELL_FROM));

/** Whether status `id` lays a wash: a zeal's or a guard's. */
const washes = (id: string): id is ZealId | GuardId =>
  Object.hasOwn(TELLS, id) || GUARDS.some((guard) => guard === id);

/** The one wash of every zeal and guard on the body, painted by the first in paint order; one of its own past its end lays none. */
export function paintSummed(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  own: ZealId | GuardId,
): void {
  const washed = frame.worn.filter(washes);
  if (washed[0] !== own) {
    return;
  }
  const grown = washed.filter((id) => id !== own || holds(frame)).map((id) => grownOf(frame, id));
  const sum = grown.reduce((all, one) => all + one, 0);
  paintWash(painter, frame, Math.max(0, ...grown), sum);
}

/** `id` worn: its share of the wash and its tell, and both going out upward at its end. */
function wornArt(id: ZealId): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      paintSummed(painter, frame, id);
      if (holds(frame)) {
        paintTell(painter, frame, id, litOf(frame, id));
      }
    },
    bounds: bodyBounds(1, 4),
    end: {
      seconds: OUT_SECONDS,
      paint(painter, frame, t) {
        // A release spent it: the release's own ring stands alone.
        if (frame.releasedBy === null) {
          paintWash(painter, frame, 1, 1 - t);
          paintTell(painter, frame, id, 1 - t, frame.reducedMotion ? 0 : OUT_RISE * t);
        }
      },
    },
  };
}

// --- The burst, and what an end gives ----------------------------------------------------

/** How long the ring runs to its reach, s, and how soon it is gone after. */
export const RING_SECONDS = 0.3;
export const RING_FADE = 0.15;
/** A judgement's ray, px across at her feet. */
export const RAY_WIDTH = 3.5;
/** The motes energy comes back in, whatever the amount, and how far round the tell they start, px. */
export const PAY_MOTES = 3;
const PAY_SPREAD = 5;
/** How far the motes have risen while they stand under reduced motion. */
export const PAY_STILL = 0.3;

/** How long an engine's tell stays flared, s: full for the first half, out by the end. */
export const FLARE_SECONDS = 0.4;

/** `id`'s tell flared on `body`, over the worn one: still and full under reduced motion. */
function paintFlare(
  painter: SignaturePainter,
  body: Body,
  id: ZealId,
  { age, reducedMotion }: ImpactFrame,
): void {
  if (age >= FLARE_SECONDS) {
    return;
  }
  const alpha = reducedMotion ? 1 : clamp01(2 * (1 - age / FLARE_SECONDS));
  const scale = scaleOf(body);
  const placed = piecesOf(body, id, 0);
  // Every seat, then every halo, so none veils another piece's gold and white.
  for (const { look, place } of placed) {
    if (look.flare !== undefined) {
      paintSeat(painter, place.at, look.flare.reach * scale, SEAT_FEATHER * scale, alpha);
    }
  }
  for (const { look, place } of placed) {
    look.flare?.halo(painter, place, alpha);
  }
  for (const { look, place } of placed) {
    look.flare?.paint(painter, place, TELLS[id].tone, alpha);
  }
}

/** The ring from `start` px out of her feet to `reach`; at rest there under reduced motion. */
export function paintBurst(
  painter: SignaturePainter,
  frame: ImpactFrame,
  start: number,
  reach: number,
): void {
  const { casterFeet, age, reducedMotion } = frame;
  if (casterFeet === undefined || age >= RING_SECONDS + RING_FADE) {
    return;
  }
  const out = reducedMotion ? 1 : clamp01(age / RING_SECONDS);
  const alpha = reducedMotion ? 1 : clamp01(1 - (age - RING_SECONDS) / RING_FADE);
  flashRing(painter, casterFeet, start + (reach - start) * out, alpha);
}

/** What a zeal gives once worn, in a message of its own under its id. */
interface Gift {
  /** Whether `hit` got it. */
  readonly on?: (hit: Pick<ImpactHit, "applied" | "removedIds" | "healed">) => boolean;
  /** Whether energy to her is part of it. */
  readonly energy?: true;
  /** Whether its cast's own message gives it too. */
  readonly atCast?: true;
  /** Whether an engine gives it: the tell flares. */
  readonly flares?: true;
  readonly ground?: (painter: SignaturePainter, frame: ImpactFrame) => void;
  readonly air?: (painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit) => void;
}

/** Heart of Holy Flame's end sets foes Burning: the ring once more, from her rim, with no ray. */
const STRIKES: Gift = {
  on: (hit) => hit.applied.includes("burning"),
  ground(painter, frame) {
    paintBurst(painter, frame, ACTOR_RADIUS, AREA_NEARBY);
  },
};
/** Mystic Corruption's end: Disease lifting off each body it left. */
const CURES: Gift = { on: (hit) => hit.removedIds.includes("disease"), air: smudgeLift };
/** The bloom on `hit`'s chest for the health it got. */
export function healBloom(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): void {
  const k = frame.reducedMotion ? 1 : (2 * frame.age) / HEAL_SECONDS;
  bloom(painter, chestOf(hit), k, 1, answerBloom(hit.healedFor));
}
/** Health to her. */
const HEALS: Gift = { on: (hit) => hit.healed > 0, air: healBloom };
const PAYS: Gift = { energy: true };
/** Pious Renewal's end gives both. */
const RENEWS: Gift = { ...HEALS, ...PAYS };

/** The ring reaches this far, and the strike may be placed at any body in it or at her. */
export function burstBounds(reach: number, x: number, y: number): Box {
  const out = 2 * reach + 2 * ACTOR_RADIUS;
  return { left: x - out, top: y - out - RAY_HEIGHT, right: x + out, bottom: y + out };
}

/** `id`'s impact: the burst to `reach` px on its cast's message alone, and `gift` on any later one, or on both. */
function zealImpact(id: ZealId, reach: number | undefined, gift: Gift | undefined): ImpactArt {
  const gave = gift?.on ?? (() => false);
  const gives = ({ casterApplied }: Pick<ImpactFrame, "casterApplied">): boolean =>
    gift?.atCast === true || !casterApplied.includes(id);
  return {
    takes: (strike) =>
      (reach !== undefined && strike.casterApplied.includes(id)) ||
      (gives(strike) && ((gift?.energy === true && strike.energy) || strike.hits.some(gave))),
    life: () => OUT_SECONDS,
    paintGround(painter, frame) {
      if (!frame.casterApplied.includes(id)) {
        if (frame.hits.some(gave)) {
          gift?.ground?.(painter, frame);
        }
      } else if (reach !== undefined) {
        paintBurst(painter, frame, 0, reach);
      }
    },
    paintAir(painter, frame) {
      const feet = frame.casterFeet;
      if (feet !== undefined && reach !== undefined && frame.casterApplied.includes(id)) {
        holyRay(painter, feet, RAY_WIDTH, RAY_HEIGHT, rayBeat(frame));
      }
      if (!gives(frame)) {
        return;
      }
      const paid = gift?.energy === true && frame.energy;
      if (gift?.flares === true && feet !== undefined && (paid || frame.hits.some(gave))) {
        paintFlare(painter, { at: feet, radius: ACTOR_RADIUS }, id, frame);
      }
      for (const hit of frame.hits.filter(gave)) {
        gift?.air?.(painter, frame, hit);
      }
      if (paid && feet !== undefined) {
        const slot = slotAt({ at: feet, radius: ACTOR_RADIUS }, id);
        const k = frame.reducedMotion ? PAY_STILL : clamp01(frame.age / OUT_SECONDS);
        holyMotes(painter, slot, PAY_MOTES, PAY_SPREAD, frame.seed, k);
      }
    },
    bounds: (x, y) => burstBounds(reach ?? AREA_ADJACENT, x, y),
  };
}

/** `id`'s look: worn, and its burst and its gift where it has them. */
function zeal(id: ZealId, impact?: ImpactArt): SkillSignature {
  const onBody = wornArt(id);
  return impact === undefined ? { onBody } : capped({ onBody, impact });
}

export const HOLY_ZEALS_SIGNATURES: SignatureTable = {
  // Mysticism, the zeals worn (E1).
  "dervish.heart-of-holy-flame": zeal(
    "heart-of-holy-flame",
    zealImpact("heart-of-holy-flame", AREA_NEARBY, STRIKES),
  ),
  // Its end gives adrenaline, which no message tells: the light alone.
  "dervish.balthazars-rage": zeal(
    "balthazars-rage",
    zealImpact("balthazars-rage", AREA_NEARBY, undefined),
  ),
  // Paid at its early end and, the +1, on each hit (E2): the same motes.
  "dervish.zealous-renewal": zeal("zealous-renewal", {
    ...zealImpact("zealous-renewal", AREA_NEARBY, PAYS),
    energyOnly: true,
  }),
  "dervish.mystic-corruption": zeal("mystic-corruption", {
    ...zealImpact("mystic-corruption", AREA_ADJACENT, CURES),
    // The end only takes Disease off, everywhere in earshot.
    removalHits: true,
    hitBounds: (at) => burstBounds(0, at.x, at.y),
  }),
  // Its cast strikes nobody, and a ray lands on something: none.
  "dervish.pious-renewal": zeal("pious-renewal", {
    ...zealImpact("pious-renewal", undefined, RENEWS),
    energyOnly: true,
  }),
  // The engines and the payoffs (E2).
  "dervish.eremites-zeal": zeal("eremites-zeal", {
    ...zealImpact("eremites-zeal", undefined, { ...PAYS, atCast: true }),
    energyOnly: true,
  }),
  "dervish.meditation": zeal("meditation", {
    ...zealImpact("meditation", undefined, { ...PAYS, flares: true }),
    energyOnly: true,
  }),
  "dervish.arcane-zeal": zeal("arcane-zeal", {
    ...zealImpact("arcane-zeal", undefined, { ...PAYS, flares: true }),
    energyOnly: true,
  }),
  "dervish.mystic-vigor": zeal(
    "mystic-vigor",
    zealImpact("mystic-vigor", undefined, { ...HEALS, flares: true }),
  ),
};
