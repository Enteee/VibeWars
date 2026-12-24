/**
 * Death Magic, Verata and the death marks (#5412, epic #5273): the six that
 * take a minion by the eye and mark a body to go off, from the asset
 * designer's study (`docs/art/5273-dark-corpse-study.md`, rows 8 to 13).
 *
 * The eye is Verata's word. The wire carries only a creature's owner, so a
 * take is read off the snapshot: a creature whose side changes plays the eye
 * beat on its skull, and when it now has an owner in view Blood's gaze runs
 * from that owner's eyes to it and the eye stays open while the owner keeps
 * it. That memory is the client's alone: a late spectator sees no eyes.
 *
 * Four worn marks, each in a place no other Dark mark uses, all inside r+6:
 * the knuckle behind the heels, the bile at the mouth's corners, the charge
 * at the ribs or under the chest, the sheath between the rim and the brass
 * ring. On the master, Verata's Aura's beads ride the brass ring. The three
 * bursts, the nova, the bile's and the sheath's flare, are told by colour and
 * by what rides the ring.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { ENCHANT_RING_OFFSET } from "./body-rings.js";
import { HEAD_LIFT } from "./body-conditions.js";
import { throatOf } from "./dark-casting.js";
import { priced } from "./dark-gifts.js";
import { BONE } from "./dark-risen.js";
import { colourOf, flankOf, paintClots } from "./dark-rot.js";
import { gazeBeam } from "./dark-steals.js";
import { arc, DARK_CAST, END_SECONDS, formedOf, hex, LIT } from "./dark-statuses.js";
import {
  between,
  DARK_DEEP,
  DARK_GREEN,
  DARK_GREEN_DEEP,
  DARK_PULSE,
  DARK_RIM,
  DARK_SMOKE,
  droplet,
  eyesOf,
  MAROON,
  seeded,
} from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import {
  bodyBounds,
  boundsAround,
  capped,
  CASTER_HAND,
  clamp01,
  easeOut,
  holds,
  none,
  spent,
  TURN,
  upBody,
} from "./signature-kit.js";
import type {
  CastArt,
  ImpactFrame,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { ellipse } from "./water-strikes.js";

// --- The turn: a creature changing sides ---------------------------------------------------

/** What `creatureTurns` and `eyesAfter` read off a body. */
export interface TurnBody {
  readonly id: string;
  /** Its side as the viewer sees it: a masterless minion's is not the viewer's own. */
  readonly team: string;
  readonly ownerId: string | undefined;
  readonly creatureLook: string | undefined;
  readonly dead: boolean;
}

/** A creature that changed sides between two snapshots (#5412): to which, and who owns it now. */
export interface CreatureTurn {
  readonly id: string;
  readonly toTeam: string;
  readonly ownerId: string | undefined;
}

/**
 * The creatures in both `previous` and `actors` whose side changed between
 * them (#5412): a gaze or an aura's take, or a bond broken. A body in only
 * one of them turned nothing; nor does a player.
 */
export function creatureTurns(
  previous: readonly TurnBody[],
  actors: readonly TurnBody[],
): CreatureTurn[] {
  const before = new Map<string, string>();
  for (const body of previous) {
    if (body.creatureLook !== undefined) {
      before.set(body.id, body.team);
    }
  }
  const turns: CreatureTurn[] = [];
  for (const body of actors) {
    const was = body.creatureLook === undefined ? undefined : before.get(body.id);
    if (was !== undefined && was !== body.team) {
      turns.push({ id: body.id, toTeam: body.team, ownerId: body.ownerId });
    }
  }
  return turns;
}

/**
 * The creatures wearing a stayed eye after a snapshot (#5412), by id, to the
 * owner that keeps them: `eyes` less any that left, fell or changed owner,
 * then each of `turns` taken out and put back if its new owner is in view.
 * A masterless minion has no owner and wears none.
 */
export function eyesAfter(
  eyes: ReadonlyMap<string, string>,
  turns: readonly CreatureTurn[],
  actors: readonly TurnBody[],
): Map<string, string> {
  const bodies = new Map(actors.map((body) => [body.id, body] as const));
  const next = new Map<string, string>();
  for (const [id, owner] of eyes) {
    const body = bodies.get(id);
    if (body !== undefined && !body.dead && body.ownerId === owner) {
      next.set(id, owner);
    }
  }
  for (const turn of turns) {
    next.delete(turn.id);
    if (turn.ownerId !== undefined && bodies.has(turn.ownerId)) {
      next.set(turn.id, turn.ownerId);
    }
  }
  return next;
}

/** How many creatures in `eyes` `ownerId` keeps (#5412): the minions bound to it. */
export function boundTo(eyes: ReadonlyMap<string, string>, ownerId: string): number {
  let bound = 0;
  for (const owner of eyes.values()) {
    bound += owner === ownerId ? 1 : 0;
  }
  return bound;
}

// --- The eye beat ---------------------------------------------------------------------------

/** How long the eye beat plays, s, and the share of it the gaze takes to reach. */
export const EYE_SECONDS = 0.3;
const GAZE_REACH = 1 / 3;
/** The gaze's width, px: Vampiric Gaze's. */
const GAZE_WIDTH = 2.2;
/** The eye's socket and its bead, px, and how far round the skull its box reaches. */
const SOCKET = 2.3;
const EYE_BEAD = 1.3;
const EYE_REACH = 4;

/** The skull of a body standing at `at`, `tall` high: where the eye sits. */
export function skullOf(at: Point, tall: number): Point {
  return { x: at.x, y: at.y - tall * HEAD_LIFT };
}

/** The eyes of a body standing at `at`, `tall` high: over its hand, where a gaze leaves. */
export function eyesAbove(at: Point, tall: number): Point {
  return eyesOf({ x: at.x, y: at.y - tall * CASTER_HAND });
}

/**
 * How open the eye is, 0..1, `t` of the way through its beat; `undefined`
 * past it. An eye that stays opens and is held; one that does not opens and
 * closes in the beat. Under reduced motion it is open for the beat, then cut
 * or held.
 */
export function eyeOpen(t: number | undefined, stayed: boolean, reducedMotion: boolean): number {
  if (t === undefined) {
    return stayed ? 1 : 0;
  }
  if (reducedMotion) {
    return 1;
  }
  return stayed ? easeOut(clamp01(t * 2)) : Math.sin(Math.PI * clamp01(t));
}

/** The eye (#5412): a deep socket on the skull and a pale violet bead in it, `open` 0..1. */
export function paintEye(painter: SignaturePainter, skull: Point, open: number): void {
  if (open <= 0) {
    return;
  }
  painter.fillStyle(DARK_DEEP, 0.9 * open);
  painter.fillPoints(ellipse(skull, SOCKET, 0.45 + 0.4 * open), true);
  painter.fillStyle(DARK_PULSE, 0.95);
  painter.fillPoints(ellipse(skull, EYE_BEAD, Math.max(0.15, open)), true);
}

/**
 * The gaze (#5412): Blood's beam from the owner's `eyes` to the `skull`,
 * reaching in the beat's first third and gone by its end; whole for the
 * beat under reduced motion.
 */
export function paintGaze(
  painter: SignaturePainter,
  eyes: Point,
  skull: Point,
  t: number,
  reducedMotion: boolean,
): void {
  const reach = reducedMotion ? 1 : clamp01(t / GAZE_REACH);
  const alpha = reducedMotion ? 1 : 1 - clamp01((t - 0.6) / 0.4);
  gazeBeam(painter, eyes, between(eyes, skull, reach), GAZE_WIDTH, alpha, true);
}

/** What the eye paints round the skull. */
export function eyeBounds(skull: Point): Box {
  return {
    left: skull.x - EYE_REACH,
    top: skull.y - EYE_REACH,
    right: skull.x + EYE_REACH,
    bottom: skull.y + EYE_REACH,
  };
}

/** What the gaze paints, from the owner's eyes to the skull. */
export function gazeBounds(eyes: Point, skull: Point): Box {
  return {
    left: Math.min(eyes.x, skull.x) - EYE_REACH,
    top: Math.min(eyes.y, skull.y) - EYE_REACH,
    right: Math.max(eyes.x, skull.x) + EYE_REACH,
    bottom: Math.max(eyes.y, skull.y) + EYE_REACH,
  };
}

// --- Verata's Gaze --------------------------------------------------------------------------

/** The Dark cast, with the eyes darkening over the hand as it grows. */
const GAZE_CAST: CastArt = {
  paintGround(painter, frame) {
    DARK_CAST.paintGround(painter, frame);
  },
  paintAir(painter, frame) {
    DARK_CAST.paintAir(painter, frame);
    if (frame.beat.phase !== "casting") {
      return;
    }
    const grow = frame.reducedMotion ? 1 : frame.beat.progress;
    const eyes = eyesOf(frame.hand);
    painter.fillStyle(DARK_DEEP, 0.75 * grow);
    painter.fillCircle(eyes.x, eyes.y, SOCKET + grow);
    painter.fillStyle(DARK_PULSE, 0.9 * grow);
    painter.fillCircle(eyes.x, eyes.y, 0.8 + 0.6 * grow);
  },
};

/**
 * Verata's Gaze (#5412): the Dark cast at the eyes and the hand. The take is
 * the turn, drawn by the scene; the heal on a taken stray is the
 * renderer's float.
 */
export const VERATAS_GAZE: SkillSignature = { cast: GAZE_CAST };

// --- Verata's Aura: the beads ---------------------------------------------------------------

/** The most beads drawn on the ring, however many minions are bound. */
export const MOST_BEADS = 3;
/** How fast the beads ride round the ring, rad/s, and their size, px. */
const BEAD_TURN = TURN / 8;
const BEAD = 1.4;
/** How far the beads fall as they go to smoke, px. */
const BEAD_FALL = 4;

/** How many beads ride the ring for `bound` minions. */
export function beadsOf(bound: number): number {
  return Math.min(Math.max(0, bound), MOST_BEADS);
}

/** Where each bead rides the brass ring this frame: moving round it, still under reduced motion. */
function beadPlaces(frame: OnBodyFrame): Point[] {
  const count = beadsOf(frame.bound);
  const ring = frame.radius + ENCHANT_RING_OFFSET;
  const phase = (frame.reducedMotion ? 0 : frame.clock * BEAD_TURN) + (frame.seed % 1) * TURN;
  return Array.from({ length: count }, (_, index) => {
    const angle = phase + (TURN * index) / count;
    return { x: frame.at.x + Math.cos(angle) * ring, y: frame.at.y + Math.sin(angle) * ring };
  });
}

/** One bead: its deep edge, its pale violet, a lit point. */
function paintBead(painter: SignaturePainter, at: Point, alpha: number): void {
  painter.fillStyle(DARK_DEEP, 0.85 * alpha);
  painter.fillCircle(at.x, at.y, BEAD * 1.3);
  painter.fillStyle(DARK_PULSE, 0.95 * alpha);
  painter.fillCircle(at.x, at.y, BEAD);
  painter.fillStyle(DARK_RIM, 0.9 * alpha);
  painter.fillCircle(at.x - BEAD * 0.35, at.y - BEAD * 0.35, BEAD * 0.35);
}

/** The beads (#5412): one per minion bound, up to three, riding the brass ring round. */
function paintBeads(painter: SignaturePainter, frame: OnBodyFrame): void {
  if (!holds(frame)) {
    return;
  }
  const formed = formedOf(frame);
  for (const at of beadPlaces(frame)) {
    paintBead(painter, at, formed);
  }
}

/**
 * Verata's Aura (#5412): the big price falling the whole cast; the take is
 * one turn per minion, each with its own gaze. Worn, the beads; at its end
 * they fall off the ring as smoke, and the minions' eyes close on their turn
 * to masterless.
 */
export const VERATAS_AURA: SkillSignature = {
  cast: priced(4, DARK_CAST),
  onBody: {
    paintUnder: paintBeads,
    paintOver: none,
    bounds: bodyBounds(1, 6),
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        const fell = frame.reducedMotion ? 0.5 : easeOut(t);
        for (const at of beadPlaces(frame)) {
          const y = at.y + BEAD_FALL * fell;
          const r = BEAD * (1 + 0.5 * fell);
          painter.fillStyle(DARK_SMOKE, 0.85 * (1 - t));
          painter.fillCircle(at.x, y, r);
          painter.fillStyle(DARK_RIM, 0.4 * (1 - t));
          painter.fillCircle(at.x - r * 0.35, y - r * 0.35, r * 0.35);
        }
      },
    },
    wantsBound: true,
  },
};

// --- The bursts round a bearer -----------------------------------------------------------------

/** How flat a burst lies on the ground: the corpse burst's. */
const BURST_FLAT = 0.42;

/**
 * How far a burst round its bearer has run out over `seconds`, 0..1: held at
 * its half ring under reduced motion; `undefined` once it has run, and on the
 * cast that put the mark on, which is no burst.
 */
function burstOut(frame: ImpactFrame, seconds: number): number | undefined {
  if (frame.hits.some((hit) => hit.marked)) {
    return undefined;
  }
  if (frame.reducedMotion) {
    return 0.5;
  }
  return frame.age >= seconds ? undefined : easeOut(clamp01(frame.age / seconds));
}

/** How much of a burst is left over `seconds`: whole for its first half, then gone; whole under reduced motion. */
function burstLeft(frame: ImpactFrame, seconds: number): number {
  return frame.reducedMotion ? 1 : 1 - clamp01((frame.age / seconds - 0.5) * 2);
}

/** The thin lit violet edge along a ring's upper arc, so it reads on a dark floor (#5289). */
function litArc(
  painter: SignaturePainter,
  at: Point,
  out: number,
  deep: number,
  alpha: number,
): void {
  painter.lineStyle(LIT, DARK_RIM, 0.7 * alpha);
  painter.strokePoints(
    arc({ x: at.x, y: at.y - 1 }, out, deep, Math.PI * 1.1, Math.PI * 1.9),
    false,
  );
}

// --- Death Nova: the charge and the nova -----------------------------------------------------

/** Poison's green: the nova's motes and the charge, the one green worn mark on a Dark body. */
const POISON = colourOf("poison");
/** How long the nova runs out, s; its motes. */
const NOVA_SECONDS = 0.4;
const NOVA_MOTES = 8;
/** The charge's size, px, how long one slow pulse takes, s, and where it sits, share of the height. */
const CHARGE = 2.6;
const CHARGE_PULSE = 1.6;
const RIBS_AT = 0.5;
/** On a standing player, under the chest, below where Order of Undeath's band crosses it. */
const UNDER_CHEST_AT = 0.29;

/** Where the charge sits: at a minion's ribs, or under a standing player's chest, told by how tall it stands. */
export function chargeOf(frame: OnBodyFrame): Point {
  const figure = frame.tall >= STACK_HEIGHT * frame.radius * 0.9;
  return upBody(frame, figure ? UNDER_CHEST_AT : RIBS_AT);
}

/** The charge (#5412): a deep-rimmed Poison-green swelling, pulsing slowly; standing still under reduced motion. */
function paintCharge(painter: SignaturePainter, frame: OnBodyFrame): void {
  if (!holds(frame)) {
    return;
  }
  const size = CHARGE * formedOf(frame);
  const beat = frame.reducedMotion
    ? 0.5
    : 0.5 + 0.5 * Math.sin((frame.clock * TURN) / CHARGE_PULSE);
  const at = chargeOf(frame);
  painter.fillStyle(DARK_DEEP, 0.85);
  painter.fillCircle(at.x, at.y, size * 1.3);
  painter.fillStyle(POISON, 0.9);
  painter.fillCircle(at.x, at.y, size * (0.85 + 0.15 * beat));
  painter.fillStyle(DARK_GREEN, 0.3 + 0.5 * beat);
  painter.fillCircle(at.x - size * 0.3, at.y - size * 0.3, size * 0.4);
}

/**
 * Death Nova (#5412): the long Dark cast; worn, the charge. On the bearer's
 * death a green-tinged smoke ring runs out to its radius with Poison motes
 * on it, 400 ms, and the clot on each foe it Poisoned.
 */
export const DEATH_NOVA: SkillSignature = capped({
  cast: DARK_CAST,
  impact: {
    life: () => NOVA_SECONDS,
    paintGround(painter, frame) {
      const k = burstOut(frame, NOVA_SECONDS);
      if (k === undefined) {
        return;
      }
      const alpha = burstLeft(frame, NOVA_SECONDS);
      const out = frame.radius * k;
      const ring = ellipse(frame.at, out, BURST_FLAT);
      painter.lineStyle(4, DARK_DEEP, 0.5 * alpha);
      painter.strokePoints(ring, true);
      painter.lineStyle(2.4, DARK_SMOKE, 0.85 * alpha);
      painter.strokePoints(ring, true);
      painter.lineStyle(1, POISON, 0.45 * alpha);
      painter.strokePoints(ring, true);
      litArc(painter, frame.at, out, BURST_FLAT, alpha);
      for (let mote = 0; mote < NOVA_MOTES; mote += 1) {
        const angle = (TURN * (mote + 0.5)) / NOVA_MOTES;
        const x = frame.at.x + Math.cos(angle) * out;
        const y = frame.at.y + Math.sin(angle) * out * BURST_FLAT;
        painter.fillStyle(DARK_DEEP, 0.6 * alpha);
        painter.fillCircle(x + 0.4, y + 0.5, 1.2);
        painter.fillStyle(POISON, 0.95 * alpha);
        painter.fillCircle(x, y, 1.1);
      }
    },
    paintAir(painter, frame) {
      if (!frame.hits.some((hit) => hit.marked)) {
        paintClots(painter, frame, "poison", flankOf);
      }
    },
    bounds: boundsAround,
  },
  onBody: {
    paintUnder: none,
    paintOver: paintCharge,
    bounds: bodyBounds(1, 6),
  },
});

// --- Putrid Bile: the bile and its burst ---------------------------------------------------

/** How far above the throat the mouth is, px (the gag's), and its corners out, radii. */
const MOUTH_UP = 1.2;
const CORNERS = 0.5;
/** How long the bile burst runs out, s, and its smoke puffs. */
const BILE_SECONDS = 0.4;
const BILE_PUFFS = 8;

/**
 * The bile (#5412): two olive drips down from the mouth's corners, a deep
 * green shadow under each, swelling over the hex's life; standing whole
 * under reduced motion. Told from the gag by down against across.
 */
function paintBile(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  if (formed <= 0) {
    return;
  }
  const swell = (frame.reducedMotion ? 1 : 0.35 + 0.65 * spent(frame)) * formed;
  const mouth = throatOf(frame);
  const y = mouth.y - MOUTH_UP;
  const length = 1.5 + 2 * swell;
  const drop = 0.8 + 0.5 * swell;
  for (const side of [-1, 1]) {
    const x = mouth.x + side * frame.radius * CORNERS;
    painter.lineStyle(1.4, DARK_GREEN_DEEP, 0.85 * alpha);
    painter.lineBetween(x + 0.5, y + 0.5, x + 0.5, y + length + 0.5);
    painter.fillStyle(DARK_GREEN_DEEP, 0.85 * alpha);
    painter.fillCircle(x + 0.5, y + length + 0.5, drop);
    painter.lineStyle(1, DARK_GREEN, alpha);
    painter.lineBetween(x, y, x, y + length);
    painter.fillStyle(DARK_GREEN, alpha);
    painter.fillCircle(x, y + length, drop * 0.85);
  }
}

/**
 * Putrid Bile (#5412): the Dark cast; worn, the hex look and the bile. On
 * the bearer's death the bile bursts out of the fallen body: a deep green
 * ring and smoke running out to its radius, no splinters.
 */
export const PUTRID_BILE: SkillSignature = capped({
  cast: DARK_CAST,
  impact: {
    life: () => BILE_SECONDS,
    paintGround(painter, frame) {
      const k = burstOut(frame, BILE_SECONDS);
      if (k === undefined) {
        return;
      }
      const alpha = burstLeft(frame, BILE_SECONDS);
      const out = frame.radius * k;
      const ring = ellipse(frame.at, out, BURST_FLAT);
      painter.lineStyle(4, DARK_DEEP, 0.45 * alpha);
      painter.strokePoints(ring, true);
      painter.lineStyle(2.6, DARK_GREEN_DEEP, 0.9 * alpha);
      painter.strokePoints(ring, true);
      litArc(painter, frame.at, out, BURST_FLAT, alpha);
      const rnd = seeded(frame.seed * 19 + 7);
      for (let puff = 0; puff < BILE_PUFFS; puff += 1) {
        const angle = (TURN * (puff + rnd() * 0.5)) / BILE_PUFFS;
        const reach = out * (0.8 + 0.2 * rnd());
        const x = frame.at.x + Math.cos(angle) * reach;
        const y = frame.at.y + Math.sin(angle) * reach * BURST_FLAT;
        const r = 2.4 * (1 - 0.3 * k);
        painter.fillStyle(DARK_SMOKE, 0.8 * alpha);
        painter.fillCircle(x, y, r);
        painter.fillStyle(DARK_RIM, 0.35 * alpha);
        painter.fillCircle(x - r * 0.35, y - r * 0.35, r * 0.35);
      }
    },
    paintAir: none,
    bounds: boundsAround,
  },
  onBody: hex(paintBile),
});

// --- Malign Intervention: the knuckle ---------------------------------------------------------

/** The knee, share of the height: the knuckle never clears it. */
const KNEE = 0.25;
/** The knuckle's points: how far out from the heels, radii; each one's base, px; their heights' shares. */
const KNUCKLE_OUT = 0.45;
const KNUCKLE_BASE = 1.4;
const KNUCKLE_TALL = [0.8, 1] as const;

/**
 * The knuckle (#5412): two bone points pushing up out of the hex pool
 * behind the heels, growing over the hex's life and never clearing the
 * knee; standing half grown under reduced motion. The only bone on a hexed
 * body, the horror waiting under it.
 */
function paintKnuckle(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  const grown = (frame.reducedMotion ? 0.5 : 0.2 + 0.8 * spent(frame)) * formed;
  if (grown <= 0) {
    return;
  }
  // Behind the heels: a touch up the screen from the feet, into the pool's back.
  const heels = frame.at.y - 1;
  const knee = frame.tall * KNEE;
  for (const [index, side] of ([-1, 1] as const).entries()) {
    const x = frame.at.x + side * frame.radius * KNUCKLE_OUT;
    const high = (knee - 1) * grown * (KNUCKLE_TALL[index] ?? 1);
    const tip = { x: x + side * 0.8 * grown, y: heels - high };
    painter.fillStyle(DARK_DEEP, 0.7 * alpha);
    painter.fillPoints(ellipse({ x, y: heels }, KNUCKLE_BASE * 1.3, 0.45), true);
    painter.fillStyle(BONE, 0.95 * alpha);
    painter.fillTriangle(x - KNUCKLE_BASE, heels, x + KNUCKLE_BASE, heels, tip.x, tip.y);
    // A deep edge on its shaded side, so the bone holds on pale marble.
    painter.lineStyle(0.6, DARK_DEEP, 0.7 * alpha);
    painter.lineBetween(x - side * KNUCKLE_BASE, heels, tip.x, tip.y);
  }
}

/**
 * Malign Intervention (#5412): the Dark cast; worn, the renderer's hex look
 * and the knuckle out of its pool. The masterless horror on death is the
 * rise (#5407).
 */
export const MALIGN_INTERVENTION: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(none, { under: paintKnuckle }),
};

// --- Dark Aura: the sheath and its flare ------------------------------------------------------

/** The sheath's place between the rim and the brass ring, px past the radius, and its width. */
const SHEATH_OUT = ENCHANT_RING_OFFSET / 2;
const SHEATH_WIDTH = 1.6;
/** How long the flare leaps out, s, and its droplets. */
const FLARE_SECONDS = 0.3;
const FLARE_DROPS = 6;

/** The sheath's three maroon flecks, round from the right. */
const FLECKS = [0.15, 0.48, 0.8] as const;

/**
 * The sheath (#5412): a smoke band hugging the body between the rim and the
 * brass ring, lit along its upper arc, three maroon flecks in it. The one
 * Dark worn mark that is a ring.
 */
function paintSheath(painter: SignaturePainter, frame: OnBodyFrame): void {
  if (!holds(frame)) {
    return;
  }
  const formed = formedOf(frame);
  const ring = frame.radius + SHEATH_OUT;
  const round = arc(frame.at, ring, 1, 0, TURN, 25);
  painter.lineStyle(SHEATH_WIDTH + 0.6, DARK_DEEP, 0.5 * formed);
  painter.strokePoints(round, true);
  painter.lineStyle(SHEATH_WIDTH, DARK_SMOKE, 0.8 * formed);
  painter.strokePoints(round, true);
  painter.lineStyle(LIT, DARK_RIM, 0.75 * formed);
  painter.strokePoints(arc(frame.at, ring, 1, Math.PI * 1.1, Math.PI * 1.9), false);
  for (const share of FLECKS) {
    const angle = TURN * share;
    painter.fillStyle(MAROON, 0.95 * formed);
    painter.fillCircle(
      frame.at.x + Math.cos(angle) * ring,
      frame.at.y + Math.sin(angle) * ring,
      0.7,
    );
  }
}

/**
 * Dark Aura (#5412): the Dark cast; worn, the sheath. As the bearer
 * sacrifices, the sheath leaps out to the flare's radius as a dark ring with
 * maroon droplets flung along it, 300 ms, flattening onto the ground as it
 * goes. The caster's own loss is not this.
 */
export const DARK_AURA: SkillSignature = capped({
  cast: DARK_CAST,
  impact: {
    life: () => FLARE_SECONDS,
    paintGround(painter, frame) {
      const k = burstOut(frame, FLARE_SECONDS);
      if (k === undefined) {
        return;
      }
      const alpha = burstLeft(frame, FLARE_SECONDS);
      const out = sheathTo(frame, k);
      const deep = 1 - (1 - BURST_FLAT) * k;
      const ring = ellipse(frame.at, out, deep);
      painter.lineStyle(3, DARK_DEEP, 0.65 * alpha);
      painter.strokePoints(ring, true);
      painter.lineStyle(1.8, DARK_SMOKE, 0.9 * alpha);
      painter.strokePoints(ring, true);
      litArc(painter, frame.at, out, deep, alpha);
    },
    paintAir(painter, frame) {
      const k = burstOut(frame, FLARE_SECONDS);
      if (k === undefined) {
        return;
      }
      const alpha = burstLeft(frame, FLARE_SECONDS);
      const out = sheathTo(frame, k);
      const deep = 1 - (1 - BURST_FLAT) * k;
      for (let drop = 0; drop < FLARE_DROPS; drop += 1) {
        const angle = (TURN * (drop + 0.25)) / FLARE_DROPS;
        const d = { x: Math.cos(angle), y: Math.sin(angle) * deep };
        const at = { x: frame.at.x + d.x * out, y: frame.at.y + d.y * out };
        droplet(painter, at, 1.2, d, frame.reducedMotion ? 0 : 1 - k, alpha);
      }
    },
    bounds: boundsAround,
  },
  onBody: {
    paintUnder: paintSheath,
    paintOver: none,
    bounds: bodyBounds(1, 6),
  },
});

/** How far out the flare's ring is, `k` of the way from the sheath to the radius. */
function sheathTo(frame: ImpactFrame, k: number): number {
  const from = Math.min(frame.radius, ACTOR_RADIUS + SHEATH_OUT);
  return from + (frame.radius - from) * k;
}

export const DARK_VERATA_SIGNATURES: SignatureTable = {
  // Death Magic: Verata and the death marks (#5412).
  "necromancer.veratas-gaze": VERATAS_GAZE,
  "necromancer.veratas-aura": VERATAS_AURA,
  "necromancer.malign-intervention": MALIGN_INTERVENTION,
  "necromancer.death-nova": DEATH_NOVA,
  "necromancer.putrid-bile": PUTRID_BILE,
  "necromancer.dark-aura": DARK_AURA,
};
