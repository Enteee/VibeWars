/**
 * The Dervish's avatars and guards (epic #5273), as the asset-designer's study draws them
 * (docs/art/5273-holy-avatar-study.md, #5986): Mysticism's five gods. The
 * grown body, the cold aura and the ash cape are every form's (#3229); which
 * god it is, is the **sign**: a small gold glyph worn twice, right and left in
 * the aura on the centre line, fixed in view. A leaf is Melandru's, a wing
 * Dwayna's, a sword Balthazar's, a skull Grenth's, the twins Lyssa's. Each
 * sits in a dark seat, for gold is lost on a pale floor.
 *
 * The change is Holy's ray on her own feet with no ring: the god lands on her
 * and nothing goes out. The return is the signs going out upward. A god's
 * answer comes in a message of its own: the signs **flare** white, with what
 * it did. A smudge lifting is a cure, a pane a hex, a bloom health, a ring
 * with no ray what struck nearby, motes energy. Under reduced motion each
 * stands still, and the return dims in place.
 *
 * The four **guards** are enchantments: each lays the zeals' wash, in their
 * one sum, and says which it is outside the rim. Vow of Silence is the Monk's
 * veil with its hem in elite gold; the other three are **knots** on the brass
 * ring round the bottom, a post, a bar and a bar with a white heart, no two at
 * one angle, for one Dervish can wear them all. An end goes out upward, and
 * under her own release not at all; what an intervention heals is the bloom,
 * whatever ended it.
 */

import { AREA_ADJACENT, AREA_NEARBY, findStatusDefinition } from "@vibewars/game-core";

import { ACTOR_RADIUS, FORM_SCALE } from "./arena-snapshot.js";
import { FORM_AURA_STEPS, type FormId } from "./body-painter.js";
import { polar } from "./earth-prayers.js";
import { centreOf } from "./ether-vocab.js";
import { smudgeLift } from "./holy-bond.js";
import { liftPane } from "./holy-mend.js";
import {
  HOLY_CORE,
  HOLY_GOLD,
  HOLY_LIGHT,
  holyMotes,
  holyRay,
  RAY_HEIGHT,
  rayBeat,
} from "./holy-strikes.js";
import { veil } from "./holy-vow.js";
import {
  BAR,
  burstBounds,
  FLARE_SECONDS,
  GROW_SECONDS,
  type GuardId,
  healBloom,
  litOf,
  OUT_RISE,
  OUT_SECONDS,
  paintBar,
  paintBurst,
  paintSeat,
  paintSummed,
  paintWash,
  PAY_MOTES,
  PAY_STILL,
  RAY_WIDTH,
  SEAT,
  SEAT_FEATHER,
  TELL_FROM,
} from "./holy-zeals.js";
import { bodyBounds, capped, clamp01, holds, none } from "./signature-kit.js";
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
import { ownHit } from "./steel-footing.js";
import { ELITE_GOLD, stroke } from "./steel-vocab.js";

// Holy, the avatars (F1).

// --- The signs ---------------------------------------------------------------------------

/** A sign's size, u, and how far past the body's rim it starts: inside the aura and past its brass ring. */
export const SIGN = 6;
export const SIGN_IN = 3;
/** How dark a sign's seat is, and how far past the sign it is full, u. */
export const SIGN_SEAT = 0.55;
const SEAT_PAST = 0.4;
const SIGN_ALPHA = 0.95;
/** The soft halo under a sign and under a flared one, half signs, and how strong each is. */
const HALO = 1.3;
const HALO_ALPHA = 0.28;
const FLARE_HALO = 1.8;
const FLARE_ALPHA = 0.6;
/** The discs a halo is laid in, widest first, so that it has no edge. */
const HALO_DISCS = 3;
/** Her drawn radius in a form, where no frame carries it. */
const GROWN = ACTOR_RADIUS * FORM_SCALE;
/** Where the aura ends, px from her centre: a god's ring starts there. */
const AURA_EDGE = GROWN + Math.max(...FORM_AURA_STEPS.map(({ reach }) => reach));

const HALF = SIGN / 2;
/** The steps a glyph's curve is drawn in. */
const BOW_STEPS = 8;

/** A quadratic curve from `from` to `to`, bent toward `via`. */
function bow(from: Point, via: Point, to: Point): Point[] {
  return Array.from({ length: BOW_STEPS + 1 }, (_, step) => {
    const t = step / BOW_STEPS;
    const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
    return {
      x: a * from.x + b * via.x + c * to.x,
      y: a * from.y + b * via.y + c * to.y,
    };
  });
}

/** Paints one glyph round `at` in `tone`; `side` is 1 at her right and -1 at her left, for one that turns outward. */
type Glyph = (
  painter: SignaturePainter,
  at: Point,
  side: number,
  tone: number,
  alpha: number,
) => void;

/** A point `x`, `y` u from `at`. */
const off = (at: Point, x: number, y: number): Point => ({ x: at.x + x, y: at.y + y });

/** Melandru's: a pointed leaf, its midrib in light. */
const leaf: Glyph = (painter, at, side, tone, alpha) => {
  const base = off(at, 0, HALF);
  const tip = off(at, 0, -HALF);
  painter.fillStyle(tone, SIGN_ALPHA * alpha);
  painter.fillPoints(
    [
      ...bow(base, off(at, side * 2.4, 0.1 * HALF), tip),
      ...bow(tip, off(at, side * -1.65, -0.1 * HALF), base),
    ],
    true,
  );
  stroke(painter, [base, tip], 0.4, HOLY_LIGHT, 0.8 * alpha);
};

/** Dwayna's: three feathers fanning up and outward from the inner root. */
const wing: Glyph = (painter, at, side, tone, alpha) => {
  const root = off(at, side * -2.4, 2);
  for (let feather = 0; feather < 3; feather += 1) {
    const angle = -Math.PI / 2 + side * (0.35 + 0.42 * feather);
    const long = SIGN * (1 - 0.14 * feather);
    const out = (turn: number, share: number): Point =>
      off(root, Math.cos(angle + turn) * long * share, Math.sin(angle + turn) * long * share);
    const vane = bow(root, out(side * -0.25, 0.55), out(0, 1));
    stroke(painter, vane, 1 - 0.15 * feather, tone, SIGN_ALPHA * alpha);
  }
};

/** Balthazar's: a sword point up, its guard low, a bead for its pommel. */
const sword: Glyph = (painter, at, _side, tone, alpha) => {
  const shoulder = -0.75 * HALF;
  painter.fillStyle(tone, SIGN_ALPHA * alpha);
  painter.fillPoints(
    [
      off(at, -0.5, 0.55 * HALF),
      off(at, -0.5, shoulder),
      off(at, 0, -HALF),
      off(at, 0.5, shoulder),
      off(at, 0.5, 0.55 * HALF),
    ],
    true,
  );
  painter.fillCircle(at.x, at.y + 0.85 * HALF, 0.6);
  const guard = [off(at, -1.7, 0.3 * HALF), off(at, 1.7, 0.3 * HALF)];
  stroke(painter, guard, 0.8, tone, SIGN_ALPHA * alpha);
};

/** Grenth's: a dome over a jaw, two dark hollows and a dark mouth. */
const skull: Glyph = (painter, at, _side, tone, alpha) => {
  const dome = off(at, 0, -0.5);
  painter.fillStyle(tone, SIGN_ALPHA * alpha);
  painter.fillCircle(dome.x, dome.y, 2.1);
  painter.fillPoints(
    [off(dome, -1.3, 1.26), off(dome, 1.3, 1.26), off(dome, 1.3, 2.86), off(dome, -1.3, 2.86)],
    true,
  );
  painter.fillStyle(SEAT, 0.85 * alpha);
  painter.fillCircle(dome.x - 0.85, dome.y - 0.1, 0.62);
  painter.fillCircle(dome.x + 0.85, dome.y - 0.1, 0.62);
  stroke(painter, [off(dome, -0.6, 2), off(dome, 0.6, 2)], 0.3, SEAT, 0.6 * alpha);
};

/** Lyssa's: two crescents back to back, one bead at their heads. */
const twins: Glyph = (painter, at, _side, tone, alpha) => {
  for (const way of [-1, 1]) {
    const crescent = bow(
      off(at, way * 1.3, -HALF),
      off(at, way * 3.5, 0),
      off(at, way * 1.3, HALF),
    );
    stroke(painter, crescent, 1, tone, SIGN_ALPHA * alpha);
  }
  painter.fillStyle(tone, SIGN_ALPHA * alpha);
  painter.fillCircle(at.x, at.y - 0.9 * HALF, 0.55);
};

/** Each god's sign, by its form's status id. */
const SIGNS: Readonly<Record<FormId, Glyph>> = {
  "avatar-of-melandru": leaf,
  "avatar-of-dwayna": wing,
  "avatar-of-balthazar": sword,
  "avatar-of-grenth": skull,
  "avatar-of-lyssa": twins,
};

/** Where a body of drawn `radius` at `at` wears its signs: her right, then her left. */
export function signPoints(at: Point, radius: number): readonly { at: Point; side: number }[] {
  return [1, -1].map((side) => ({ at: off(at, side * (radius + SIGN_IN + HALF), 0), side }));
}

/** `id`'s two signs on a body of drawn `radius` at `at`, risen `lift` px; `flared` white in a swollen gold halo. */
function paintSigns(
  painter: SignaturePainter,
  id: FormId,
  at: Point,
  radius: number,
  alpha: number,
  { lift = 0, flared = false } = {},
): void {
  if (alpha <= 0) {
    return;
  }
  for (const sign of signPoints(off(at, 0, -lift), radius)) {
    paintSeat(painter, sign.at, HALF + SEAT_PAST, SEAT_FEATHER, alpha, SIGN_SEAT);
    // Gold under the white, as a zeal's flare (#6094): light on light is lost.
    const strong = flared ? FLARE_ALPHA : HALO_ALPHA;
    painter.fillStyle(
      flared ? HOLY_GOLD : HOLY_LIGHT,
      (1 - (1 - strong) ** (1 / HALO_DISCS)) * alpha,
    );
    for (let disc = 0; disc < HALO_DISCS; disc += 1) {
      const size = (flared ? FLARE_HALO : HALO) * (1 - 0.2 * disc);
      painter.fillCircle(sign.at.x, sign.at.y, HALF * size);
    }
    SIGNS[id](painter, sign.at, sign.side, flared ? HOLY_CORE : HOLY_GOLD, alpha);
  }
}

/** `id` worn: its signs lighting late in the change, and going out upward at the return. */
function wornArt(id: FormId): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      if (holds(frame)) {
        const { clock, startedAt, reducedMotion } = frame;
        const come = reducedMotion || startedAt === null ? 1 : (clock - startedAt) / GROW_SECONDS;
        const lit = clamp01((come - TELL_FROM) / (1 - TELL_FROM));
        paintSigns(painter, id, frame.at, frame.radius, lit);
      }
    },
    bounds: bodyBounds(1, 2 * SIGN),
    end: {
      seconds: OUT_SECONDS,
      paint(painter, frame, t) {
        // Her body is its own size again: the signs leave from where they were worn.
        const lift = frame.reducedMotion ? 0 : OUT_RISE * ACTOR_RADIUS * t;
        paintSigns(painter, id, frame.at, GROWN, 1 - t, { lift });
      },
    },
  };
}

// --- The change, and a god's answer ------------------------------------------------------

/** How many of the statuses `hit` lost are of `category`. */
function lostOf(hit: Pick<ImpactHit, "removedIds">, category: "condition" | "hex"): number {
  return hit.removedIds.filter((id) => findStatusDefinition(id)?.category === category).length;
}

/** What a god does when it answers, in a message of its own under its id. */
interface Answer {
  /** Whether `hit` got it. */
  readonly on: (
    hit: Pick<ImpactHit, "applied" | "removedIds" | "healed" | "energyLost">,
  ) => boolean;
  /** Whether it is her own: a foe's or an ally's hit never counts. */
  readonly own?: true;
  /** Whether it pays her energy. */
  readonly energy?: true;
  /** How far its ring runs from the aura's edge, px. */
  readonly reach?: number;
  readonly air?: (painter: SignaturePainter, frame: ImpactFrame, hit: ImpactHit) => void;
}

/** `id`'s impact: the ray on its cast's message alone, and `answer` on any other. */
function godImpact(id: FormId, answer: Answer): ImpactArt {
  const { reach } = answer;
  const got = (frame: ImpactFrame): ImpactHit[] =>
    frame.hits.filter((hit) => answer.on(hit) && (answer.own !== true || ownHit(frame, hit)));
  return {
    takes: ({ casterApplied, casterId, energy, hits }) =>
      casterApplied.includes(id) ||
      (answer.energy === true && energy) ||
      hits.some((hit) => answer.on(hit) && (answer.own !== true || hit.id === casterId)),
    life: () => OUT_SECONDS,
    paintGround(painter, frame) {
      if (reach !== undefined && !frame.casterApplied.includes(id) && got(frame).length > 0) {
        paintBurst(painter, frame, AURA_EDGE, reach);
      }
    },
    paintAir(painter, frame) {
      const { age, casterFeet: feet, reducedMotion } = frame;
      if (feet === undefined) {
        return;
      }
      if (frame.casterApplied.includes(id)) {
        holyRay(painter, feet, RAY_WIDTH, RAY_HEIGHT, rayBeat(frame));
        return;
      }
      const given = got(frame);
      const paid = answer.energy === true && frame.energy;
      if (given.length === 0 && !paid) {
        return;
      }
      if (age < FLARE_SECONDS) {
        const alpha = reducedMotion ? 1 : clamp01(2 * (1 - age / FLARE_SECONDS));
        paintSigns(painter, id, feet, GROWN, alpha, { flared: true });
      }
      for (const hit of given) {
        answer.air?.(painter, frame, hit);
      }
      if (paid) {
        const k = reducedMotion ? PAY_STILL : clamp01(age / OUT_SECONDS);
        for (const { at, side } of signPoints(feet, GROWN)) {
          holyMotes(painter, at, PAY_MOTES, SIGN, frame.seed + side, k);
        }
      }
    },
    bounds: (x, y) => burstBounds(reach ?? AREA_ADJACENT, x, y),
  };
}

/** Melandru's answer: a smudge lifting off her for each condition she lost. */
const CURES: Answer = {
  on: (hit) => lostOf(hit, "condition") > 0,
  own: true,
  air(painter, frame, hit) {
    smudgeLift(painter, frame, { ...hit, removed: lostOf(hit, "condition") });
  },
};
/** Dwayna's two: the bloom on her chest for health, and the hex's pane lifting off her for her strip. */
const MENDS: Answer = {
  on: (hit) => hit.healed > 0 || lostOf(hit, "hex") > 0,
  own: true,
  air(painter, frame, hit) {
    if (lostOf(hit, "hex") > 0) {
      liftPane(painter, frame, hit);
    }
    if (hit.healed > 0) {
      healBloom(painter, frame, hit);
    }
  },
};
/** Balthazar's and Grenth's: the light leaving her; the foes' Burning and Disease are their own. */
const BURNS: Answer = { on: (hit) => hit.applied.includes("burning"), reach: AREA_NEARBY };
const SICKENS: Answer = { on: (hit) => hit.applied.includes("disease"), reach: AREA_ADJACENT };
/** Lyssa's: the same light, and the energy it took coming back off the signs. */
const DRAINS: Answer = { on: (hit) => hit.energyLost > 0, energy: true, reach: AREA_NEARBY };

/** `id`'s look: worn, and `impact`. */
function god(id: FormId, impact: ImpactArt): SkillSignature {
  return capped({ onBody: wornArt(id), impact });
}

// Holy, the guards (F2).

// --- The knots on the ring, and the veil -------------------------------------------------

/** How far past the rim a knot sits, u, the brass ring's own place; and how long it is. */
export const KNOT_OUT = 3.25;
export const KNOT = 3;
const KNOT_HALF = (KNOT - BAR) / 2;
/** The white heart on a hearted bar, u. */
const KNOT_HEART = 0.75;

/** A guard's knot: where round the body, from the right to the bottom, and how it lies. */
interface Knot {
  readonly angle: number;
  /** Whether it stands across the ring; it lies along it otherwise. */
  readonly stands?: true;
  /** Whether it holds the heart of help given to another. */
  readonly heart?: true;
}

/** Which guard each knot says. */
export const KNOTS = {
  "intimidating-aura": { angle: Math.PI / 2, stands: true },
  "faithful-intervention": { angle: (3 * Math.PI) / 8 },
  "watchful-intervention": { angle: (5 * Math.PI) / 8, heart: true },
} as const satisfies Partial<Record<GuardId, Knot>>;
type KnotId = keyof typeof KNOTS;

/** Paints a guard's mark on the body of `frame` at `alpha`, risen `lift` radii. */
type GuardMark = (
  painter: SignaturePainter,
  frame: OnBodyFrame,
  alpha: number,
  lift: number,
) => void;

/** `id`'s knot in its seat on the brass ring. */
function knotMark(id: KnotId): GuardMark {
  const { angle, stands, heart }: Knot = KNOTS[id];
  return (painter, { at, radius }, alpha, lift) => {
    const middle = polar(off(at, 0, -lift * radius), radius + KNOT_OUT, angle);
    const lies = stands === true ? angle + Math.PI / 2 : angle;
    paintSeat(painter, middle, KNOT / 2, SEAT_FEATHER, alpha);
    paintBar(painter, { at: middle, angle: lies, scale: 1 }, KNOT_HALF, HOLY_GOLD, alpha);
    if (heart === true) {
      painter.fillStyle(HOLY_CORE, alpha);
      painter.fillCircle(middle.x, middle.y, KNOT_HEART);
    }
  };
}

/** Vow of Silence's: the Monk's veil, its hem an elite's. */
const vowMark: GuardMark = (painter, frame, alpha, lift) => {
  const centre = off(centreOf(frame), 0, -lift * frame.radius);
  veil(painter, centre, frame.radius, alpha, ELITE_GOLD);
};

/** `id` worn: its share of the wash and its mark, and both going out upward at its end. */
function guardArt(id: GuardId, mark: GuardMark): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      paintSummed(painter, frame, id);
      const lit = holds(frame) ? litOf(frame, id) : 0;
      if (lit > 0) {
        mark(painter, frame, lit, 0);
      }
    },
    bounds: bodyBounds(1, KNOT_OUT + KNOT),
    end: {
      seconds: OUT_SECONDS,
      paint(painter, frame, t) {
        // A release spent it: the release's own ring stands alone.
        if (frame.releasedBy === null && t < 1) {
          paintWash(painter, frame, 1, 1 - t);
          mark(painter, frame, 1 - t, frame.reducedMotion ? 0 : OUT_RISE * t);
        }
      },
    },
  };
}

/** What an intervention's end heals: the bloom on whom it kept, `own` when that is only ever her. */
function keptImpact(own: boolean): ImpactArt {
  return {
    takes: ({ casterId, hits }) =>
      hits.some((hit) => hit.healed > 0 && (!own || hit.id === casterId)),
    life: () => OUT_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      for (const hit of frame.hits) {
        if (hit.healed > 0 && (!own || ownHit(frame, hit))) {
          healBloom(painter, frame, hit);
        }
      }
    },
    bounds: (x, y) => burstBounds(0, x, y),
    // It may end on an ally anywhere.
    hitBounds: (at) => burstBounds(0, at.x, at.y),
  };
}

export const HOLY_AVATARS_SIGNATURES: SignatureTable = {
  // Mysticism, the five gods (F1). A cure and a strip strike nobody, nor does a drain.
  "dervish.avatar-of-melandru": god("avatar-of-melandru", {
    ...godImpact("avatar-of-melandru", CURES),
    removalHits: true,
  }),
  "dervish.avatar-of-dwayna": god("avatar-of-dwayna", {
    ...godImpact("avatar-of-dwayna", MENDS),
    removalHits: true,
  }),
  "dervish.avatar-of-balthazar": god(
    "avatar-of-balthazar",
    godImpact("avatar-of-balthazar", BURNS),
  ),
  // Its steal is the swing's own message, and draws nothing here.
  "dervish.avatar-of-grenth": god("avatar-of-grenth", godImpact("avatar-of-grenth", SICKENS)),
  "dervish.avatar-of-lyssa": god("avatar-of-lyssa", {
    ...godImpact("avatar-of-lyssa", DRAINS),
    energyLossHits: true,
  }),
  // Mysticism, the guards (F2). A spell the vow refuses sends no message: the veil is all of it.
  "dervish.vow-of-silence": { onBody: guardArt("vow-of-silence", vowMark) },
  "dervish.intimidating-aura": {
    onBody: guardArt("intimidating-aura", knotMark("intimidating-aura")),
  },
  "dervish.faithful-intervention": capped({
    onBody: guardArt("faithful-intervention", knotMark("faithful-intervention")),
    impact: keptImpact(true),
  }),
  "dervish.watchful-intervention": capped({
    onBody: guardArt("watchful-intervention", knotMark("watchful-intervention")),
    impact: keptImpact(false),
  }),
};
