import { SPARK_COLOUR } from "./body-conditions.js";
import type { Box } from "./graphics-cull.js";
import { capped, clamp01, easeOut } from "./signature-kit.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import {
  CHEST_AT,
  HANDOVER_SECONDS,
  PIERCE_PAST,
  PLAIN,
  SHAFT_SHOWING,
  STRIKE_SECONDS,
  VANE_LONG,
  VANE_SPLAY,
  ageOf,
  ahead,
  flight,
  landing,
  shaft,
  side,
  sparks,
  strikeAir,
  strikeBounds,
  strikeGround,
  under,
  type Arrow,
  type Landing,
} from "./steel-arrows.js";
import { readiedSpark } from "./steel-preparations.js";
import { IRON, STEEL, STEEL_EDGE, paintSpark, star, turn } from "./steel-vocab.js";

/**
 * The steel interrupts (#5488, Ranger slice 1B of #5273): Marksmanship board
 * B, from `docs/art/5273-steel-interrupts-study.md`. The parry at a distance:
 * an arrow that cut its foe's cast or swing stands through the foe's near
 * hand instead of its chest, the parry's spark at the entry and two ticks
 * behind it. The flight, the strike, the shaft and the push are board A's
 * (`steel-arrows.ts`), reused, never redrawn. On top of the pin: the daze
 * handed from the hand to the head, and Disrupting Shot's second bite out
 * the far side. Disrupting Accuracy's cast is the readied spark at the bow.
 *
 * The pin keys on the hit's `interrupted` and nothing else, and it is the
 * same pin on every row, elite or not. Nothing loops, and nothing reaches
 * r+8. Under reduced motion each beat holds one frame, as board A's.
 */

/** Where the pinned hand is, as a share of the body's height up. */
export const HAND_AT = 0.55;
/** How far through the hand the shaft's tip sits, px. */
const THROUGH = 1.5;
/** How far round the rim the hand is off the line back to the archer, rad, and the floor's flattening: the parry's. */
const HAND_TURN = 0.55;
const HAND_FLAT = 0.5;
/** The parry's spark at the entry, px, and how long it holds and fades, s. */
export const PIN_SPARK = 5;
export const SPARK_HOLD = 0.2;
export const SPARK_FADE = 0.15;
/** The two ticks behind the hand: how far past it, how long, how far apart, px. */
export const TICK_PAST = 3;
export const TICK_LONG = 4.5;
export const TICK_APART = 2.2;
/** The daze: three stars, px across, and where they reach over the head, px apart. */
const DAZE_STAR = 2.6;
const DAZE_SPREAD = [-4, 0, 4] as const;
/** The second bite: its star, px, and its two sparks' spread off the line, rad, and reach, px. */
const BITE_STAR = 4.5;
const BITE_SPARKS = [-0.4, 0.4] as const;
const BITE_REACH = 7;

/** How an interrupting shot looks: board A's arrow, and its second bite. */
interface Shot {
  readonly arrow: Arrow;
  /** Disrupting Shot's bonus packet out the far side: `damage` 2 with a cut. */
  readonly bite: boolean;
}

/** The body the shot landed on: the first hit with damage or a cut; `undefined` for none. */
function struck(frame: ImpactFrame): ImpactHit | undefined {
  return frame.hits.find((hit) => hit.damage >= 1 || hit.interrupted);
}

/** A strike's fade over its life: whole, then gone over its last quarter. */
function fadeOf(frame: ImpactFrame, age: number): number {
  return frame.reducedMotion
    ? 1
    : 1 - clamp01((age - STRIKE_SECONDS * 0.75) / (STRIKE_SECONDS * 0.25));
}

/**
 * The pin's landing: board A's moved off the chest to the hand toward the
 * archer, on the rim the Warrior's parry turns to (`steel-blows.ts`
 * `foeHand`), flattened as the floor is. Of the two turns, the raised one.
 * Its size is the plain strike's on every row.
 */
export function pinned(
  frame: ImpactFrame,
  hit: ImpactHit,
  arrow: Arrow,
): Landing & { hand: Point } {
  const base = landing(frame, hit, arrow, HAND_AT);
  const back = { x: -base.way.x, y: -base.way.y };
  const [left, right] = [turn(back, HAND_TURN), turn(back, -HAND_TURN)];
  const round = left.y <= right.y ? left : right;
  const hand = under(
    ahead(base.middle, { x: round.x, y: round.y * HAND_FLAT }, base.radius + 1),
    base.top,
  );
  return { ...base, hand, entry: under(ahead(hand, base.way, THROUGH), base.top), scale: 1 };
}

/** The pin: the shaft through the hand, and the pin's marks. */
function pin(
  painter: SignaturePainter,
  frame: ImpactFrame,
  place: Landing & { hand: Point },
): void {
  const age = ageOf(frame);
  shaft(painter, place, fadeOf(frame, age), { barbed: false, hot: false, needle: false });
  pinMarks(painter, frame, place);
}

/**
 * The pin without its shaft: board A's sparks, the parry's spark and the two
 * ticks. The Paragon's spear pin stands its own spear through them (#5756).
 */
export function pinMarks(
  painter: SignaturePainter,
  frame: ImpactFrame,
  place: Landing & { hand: Point },
): void {
  const age = ageOf(frame);
  const fade = fadeOf(frame, age);
  sparks(painter, place, age);
  const across = side(place.way);
  for (const sign of [1, -1]) {
    const from = ahead(ahead(place.hand, place.way, TICK_PAST), across, TICK_APART * sign);
    const to = under(ahead(from, place.way, TICK_LONG), place.top);
    painter.lineStyle(2.4, IRON, fade);
    painter.lineBetween(from.x, from.y, to.x, to.y);
    painter.lineStyle(1.1, STEEL, fade);
    painter.lineBetween(from.x, from.y, to.x, to.y);
  }
  const lit = frame.reducedMotion ? 1 : 1 - clamp01((age - SPARK_HOLD) / SPARK_FADE);
  if (lit > 0) {
    star(painter, place.hand, PIN_SPARK + 1, IRON, lit * 0.9, 6);
    paintSpark(painter, place.hand, PIN_SPARK, lit);
  }
}

/**
 * The daze: three stars in the cue's own yellow, iron-rimmed, thrown from
 * `from` up over `hit`'s head in the handover's 400 ms, never over `top`;
 * still, they stand halfway. Board B's, and board N's off the tear (#5656).
 */
export function daze(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  top: number,
  from: Point,
): void {
  const age = ageOf(frame);
  if (!frame.reducedMotion && age >= HANDOVER_SECONDS) {
    return;
  }
  const t = frame.reducedMotion ? 0.5 : clamp01(age / HANDOVER_SECONDS);
  const alpha = frame.reducedMotion ? 1 : 1 - t * t;
  const head = { x: hit.at.x, y: hit.at.y - hit.tall };
  for (const [index, offset] of DAZE_SPREAD.entries()) {
    const to = { x: head.x + offset, y: head.y - (index === 1 ? 2 : 0) };
    const k = easeOut(clamp01(t * 1.25 - index * 0.1));
    const at = under(
      { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k },
      top + DAZE_STAR + 1,
    );
    star(painter, at, DAZE_STAR + 0.9, IRON, alpha, 4);
    star(painter, at, DAZE_STAR, SPARK_COLOUR, alpha, 4);
  }
}

/** The second bite: a steel four-point star out the far side, iron-rimmed, two sparks on along the flight. */
function bite(painter: SignaturePainter, frame: ImpactFrame, place: Landing): void {
  const age = ageOf(frame);
  const fade = fadeOf(frame, age);
  const out = under(
    ahead(place.middle, place.way, place.radius + PIERCE_PAST),
    place.top + BITE_STAR + 1,
  );
  star(painter, out, BITE_STAR + 1.1, IRON, fade, 4);
  star(painter, out, BITE_STAR, STEEL, fade, 4);
  const t = frame.reducedMotion ? 0.5 : clamp01(age / HANDOVER_SECONDS);
  if (t >= 1) {
    return;
  }
  for (const spread of BITE_SPARKS) {
    const cos = Math.cos(spread);
    const sin = Math.sin(spread);
    const dir = {
      x: place.way.x * cos - place.way.y * sin,
      y: place.way.x * sin + place.way.y * cos,
    };
    const reach = BITE_REACH * easeOut(t);
    const from = under(ahead(out, dir, BITE_STAR * 0.6 + reach * 0.4), place.top);
    const to = under(ahead(out, dir, BITE_STAR * 0.6 + 2 + reach), place.top);
    painter.lineStyle(1.3, STEEL_EDGE, 1 - t);
    painter.lineBetween(from.x, from.y, to.x, to.y);
  }
}

/** A pin's box: its body, the shaft standing out of the hand on the rim, and the bite past it. */
export function pinBounds(x: number, y: number, radius: number): Box {
  const reach = radius + THROUGH + SHAFT_SHOWING + VANE_LONG + VANE_SPLAY + 2;
  const strike = strikeBounds(x, y, radius);
  return {
    left: Math.min(strike.left, x - reach),
    top: strike.top,
    right: Math.max(strike.right, x + reach),
    bottom: Math.max(strike.bottom, y + reach),
  };
}

/** An interrupting shot's land: the pin on a cut, board A's strike without one, and the payoffs. */
function land(shot: Shot): ImpactArt {
  const { arrow } = shot;
  const life = (): number => STRIKE_SECONDS;
  return {
    life,
    paintGround(painter, frame) {
      const hit = struck(frame);
      if (hit !== undefined && hit.damage >= 1 && frame.age < life()) {
        strikeGround(painter, frame, hit, arrow);
      }
    },
    paintAir(painter, frame) {
      const hit = struck(frame);
      if (hit === undefined || frame.age >= life()) {
        return;
      }
      const chest = landing(frame, hit, arrow, CHEST_AT);
      let from = chest.entry;
      if (hit.interrupted) {
        const place = pinned(frame, hit, arrow);
        pin(painter, frame, place);
        from = place.hand;
        if (shot.bite && hit.damage >= 2) {
          bite(painter, frame, chest);
        }
      } else {
        strikeAir(painter, frame, hit, arrow);
      }
      if (hit.applied.includes("dazed")) {
        daze(painter, frame, hit, chest.top, from);
      }
    },
    bounds: pinBounds,
  };
}

function shotSignature(shot: Shot): SkillSignature {
  return capped({ projectile: flight(shot.arrow), impact: land(shot) });
}

const PLAIN_SHOT = { bite: false } as const;

/**
 * Disrupting Accuracy's cast: a six-point steel spark at the bow hand, the
 * fletch's green at its heart, growing from 3 to 7 px with the cast, gone as
 * the cast lets go or stops. At full size under reduced motion. The
 * preparations' take (#5516) is the same spark with a head in its heart.
 */
export const READIED_SPARK: CastArt = readiedSpark();

// --- The eight --------------------------------------------------------------------

/** Broad Head Arrow: gold; the pin on a spellcaster, the daze on every hit; no push. */
export const BROAD_HEAD_ARROW = shotSignature({
  ...PLAIN_SHOT,
  arrow: { ...PLAIN, id: "ranger.broad-head-arrow", elite: true },
});
/** Punishing Shot: gold; the pin, and board A's push at 1 cut or not. */
export const PUNISHING_SHOT = shotSignature({
  ...PLAIN_SHOT,
  arrow: { ...PLAIN, id: "ranger.punishing-shot", elite: true, push: 1 },
});
/** Savage Shot: the plain pin, the board's baseline; its bonus is unseen, so no push. */
export const SAVAGE_SHOT = shotSignature({
  ...PLAIN_SHOT,
  arrow: { ...PLAIN, id: "ranger.savage-shot" },
});
/** Concussion Shot: the pin and the daze on a cut spell; else the strike at 0.85, no weapon roll. */
export const CONCUSSION_SHOT = shotSignature({
  ...PLAIN_SHOT,
  arrow: { ...PLAIN, id: "ranger.concussion-shot", small: true },
});
/** Disrupting Shot: the pin, and the second bite when its bonus counted. */
export const DISRUPTING_SHOT = shotSignature({
  arrow: { ...PLAIN, id: "ranger.disrupting-shot" },
  bite: true,
});
/** Distracting Shot: Savage's twin; the disable is the lock layer's pane. */
export const DISTRACTING_SHOT = shotSignature({
  ...PLAIN_SHOT,
  arrow: { ...PLAIN, id: "ranger.distracting-shot" },
});
/** Magebane Shot: gold; the pin, through a stance's ring with no tell. */
export const MAGEBANE_SHOT = shotSignature({
  ...PLAIN_SHOT,
  arrow: { ...PLAIN, id: "ranger.magebane-shot", elite: true },
});
/**
 * Disrupting Accuracy: the readied spark for its cast; the pin from its
 * rider's own entry, on a cut, with no smear (the arrow was a plain shot).
 */
export const DISRUPTING_ACCURACY = capped({
  cast: READIED_SPARK,
  impact: land({ ...PLAIN_SHOT, arrow: { ...PLAIN, id: "ranger.disrupting-accuracy" } }),
});

export const STEEL_INTERRUPTS_SIGNATURES: SignatureTable = {
  // Marksmanship, the interrupts (#5488).
  "ranger.broad-head-arrow": BROAD_HEAD_ARROW,
  "ranger.punishing-shot": PUNISHING_SHOT,
  "ranger.savage-shot": SAVAGE_SHOT,
  "ranger.concussion-shot": CONCUSSION_SHOT,
  "ranger.disrupting-shot": DISRUPTING_SHOT,
  "ranger.disrupting-accuracy": DISRUPTING_ACCURACY,
  "ranger.distracting-shot": DISTRACTING_SHOT,
  "ranger.magebane-shot": MAGEBANE_SHOT,
};
