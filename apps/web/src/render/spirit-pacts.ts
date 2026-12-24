import { type Rnd, seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { CASTER_HAND, clamp01, TURN } from "./signature-kit.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { weaponHandOf } from "./spirit-ash-vocab.js";
import { HEADROOM, mend, mendThread, threadClimb, underBar } from "./spirit-mend-vocab.js";
import { pulseBounds, pulseCasterBounds, TALLEST_BODY } from "./spirit-menders.js";
import {
  along,
  ASH,
  ASH_DARK,
  ashDrift,
  ashGather,
  chain,
  dir,
  flake,
  GATHER_HEIGHT,
  IRON,
  IRON_LIT,
  SPIRIT_CORE,
  SPIRIT_GREEN,
  step,
  unitRing,
} from "./spirit-vocab.js";
import { hemOf } from "./spirit-weapon-vocab.js";
import { SHED_SECONDS } from "./spirit-weapons.js";
import { CASTER_TALL, chestAt, FLAT } from "./steel-vocab.js";

/**
 * Restoration, the pact and the leech (#5604, ADR-0070), Ritualist slice
 * 7D2 of #5273 (docs/art/5273-spirit-ashes-study.md, rows 11 and 12), on
 * board D's iron: the link and the hook.
 *
 * - **Death Pact Signet** (`DEATH_PACT`): the cast gathers ash in at the
 *   Ritualist's hands, nothing at the corpse. The raise (the cast
 *   message's impact at the `raised` ally) runs a chain taut out of the
 *   ground beside the ally on the caster's side up to its chest. The lock
 *   and the mark are the ally's `onBody`: the link closes at the chest,
 *   lit for its last beat, then worn, a closed iron ring with two links to
 *   the belt. Its end parts the link and drops the links.
 * - **Spiritleech Aura** (`SPIRITLEECH`): a short gather at the caster's
 *   hands. Each own spirit that got it wears a 3 u iron hook at its shot
 *   hand, landing lit; each steal (the rider message, the spirit its
 *   source) runs board C's thread from the foe to the spirit, the hook lit
 *   at the spirit's end, and the mend climbs the spirit when it healed.
 *
 * The Ritualist wears nothing for either. Only the leech's steal draws at
 * the frame's caster (`casterBounds`, #5403): the spirit. Nothing reads an
 * amount, nothing reaches a body's line.
 */

/** How long the pact's raise plays at the ally, s. */
export const RAISE_SECONDS = 0.6;
/** How long the link takes to close at the chest from the status's start, s. */
export const LOCK_SECONDS = 0.4;
/** How long before it is shut the link is lit in core, s. */
export const LOCK_LIT_SECONDS = 0.15;
/** How long the link takes to part on a run-out, s. */
export const PACT_END_SECONDS = 0.5;
/** How long the hook lands lit on a spirit, s. */
export const HOOK_LIT_SECONDS = 0.3;
/** How long the hook takes to fade on a run-out, s. */
export const HOOK_END_SECONDS = 0.4;
/** How long the leech's steal plays, s. */
export const STEAL_SECONDS = 0.6;
/** How far beside the ally the pact's peg goes into the ground, px. */
export const PEG_OUT = 14;
/** The share of a look at its end over which it fades. */
const FADE = 0.15;
/** The link's ring, px: the tag's ash disc round it. */
const LINK_RX = 2.4;
const LINK_RY = 1.6;
const LINK_DISC = 3.8;
/** How far the link's hanging links reach under the chest, px, and how far they fall on the end. */
const HANG = 8;
/** The hook's ash disc, px. */
const HOOK_DISC = 2.6;
/** The board's straight-up lift, for flakes drifting off a hand. */
const UP: Point = { x: 0, y: -1 };

function ellipse(c: Point, rx: number, ry: number, count = 16): Point[] {
  const ring = unitRing(count);
  const points: Point[] = new Array<Point>(count);
  for (let index = 0; index < count; index += 1) {
    points[index] = { x: c.x + (ring.cos[index] ?? 0) * rx, y: c.y + (ring.sin[index] ?? 0) * ry };
  }
  return points;
}

function disc(painter: SignaturePainter, p: Point, r: number, colour: number, alpha: number): void {
  painter.fillStyle(colour, alpha);
  painter.fillCircle(p.x, p.y, r);
}

function fadeOf(t: number, reducedMotion: boolean): number {
  return reducedMotion ? 1 : 1 - clamp01((t - (1 - FADE)) / FADE);
}

// --- The pact --------------------------------------------------------------------------

export interface PactLook {
  /** How far the link's two halves stand apart, 0 shut, 1 parted. */
  readonly open?: number;
  /** How far the hanging links have fallen away, 0 hung, 1 gone. */
  readonly drop?: number;
  /** How much of the hanging links shows, 0..1: they come in as the link closes. */
  readonly hang?: number;
  /** The link in core: the lock's last beat. */
  readonly lit?: boolean;
  readonly alpha?: number;
}

/**
 * The pact's mark at the chest of a body at `at`, `tall` high (the study's
 * `pactMark`): a closed iron link on the tag's ash disc, two links hanging
 * to the belt, the one Spirit mark with iron on a player. `open` parts the
 * link in two halves; `drop` lets the hanging links fall away.
 */
export function pactMark(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  look: PactLook = {},
): void {
  const open = look.open ?? 0;
  const drop = look.drop ?? 0;
  const hang = look.hang ?? 1;
  const a = look.alpha ?? 1;
  const c = chestAt(at, tall);
  const ink = look.lit === true ? SPIRIT_CORE : IRON;
  disc(painter, c, LINK_DISC, ASH, 0.9 * a);
  disc(painter, { x: c.x + 0.5, y: c.y + 0.5 }, 3.4, ASH_DARK, 0.5 * a);
  if (open < 0.05) {
    painter.lineStyle(1.1, ink, a);
    painter.strokePoints(ellipse(c, LINK_RX, LINK_RY), true);
    painter.lineStyle(0.35, IRON_LIT, 0.8 * a);
    painter.strokePoints(ellipse({ x: c.x - 0.2, y: c.y - 0.3 }, 1.9, 1.1), true);
  } else {
    const dx = 3 * open;
    for (const sgn of [1, -1]) {
      const half = Array.from({ length: 7 }, (_, index) => {
        const angle = -Math.PI / 2 + sgn * (index / 6) * Math.PI;
        return {
          x: c.x + sgn * dx + Math.cos(angle) * LINK_RX,
          y: c.y + Math.sin(angle) * LINK_RY,
        };
      });
      painter.lineStyle(1.1, ink, a * (1 - open * 0.6));
      painter.strokePoints(half, false);
    }
  }
  const hung = a * hang * (1 - drop);
  if (hung > 0.001) {
    chain(
      painter,
      { x: c.x, y: c.y + LINK_RY + HANG * drop },
      { x: c.x + 2 * drop, y: c.y + HANG + HANG * drop },
      2,
      0.5 + drop,
      hung,
    );
  }
}

/** Which way the pact's peg lies from a raised body at `at`: toward the caster's feet, or along its facing. */
export function pegSide(at: Point, facing: Point, casterFeet: Point | undefined): Point {
  if (casterFeet === undefined || Math.hypot(casterFeet.x - at.x, casterFeet.y - at.y) < 1) {
    return facing;
  }
  return dir(at, casterFeet);
}

/** Where the pact's peg goes into the ground beside a raised body at `at`, on side `d`. */
export function pegAt(at: Point, d: Point): Point {
  return step(hemOf(at), d, PEG_OUT);
}

/** The pact's peg in the ground (the raise's ground): iron, its lit top. */
export function pactPeg(painter: SignaturePainter, peg: Point, alpha = 1): void {
  disc(painter, peg, 1.8, IRON, 0.9 * alpha);
  disc(painter, { x: peg.x, y: peg.y - 0.6 }, 0.8, IRON_LIT, 0.9 * alpha);
}

/**
 * The pact's raise at a body at `at`, `tall` high (the study's
 * `pactRaise`, the mark left to the `onBody` art): the chain run taut out
 * of the ground at `peg` up to the chest, iron first, five flakes at the
 * hem. `t` 0 the message, 1 standing; the body fading in is the renderer's.
 */
export function pactRaise(
  painter: SignaturePainter,
  at: Point,
  tall: number,
  peg: Point,
  t: number,
  rnd: Rnd,
  alpha = 1,
): void {
  const reach = clamp01(t * 1.4);
  if (reach > 0) {
    chain(painter, peg, along(peg, chestAt(at, tall), reach), 3, (1 - t) * 3, alpha);
  }
  const hem = hemOf(at);
  for (let index = 0; index < 5; index += 1) {
    const a = rnd() * TURN;
    const p = step(hem, { x: Math.cos(a), y: Math.sin(a) * 0.4 }, 3 + rnd() * 6);
    flake(painter, p, 1.3, rnd, (0.5 + 0.4 * t) * alpha);
  }
}

// --- The leech -------------------------------------------------------------------------

/** A spirit's shot hand on its body frame: at chest height, out the front along its facing. */
export function shotHandOf(at: Point, tall: number, radius: number, facing: Point): Point {
  const c = chestAt(at, tall);
  return { x: c.x + facing.x * radius, y: c.y + facing.y * radius * FLAT };
}

/**
 * The hook at the spirit's hand end of a steal, on the side toward the foe
 * at `foe`: the worn hook's own seat, so the lit hook lands on it. The
 * frame's caster hand gives the spirit's height; a binding spirit stands a
 * flat body, its height its radius.
 */
export function stealHookAt(caster: Point, casterFeet: Point, foe: Point): Point {
  const tall = spiritTall(caster, casterFeet);
  return shotHandOf(casterFeet, tall, tall, dir(casterFeet, foe));
}

/**
 * The leech's hook at `hand` (the study's `leechHook`): a 3 u iron barb on
 * its ash disc, its tip lit iron; `lit` spends the green on the barb and
 * the core on its tip, the shot it stole.
 */
export function leechHook(painter: SignaturePainter, hand: Point, lit = false, alpha = 1): void {
  const at = (dx: number, dy: number): Point => ({ x: hand.x + dx, y: hand.y + dy });
  disc(painter, hand, HOOK_DISC, ASH, 0.85 * alpha);
  painter.lineStyle(0.9, lit ? SPIRIT_GREEN : IRON, alpha);
  painter.strokePoints(
    [at(-0.8, 1.6), at(-0.8, -0.8), at(0.3, -1.7), at(1.4, -0.8), at(1, 0.1)],
    false,
  );
  disc(painter, at(1, 0.1), 0.5, lit ? SPIRIT_CORE : IRON_LIT, 0.95 * alpha);
}

// --- The casts -------------------------------------------------------------------------

/**
 * A gather at the caster's hands over the cast's beat (board A's
 * `ashGather`, the bind's opening beat, no chain laid), nothing at the
 * target; stopped short, the flakes drift off.
 */
const HANDS_GATHER: CastArt = {
  paintGround() {
    // The ash gathers in the air at the hands.
  },
  paintAir(painter, frame) {
    const { beat } = frame;
    if (beat.phase === "released") {
      return;
    }
    const held = underBar(painter, frame.feet, CASTER_TALL);
    const hands = weaponHandOf(frame.feet, CASTER_TALL, frame.facing);
    const rnd = seeded(frame.seed + 5);
    if (beat.phase === "stopped") {
      if (!frame.reducedMotion) {
        const k = clamp01(beat.since / SHED_SECONDS);
        ashDrift(held, hands, 4, UP, k, rnd, 0.7 * (1 - k));
      }
      return;
    }
    ashGather(held, { x: hands.x, y: hands.y + GATHER_HEIGHT }, 8, clamp01(beat.progress), rnd);
  },
};

// --- Death Pact Signet -----------------------------------------------------------------

/** How far the raise reaches round the raised body's feet, px: the peg out, a link, the flakes. */
const RAISE_REACH = PEG_OUT + 2.6 + 1.7 + 2;

/** Everything the raise paints round a raised body's feet at `x`, `y`, under the tallest body's line. */
export function raiseBounds(x: number, y: number): Box {
  return {
    left: x - RAISE_REACH,
    top: y - TALLEST_BODY - HEADROOM,
    right: x + RAISE_REACH,
    bottom: y + RAISE_REACH,
  };
}

function raisedOf(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.raised);
}

/** Where the raise is, 0..1; a reduced-motion still stands whole, the chain not running. */
function raiseAt(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : clamp01(frame.age / RAISE_SECONDS);
}

/**
 * The pact's raise (the cast message's impact): at each `raised` hit (also
 * the pact's mark, the raise draws regardless) the peg in the ground on the
 * caster's side and the chain run taut to the chest. Drawn at the ally
 * only: the caster's feet give a direction, nothing is painted there.
 */
const PACT_RAISE: ImpactArt = {
  life: (frame) => (raisedOf(frame).length > 0 ? RAISE_SECONDS : 0),
  paintGround(painter, frame) {
    if (frame.age >= RAISE_SECONDS) {
      return;
    }
    const fade = fadeOf(raiseAt(frame), frame.reducedMotion);
    for (const hit of raisedOf(frame)) {
      pactPeg(painter, pegAt(hit.at, pegSide(hit.at, hit.facing, frame.casterFeet)), fade);
    }
  },
  paintAir(painter, frame) {
    if (frame.age >= RAISE_SECONDS) {
      return;
    }
    const t = raiseAt(frame);
    const fade = fadeOf(t, frame.reducedMotion);
    raisedOf(frame).forEach((hit, index) => {
      const peg = pegAt(hit.at, pegSide(hit.at, hit.facing, frame.casterFeet));
      pactRaise(
        underBar(painter, hit.at, hit.tall),
        hit.at,
        hit.tall,
        peg,
        t,
        seeded(frame.seed + 41 + index),
        fade,
      );
    });
  },
  bounds: (x, y) => raiseBounds(x, y),
  hitBounds: (at) => raiseBounds(at.x, at.y),
};

/** How far the link is into its lock, 0..1; `undefined` past it, with no start, or under reduced motion. */
export function lockOf(frame: OnBodyFrame): number | undefined {
  if (frame.startedAt === null || frame.reducedMotion) {
    return undefined;
  }
  const age = frame.clock - frame.startedAt;
  return age >= 0 && age < LOCK_SECONDS ? age / LOCK_SECONDS : undefined;
}

/** Everything the pact's mark paints round a body at `x`, `y`: the disc, the parting halves, the falling links. */
export function pactBounds(x: number, y: number, tall: number): Box {
  const chest = chestAt({ x, y }, tall);
  const reach = LINK_DISC + 3 + LINK_RX;
  return {
    left: x - reach,
    top: y - tall - HEADROOM,
    right: x + reach,
    bottom: Math.max(y, chest.y + 2 * HANG + LINK_RY + 3),
  };
}

/** The link parting on a run-out: the halves apart, the hanging links dropping, unlit. */
const PACT_END: OnBodyEnd = {
  seconds: PACT_END_SECONDS,
  paint(painter, frame, t) {
    const held = underBar(painter, frame.at, frame.tall);
    const k = frame.reducedMotion ? 1 : clamp01(t);
    pactMark(held, frame.at, frame.tall, { open: k, drop: k });
  },
};

/** The pact worn on the ally: the lock from its start, then the mark; the Ritualist wears nothing. */
const PACT_WORN: OnBodyArt = {
  paintUnder() {
    // The mark is at the chest.
  },
  paintOver(painter, frame) {
    const held = underBar(painter, frame.at, frame.tall);
    const k = lockOf(frame);
    if (k === undefined) {
      pactMark(held, frame.at, frame.tall);
      return;
    }
    const lit = frame.clock - (frame.startedAt ?? 0) >= LOCK_SECONDS - LOCK_LIT_SECONDS;
    pactMark(held, frame.at, frame.tall, { open: 1 - k, hang: k, lit });
  },
  bounds: (x, y, tall) => pactBounds(x, y, tall),
  end: PACT_END,
};

/** Death Pact Signet (#5604): the gather at the hands, the raise at the ally, the link worn at its chest. */
export const DEATH_PACT: SkillSignature = {
  cast: HANDS_GATHER,
  impact: PACT_RAISE,
  onBody: PACT_WORN,
};

// --- Spiritleech Aura ------------------------------------------------------------------

/** Whether `hit` is a foe the leech stole from: damage that is not the cast's mark. */
export function stolenFrom(hit: ImpactHit): boolean {
  return !hit.marked && hit.damage >= 1;
}

/** The leech's two ends in `frame`: the foes it stole from and the spirit hit it healed, if any. */
function stealsOf(frame: ImpactFrame): {
  readonly foes: ImpactHit[];
  readonly spirit: ImpactHit | undefined;
} {
  return {
    foes: frame.hits.filter(stolenFrom),
    spirit: frame.hits.find((hit) => !hit.marked && hit.healed >= 1),
  };
}

/** Where the steal is, 0..1; a reduced-motion still lies whole, the run its settled trail. */
function stealAt(frame: ImpactFrame): number {
  return frame.reducedMotion ? 1 : clamp01(frame.age / STEAL_SECONDS);
}

/** How tall the spirit stands, from its hand and feet: the scene puts its hand at `CASTER_HAND` of it. */
function spiritTall(caster: Point, casterFeet: Point): number {
  return Math.max(0, casterFeet.y - caster.y) / CASTER_HAND;
}

/**
 * The leech's steal (each rider message, the spirit its source): board C's
 * thread on the ground from each foe it stole from to the spirit's feet,
 * the hook lit at the spirit's hand on the side toward the foe, and the
 * mend climbing the spirit when it healed. The spirit gone or off view:
 * nothing; the shot itself is board A's shard, the renderer's.
 */
const LEECH_STEAL: ImpactArt = {
  life(frame) {
    const drawn = frame.caster !== undefined && frame.casterFeet !== undefined;
    return drawn && frame.hits.some(stolenFrom) ? STEAL_SECONDS : 0;
  },
  paintGround(painter, frame) {
    const { caster, casterFeet } = frame;
    if (caster === undefined || casterFeet === undefined || frame.age >= STEAL_SECONDS) {
      return;
    }
    const t = stealAt(frame);
    const fade = fadeOf(t, frame.reducedMotion);
    const tall = spiritTall(caster, casterFeet);
    stealsOf(frame).foes.forEach((foe, index) => {
      mendThread(
        painter,
        painter,
        foe.at,
        casterFeet,
        tall,
        t,
        seeded(frame.seed + 59 + index),
        fade,
        {
          climb: false,
        },
      );
    });
  },
  paintAir(painter, frame) {
    const { caster, casterFeet } = frame;
    if (caster === undefined || casterFeet === undefined || frame.age >= STEAL_SECONDS) {
      return;
    }
    const { foes, spirit } = stealsOf(frame);
    if (foes.length === 0) {
      return;
    }
    const t = stealAt(frame);
    const fade = fadeOf(t, frame.reducedMotion);
    const climb = threadClimb(t);
    if (spirit !== undefined && climb > 0) {
      mend(painter, spirit.at, spirit.tall, climb, seeded(frame.seed + 67), fade);
    }
    const held = underBar(painter, casterFeet, spiritTall(caster, casterFeet));
    for (const foe of foes) {
      leechHook(held, stealHookAt(caster, casterFeet, foe.at), true, fade);
    }
  },
  bounds: pulseBounds,
  hitBounds: (at) => pulseBounds(at.x, at.y, 0),
  casterBounds: pulseCasterBounds,
};

/** Everything the hook paints round a spirit at `x`, `y`: its disc at the shot hand, out the front at any facing. */
export function hookBounds(x: number, y: number, tall: number, radius: number): Box {
  const reach = radius + HOOK_DISC + 1;
  return {
    left: x - reach,
    top: y - tall - HEADROOM,
    right: x + reach,
    bottom: Math.max(y, y - tall * 0.55 + reach),
  };
}

/** The hook fading on a run-out; a spirit's crumble takes it with the body. Nothing under reduced motion. */
const HOOK_END: OnBodyEnd = {
  seconds: HOOK_END_SECONDS,
  paint(painter, frame, t) {
    if (frame.reducedMotion) {
      return;
    }
    const held = underBar(painter, frame.at, frame.tall);
    const hand = shotHandOf(frame.at, frame.tall, frame.radius, frame.facing);
    leechHook(held, hand, false, 1 - clamp01(t));
  },
};

/** Whether the hook is landing: lit green for its first `HOOK_LIT_SECONDS` from the status's start. */
export function hookLanding(frame: Pick<OnBodyFrame, "clock" | "startedAt">): boolean {
  if (frame.startedAt === null) {
    return false;
  }
  const age = frame.clock - frame.startedAt;
  return age >= 0 && age < HOOK_LIT_SECONDS;
}

/** The hook worn on each own spirit: at the shot hand, a layer on board A's ghost, lit as it lands. */
const HOOK_WORN: OnBodyArt = {
  paintUnder() {
    // The hook is at the hand.
  },
  paintOver(painter, frame) {
    const held = underBar(painter, frame.at, frame.tall);
    const hand = shotHandOf(frame.at, frame.tall, frame.radius, frame.facing);
    leechHook(held, hand, hookLanding(frame));
  },
  bounds: hookBounds,
  end: HOOK_END,
};

/** Spiritleech Aura (#5604): a short gather at the hands, the hook on each spirit, the steal run to it. */
export const SPIRITLEECH: SkillSignature = {
  cast: HANDS_GATHER,
  impact: LEECH_STEAL,
  onBody: HOOK_WORN,
};

export const SPIRIT_PACTS_SIGNATURES: SignatureTable = {
  // Restoration board D, the held ashes and the odd two (#5604).
  "ritualist.death-pact-signet": DEATH_PACT,
  "ritualist.spiritleech-aura": SPIRITLEECH,
};
