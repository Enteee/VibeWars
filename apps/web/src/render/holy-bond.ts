/**
 * Protection Prayers' reversals, bonds and maintained enchantments (#5394,
 * ADR-0070), Monk slice 4, board B of #5273, on top of board A's guard
 * (holy-guard.ts) in the same soft gold-white with a white heart and no edge
 * line (docs/art/5273-holy-bond-study.md). A reversal is a **hook**: the
 * ±45° guard whose blow-side end curls inward and ends in a held **drop**;
 * Mark of Protection's curl runs on down to the chest. A bond is a **knot**,
 * two short strokes crossed on the top rim, Life Bond's with a **leash**.
 * Reverse Hex is a **patch**, Life Barrier the armor band closed, Life
 * Attunement Faith's inner arc and a hush-grey stroke at the weapon hand,
 * Vital Blessing a **keel** on the bottom rim, Purifying Veil a **sieve** of
 * five dots, Air of Enchantment a **draft** of three motes over the head.
 *
 * The hook's **turn** is the board's one new beat: the frame's `turnBeat`,
 * joined from the message that turned the blow. The hook flares and the
 * drop opens on the chest as a bloom of 4 px and 1 more per 18 health. The
 * two spent hooks draw it in their end, as they leave in its tick; Mark of
 * Protection draws it worn, and stays.
 *
 * Every mark is whole from the first frame it is worn: the cast has no
 * target, so the study's drawing-in beats are cut. Ends are the 400 ms
 * thinning fade; under reduced motion they are gone at once, and a turn is
 * the hook lit whole with its bloom standing 0.6 s.
 */

import {
  arcOf,
  BAND_IN,
  BAND_WIDTH,
  END_SECONDS,
  faithArc,
  GUARD_BOUNDS,
  GUARD_OUT,
  GUARD_WIDTH,
  guardBloom,
  rimAt,
  softLine,
  SPAN_FAITH,
  SPAN_HALF,
  type Ring,
} from "./holy-guard.js";
import { bloom, giveBack, HEAL_SECONDS, liftPane, mend } from "./holy-mend.js";
import { HOLY_CAST } from "./holy-statuses.js";
import { HOLY_CORE, HOLY_GOLD, HOLY_LIGHT, HOLY_MOTE } from "./holy-strikes.js";
import { mixColour } from "./body-reactions.js";
import { noise } from "./meteor-shower.js";
import { clamp01, holds, none, shoulder, TURN } from "./signature-kit.js";
import type {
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

/** A degree, rad, and a full turn. */
const DEGREE = Math.PI / 180;

/** The hook's curl: its circle, radii, and how far round it turns, rad; the long one less, then down. */
const CURL = 0.22;
const CURL_WIDTH = 1.6;
const CURL_SWEEP = 0.55 * TURN;
const CURL_SWEEP_LONG = 0.42 * TURN;
/** Mark of Protection's tail to the chest: its stroke, px, and its lean out, radii. */
const TAIL_WIDTH = 1.3;
const TAIL_LEAN = 0.08;
/** The drop's white point, px: at the curl's tip, at the long hook's chest, at the knot. */
const DROP = 1.4;
const DROP_LONG = 1.6;
const DROP_KNOT = 1.3;
/** How far a turn's beat may be before the hook's end began and still be its turn, s. */
export const TURN_JOIN = 0.25;
/** The patch: where it sits off the top, rad, and its half-side, px. */
const PATCH_AT = 0.11 * TURN;
export const PATCH_HALF = 1.7;
/** The knot's strokes: half-length, px, tilt off the rim, rad, and thickness, px. */
export const KNOT_HALF = 2.6;
const KNOT_TILT = 0.1 * TURN;
const KNOT_WIDTH = 1.7;
/** Spirit Bond's flare: 40% wider, for 250 ms. */
export const KNOT_FLARE = 0.4;
const KNOT_FLARE_SECONDS = 0.25;
/** The leash's three motes: off the top toward the Monk's side, rad, each the next step out. */
const LEASH_FROM = 0.07 * TURN;
const LEASH_STEP = 0.045 * TURN;
const LEASH_OUT = 0.03;
const LEASH_MOTE = 1.1;
/** The barrier's white heart, px. */
const BARRIER_HEART = 0.4;
/** Life Attunement's hush-grey stroke at the weapon hand: off the top, rad, inside the edge, px. */
export const HUSH = 0x7c8794;
export const HUSH_DARK = 0x2a2f36;
const HUSH_FROM = 111.6 * DEGREE;
const HUSH_TO = 147.6 * DEGREE;
const HUSH_IN = 1.2;
const HUSH_WIDTH = 1.8;
/** The sieve's five dots: spacing off the top, rad, and size, px. */
const SIEVE_STEP = 0.055 * TURN;
export const SIEVE_DOT = 1.2;
/** The draft's motes over the head, px: the middle one up, the sides up and out (radii). */
export const DRAFT_LOW = 4.2;
export const DRAFT_HIGH = 5.8;
const DRAFT_OUT = 0.45;
/** The smudge lift: how long, s, how high it rises, radii, and how many at most. */
const LIFT_SECONDS = 0.45;
const LIFT_RISE = 1 / 3;
const LIFT_MOST = 2;
/** The condition's grey-brown, as the statuses board draws it. */
export const SMUDGE = 0x6e6a5c;
const SMUDGE_LIT = 0x9a948a;
/** Burning's heart in a smudge (#5395): the ember. */
const EMBER = 0xe0883a;
/** Zealous Benediction's return: seven energy's worth. */
const ZEAL_MOTES = 7;

/** A ring with its height: where a mark sits on a body. */
interface Body extends Ring {
  readonly tall: number;
}

/** The chest of `body`: where an answer blooms. */
function chestOf(body: Body): Point {
  return { x: body.at.x, y: body.at.y - body.tall * 0.55 };
}

/** The drop: a white point in a gold halo, `size` px, wider as it flares. */
function drop(
  painter: SignaturePainter,
  at: Point,
  size: number,
  lit: number,
  flare: number,
): void {
  painter.fillStyle(HOLY_LIGHT, 0.3 * lit);
  painter.fillCircle(at.x, at.y, size * (1.8 + flare));
  painter.fillStyle(HOLY_LIGHT, 0.9 * lit);
  painter.fillCircle(at.x, at.y, size);
  painter.fillStyle(HOLY_CORE, lit);
  painter.fillCircle(at.x, at.y, size * 0.55);
}

/** How a hook stands: lit 0..1, flared 0..1, thinned 0..1, and whether it is Mark of Protection's. */
interface Hook {
  readonly lit: number;
  readonly flare: number;
  readonly thin: number;
  readonly long: boolean;
}

/**
 * The hook: the ±45° guard on the top rim, its blow-side end (upper right)
 * curling inward round a small circle to the drop. The long one turns less
 * and runs on down to the chest, where its drop sits.
 */
export function paintHook(painter: SignaturePainter, body: Body, hook: Hook): void {
  const { lit, flare, thin, long } = hook;
  const out = body.radius + GUARD_OUT;
  const width = GUARD_WIDTH - thin;
  softLine(painter, arcOf(body, out, -SPAN_HALF, SPAN_HALF), false, width, lit, flare);
  const curl = body.radius * CURL;
  const centre = rimAt(body, out - curl, SPAN_HALF);
  const turned = arcOf(
    { at: centre, radius: curl },
    curl,
    SPAN_HALF,
    SPAN_HALF + (long ? CURL_SWEEP_LONG : CURL_SWEEP),
  );
  softLine(painter, turned, false, CURL_WIDTH * (1 - thin / 2), lit, flare);
  const tip = turned[turned.length - 1] ?? centre;
  if (!long) {
    drop(painter, tip, DROP, lit, flare);
    return;
  }
  const chest = chestOf(body);
  const bend = {
    x: (tip.x + chest.x) / 2 + body.radius * TAIL_LEAN,
    y: (tip.y + chest.y) / 2,
  };
  softLine(painter, [tip, bend, chest], false, TAIL_WIDTH * (1 - thin / 2), 0.85 * lit, flare);
  drop(painter, chest, DROP_LONG, lit, flare);
}

/**
 * The turn `age` s after its beat: the hook flaring as the bloom of
 * `amount` opens on the chest, and none for 0; under reduced motion the
 * hook whole and the bloom standing. `lit` fades the hook with it.
 */
function paintTurn(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  amount: number,
  age: number,
  long: boolean,
  lit: number,
): void {
  const k = frame.reducedMotion ? 1 : (2 * age) / HEAL_SECONDS;
  const flare = frame.reducedMotion ? 0 : Math.max(0, 1 - k * 0.8);
  paintHook(painter, frame, { lit, flare, thin: 0, long });
  if (amount > 0) {
    bloom(painter, chestOf(frame), k, 1, guardBloom(amount));
  }
}

/**
 * A spent hook's end (Reversal of Fortune, Life Sheath): the turn when the
 * body's beat came no more than 0.25 s before the end began, timed from the
 * beat; otherwise the plain fade, done by 400 ms. The beat is read every
 * frame, as it may land after the hook left the snapshot.
 */
function spentEnd(painter: SignaturePainter, frame: OnBodyFrame, t: number): void {
  const beat = frame.turnBeat;
  if (beat !== undefined && beat.at >= frame.clock - TURN_JOIN) {
    const age = Math.max(0, frame.clock + t * HEAL_SECONDS - beat.at);
    if (age < HEAL_SECONDS) {
      const lit = frame.reducedMotion ? 1 : 1 - age / HEAL_SECONDS;
      paintTurn(painter, frame, beat.amount, age, false, lit);
    }
    return;
  }
  const fade = clamp01((t * HEAL_SECONDS) / END_SECONDS);
  if (!frame.reducedMotion && fade < 1) {
    paintHook(painter, frame, { lit: 1 - fade, flare: 0, thin: fade, long: false });
  }
}

/** The patch: a soft gold square on the rim, upper right. */
function paintPatch(painter: SignaturePainter, body: Ring, lit: number): void {
  const c = rimAt(body, body.radius + GUARD_OUT, PATCH_AT);
  const h = PATCH_HALF;
  const square = [
    { x: c.x - h, y: c.y - h },
    { x: c.x + h, y: c.y - h },
    { x: c.x + h, y: c.y + h },
    { x: c.x - h, y: c.y + h },
  ];
  painter.lineStyle(2.4, HOLY_LIGHT, 0.25 * lit);
  painter.strokePoints(square, true);
  painter.lineStyle(1.2, HOLY_LIGHT, 0.9 * lit);
  painter.strokePoints(square, true);
  painter.lineStyle(0.5, HOLY_CORE, 0.95 * lit);
  painter.strokePoints(square, true);
}

/** The knot: two strokes crossed on the top rim, a white point where they meet; the leash's motes to the left. */
function paintKnot(
  painter: SignaturePainter,
  body: Ring,
  lit: number,
  flare: number,
  leash: boolean,
): void {
  const out = body.radius + GUARD_OUT;
  const c = rimAt(body, out, 0);
  const half = KNOT_HALF * (1 + flare * KNOT_FLARE);
  for (const tilt of [KNOT_TILT, -KNOT_TILT]) {
    const dx = Math.cos(tilt) * half;
    const dy = Math.sin(tilt) * half;
    softLine(
      painter,
      [
        { x: c.x - dx, y: c.y - dy },
        { x: c.x + dx, y: c.y + dy },
      ],
      false,
      KNOT_WIDTH,
      lit,
      flare,
    );
  }
  drop(painter, c, DROP_KNOT, lit, flare);
  if (leash) {
    for (let step = 1; step <= 3; step += 1) {
      const p = rimAt(
        body,
        out + body.radius * LEASH_OUT * step,
        -(LEASH_FROM + LEASH_STEP * step),
      );
      painter.fillStyle(HOLY_MOTE, 0.85 * lit * (1 - step * 0.22));
      painter.fillCircle(p.x, p.y, LEASH_MOTE * (1 - step * 0.2));
    }
  }
}

/** The barrier: board A's armor band closed all round, a thin white heart. */
function paintBarrier(painter: SignaturePainter, body: Ring, lit: number): void {
  const band = arcOf(body, body.radius - BAND_IN, -Math.PI, Math.PI);
  painter.lineStyle(BAND_WIDTH, HOLY_GOLD, 0.75 * lit);
  painter.strokePoints(band, true);
  painter.lineStyle(BARRIER_HEART, HOLY_CORE, 0.5 * lit);
  painter.strokePoints(band, true);
}

/** The attunement: Faith's inner arc for heals up, a hush-grey stroke at the weapon hand for damage down. */
function paintAttunement(painter: SignaturePainter, body: Ring, lit: number): void {
  faithArc(painter, body, SPAN_FAITH, lit);
  const hand = arcOf(body, body.radius - HUSH_IN, HUSH_FROM, HUSH_TO);
  painter.lineStyle(HUSH_WIDTH, HUSH, 0.7 * lit);
  painter.strokePoints(hand, false);
  painter.lineStyle(HUSH_WIDTH / 3, HUSH_DARK, 0.6 * lit);
  painter.strokePoints(hand, false);
}

/** The keel: the ±45° guard on the bottom rim. */
function paintKeel(painter: SignaturePainter, body: Ring, lit: number, thin: number): void {
  const out = body.radius + GUARD_OUT;
  softLine(
    painter,
    arcOf(body, out, Math.PI - SPAN_HALF, Math.PI + SPAN_HALF),
    false,
    GUARD_WIDTH - thin,
    lit,
  );
}

/** The sieve: the guard's ±45° as five dots, the middle at the top. */
function paintSieve(painter: SignaturePainter, body: Ring, lit: number): void {
  for (let dot = -2; dot <= 2; dot += 1) {
    const p = rimAt(body, body.radius + GUARD_OUT, dot * SIEVE_STEP);
    painter.fillStyle(HOLY_LIGHT, 0.3 * lit);
    painter.fillCircle(p.x, p.y, SIEVE_DOT * 1.6);
    painter.fillStyle(HOLY_LIGHT, 0.9 * lit);
    painter.fillCircle(p.x, p.y, SIEVE_DOT);
    painter.fillStyle(HOLY_CORE, lit);
    painter.fillCircle(p.x, p.y, SIEVE_DOT * 0.42);
  }
}

/** The draft: three motes in a V over the head, the middle one lowest, joined by a faint line. */
function paintDraft(painter: SignaturePainter, body: Body, lit: number): void {
  const head = body.at.y - body.tall;
  const side = body.radius * DRAFT_OUT;
  const motes = [
    { x: body.at.x - side, y: head - DRAFT_HIGH },
    { x: body.at.x, y: head - DRAFT_LOW },
    { x: body.at.x + side, y: head - DRAFT_HIGH },
  ];
  painter.lineStyle(0.8, HOLY_LIGHT, 0.35 * lit);
  painter.strokePoints(motes, false);
  for (const p of motes) {
    painter.fillStyle(HOLY_LIGHT, 0.25 * lit);
    painter.fillCircle(p.x, p.y, 2);
    painter.fillStyle(HOLY_MOTE, 0.9 * lit);
    painter.fillCircle(p.x, p.y, 1.2);
    painter.fillStyle(HOLY_CORE, lit);
    painter.fillCircle(p.x, p.y, 0.5);
  }
}

/** A mark's painter: `lit` 0..1 and `thin` 0..1 as it fades. */
type Mark = (painter: SignaturePainter, frame: OnBodyFrame, lit: number, thin: number) => void;

/** The plain end: the mark thinning and fading over 400 ms; nothing under reduced motion. */
function fade(mark: Mark): OnBodyEnd {
  return {
    seconds: END_SECONDS,
    paint(painter, frame, t) {
      if (!frame.reducedMotion) {
        mark(painter, frame, 1 - t, t);
      }
    },
  };
}

/** A worn mark: whole while it holds, and `end` as it leaves, the plain fade by default. */
function worn(mark: Mark, end: OnBodyEnd = fade(mark)): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      if (holds(frame)) {
        mark(painter, frame, 1, 0);
      }
    },
    bounds: GUARD_BOUNDS,
    end,
  };
}

/** An enchantment of this board: the Holy cast, its mark worn, and its impact when it has one. */
function bond(onBody: OnBodyArt, impact?: ImpactArt): SkillSignature {
  return { cast: HOLY_CAST, onBody, ...(impact === undefined ? {} : { impact }) };
}

// --- The impacts -------------------------------------------------------------------

/** A hit's body: its feet, the strike's radius and its height. */
function bodyOf(frame: ImpactFrame, hit: ImpactHit): Body {
  return { at: hit.at, radius: frame.radius, tall: hit.tall };
}

/** The answer on `hit`: the bloom for what it healed, grown by 0.3 s, gone by 0.6, standing under reduced motion. */
function answer(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): void {
  const k = frame.reducedMotion ? 1 : (2 * frame.age) / HEAL_SECONDS;
  bloom(painter, chestOf(bodyOf(frame, hit)), k, 1, guardBloom(hit.healedFor));
}

/** Where the `index`th condition sits on a body at `at`, `tall` high: the left shoulder, the next ones outward and a little lower (#5395 reuses it). */
export function smudgeSlot(at: Point, radius: number, tall: number, index: number): Point {
  const slot = shoulder(at, radius, tall, -1);
  return { x: slot.x - radius * 0.3 * index, y: slot.y + radius * 0.1 * index };
}

/**
 * One condition at `c` (#5395 reuses it): four grey-brown discs curling up,
 * `lift` radii higher and thinner, `alpha` its light. `ember` 0..1 is
 * Burning's orange heart, going grey as it falls to 0.
 */
export function smudge(
  painter: SignaturePainter,
  c: Point,
  radius: number,
  lift: number,
  alpha: number,
  seed: number,
  ember = 0,
): void {
  for (let disc = 0; disc < 4; disc += 1) {
    painter.fillStyle(disc % 2 === 0 ? SMUDGE_LIT : SMUDGE, 0.85 * alpha * (1 - disc * 0.12));
    painter.fillCircle(
      c.x + (disc - 1.5) * radius * 0.15 + (noise(seed, 700 + disc) - 0.5) * 1.6,
      c.y - radius * lift - disc * radius * 0.11 * (1 + lift),
      radius * (0.19 - disc * 0.03) * (1 - lift * 0.3),
    );
  }
  if (ember <= 0) {
    return;
  }
  const heart = { x: c.x, y: c.y - radius * lift };
  painter.fillStyle(mixColour(SMUDGE, EMBER, ember), 0.95 * alpha);
  painter.fillCircle(heart.x, heart.y, radius * 0.13);
  painter.fillStyle(HOLY_CORE, 0.9 * alpha * ember);
  painter.fillCircle(heart.x, heart.y, radius * 0.06);
  painter.fillStyle(EMBER, 0.8 * alpha * ember);
  painter.fillCircle(heart.x + radius * 0.1, heart.y - radius * 0.22, 0.7);
}

/**
 * `count` conditions lifting off `hit`'s left shoulder, `k` 0..1 through the
 * lift (#5395 reuses it): each rises a third of a radius and thins to
 * nothing, and past 0.3 gives off grey and gold motes by turns, no higher
 * than r+6. `ember` lights the first as Burning, going grey as it rises.
 * `motes` false keeps them still.
 */
export function liftSmudges(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  count: number,
  k: number,
  ember = false,
  motes = true,
): void {
  const r = frame.radius;
  const lift = LIFT_RISE * k;
  for (let index = 0; index < count; index += 1) {
    const c = smudgeSlot(hit.at, r, hit.tall, index);
    smudge(painter, c, r, lift, 1 - k, frame.seed, ember && index === 0 ? 1 - k : 0);
    if (!motes || k < 0.3) {
      continue;
    }
    const t = (k - 0.3) / 0.7;
    for (let speck = 0; speck < 4; speck += 1) {
      painter.fillStyle(speck % 2 === 0 ? SMUDGE_LIT : HOLY_LIGHT, 0.8 * (1 - t));
      painter.fillCircle(
        c.x + (noise(frame.seed, 710 + speck + index * 4) - 0.5) * r * 0.5,
        c.y - r * (0.3 + t * 0.55) - speck * 1.1 * t,
        0.8,
      );
    }
  }
}

/**
 * The smudge lift (#5394): `min(removed, 2)` grey-brown smudges at the left
 * shoulder rising a third of a radius and thinning to nothing over 0.45 s,
 * giving off motes. No stroke, no flash. Under reduced motion each stands
 * part lifted for the 0.45 s, no motes.
 */
export function smudgeLift(painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit): void {
  if (frame.age >= LIFT_SECONDS) {
    return;
  }
  const k = frame.reducedMotion ? 0.5 : frame.age / LIFT_SECONDS;
  liftSmudges(
    painter,
    frame,
    hit,
    Math.min(hit.removed, LIFT_MOST),
    k,
    false,
    !frame.reducedMotion,
  );
}

/** Life Sheath's cast: the conditions it took lifting off the left shoulder. */
const SHEATH_LIFT = mend({
  air(painter, frame, hit) {
    if (hit.removed >= 1) {
      smudgeLift(painter, frame, hit);
    }
  },
});

/** Reverse Hex's cast: the hex it took, Cure Hex's pane lifting and shattering. */
const HEX_LIFT = mend({
  air(painter, frame, hit) {
    if (hit.removed >= 1) {
      liftPane(painter, frame, hit);
    }
  },
});

/** Spirit Bond's heal: the knot 40% wider for 250 ms on the body it healed, and the answer. */
const BOND_HEAL = mend({
  air(painter, frame, hit) {
    if (hit.healed <= 0) {
      return;
    }
    const flare = frame.reducedMotion
      ? frame.age < KNOT_FLARE_SECONDS
        ? 1
        : 0
      : clamp01(1 - frame.age / KNOT_FLARE_SECONDS);
    if (flare > 0) {
      paintKnot(painter, bodyOf(frame, hit), 1, flare, false);
    }
    answer(painter, frame, hit);
  },
});

/** Zealous Benediction: the answer at its heal, and on the energy seven motes back to the Monk. */
const ZEAL = mend({
  air(painter, frame, hit) {
    if (hit.healed > 0) {
      answer(painter, frame, hit);
    }
  },
  once(painter, frame) {
    giveBack(painter, frame, ZEAL_MOTES);
  },
});

// --- The twelve ------------------------------------------------------------------

const hook: Mark = (painter, frame, lit, thin) => {
  paintHook(painter, frame, { lit, flare: 0, thin, long: false });
};
const longHook: Mark = (painter, frame, lit, thin) => {
  paintHook(painter, frame, { lit, flare: 0, thin, long: true });
};

/** The two spent hooks: worn whole, and their end the turn or the fade. */
const SPENT_HOOK = worn(hook, { seconds: HEAL_SECONDS, paint: spentEnd });

/** Reversal of Fortune (#5394): the hook; spent, it turns on the chest. */
export const REVERSAL_OF_FORTUNE = bond(SPENT_HOOK);
/** Life Sheath (elite): Reversal's hook, and the conditions it took lifting at its cast. */
export const LIFE_SHEATH = bond(SPENT_HOOK, SHEATH_LIFT);
/** Mark of Protection (elite): the long hook; each turned hit opens on the chest, and it stays. */
export const MARK_OF_PROTECTION = bond({
  ...worn(longHook),
  paintOver(painter, frame) {
    if (!holds(frame)) {
      return;
    }
    const beat = frame.turnBeat;
    if (beat === undefined) {
      longHook(painter, frame, 1, 0);
      return;
    }
    paintTurn(painter, frame, beat.amount, Math.max(0, frame.clock - beat.at), true, 1);
  },
});
/** Reverse Hex: the patch, and the hex it took lifting at its cast. */
export const REVERSE_HEX = bond(
  worn((painter, frame, lit) => {
    paintPatch(painter, frame, lit);
  }),
  HEX_LIFT,
);
/** Spirit Bond: the knot; its heal flares it and answers on the chest. */
export const SPIRIT_BOND = bond(
  worn((painter, frame, lit) => {
    paintKnot(painter, frame, lit, 0, false);
  }),
  BOND_HEAL,
);
/** Life Bond (maintained): the knot with its leash. */
export const LIFE_BOND = bond(
  worn((painter, frame, lit) => {
    paintKnot(painter, frame, lit, 0, true);
  }),
);
/**
 * The kept knot (#6122): the knot with no leash for a maintained enchantment
 * with no attribute, worn while it is kept and gone with it, no end beat.
 */
export const KEPT_KNOT: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    if (holds(frame)) {
      paintKnot(painter, frame, 1, 0, false);
    }
  },
  bounds: GUARD_BOUNDS,
};
/** Life Barrier (elite, maintained): the armor band closed all round. */
export const LIFE_BARRIER = bond(
  worn((painter, frame, lit) => {
    paintBarrier(painter, frame, lit);
  }),
);
/** Life Attunement (maintained): Faith's inner arc and the hush-grey hand. */
export const LIFE_ATTUNEMENT = bond(
  worn((painter, frame, lit) => {
    paintAttunement(painter, frame, lit);
  }),
);
/** Vital Blessing (maintained): the keel on the bottom rim. */
export const VITAL_BLESSING = bond(worn(paintKeel));
/** Purifying Veil (maintained): the sieve. */
export const PURIFYING_VEIL = bond(
  worn((painter, frame, lit) => {
    paintSieve(painter, frame, lit);
  }),
);
/** Air of Enchantment (elite): the draft over the head. */
export const AIR_OF_ENCHANTMENT = bond(
  worn((painter, frame, lit) => {
    paintDraft(painter, frame, lit);
  }),
);
/** Zealous Benediction (elite): wears nothing; the answer, and below half health the return of seven. */
export const ZEALOUS_BENEDICTION: SkillSignature = { cast: HOLY_CAST, impact: ZEAL };

export const HOLY_BOND_SIGNATURES: SignatureTable = {
  // Protection Prayers: reversals, bonds and maintained (#5394).
  "monk.reversal-of-fortune": REVERSAL_OF_FORTUNE,
  "monk.life-sheath": LIFE_SHEATH,
  "monk.mark-of-protection": MARK_OF_PROTECTION,
  "monk.reverse-hex": REVERSE_HEX,
  "monk.spirit-bond": SPIRIT_BOND,
  "monk.life-bond": LIFE_BOND,
  "monk.life-barrier": LIFE_BARRIER,
  "monk.life-attunement": LIFE_ATTUNEMENT,
  "monk.vital-blessing": VITAL_BLESSING,
  "monk.purifying-veil": PURIFYING_VEIL,
  "monk.air-of-enchantment": AIR_OF_ENCHANTMENT,
  "monk.zealous-benediction": ZEALOUS_BENEDICTION,
};
