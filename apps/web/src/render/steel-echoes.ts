/**
 * The Steel echoes (#5937), after `docs/art/5273-steel-echoes-study.md`:
 * Paragon board E, Leadership, the leader's word. A chant is sung as
 * Command's are (`steel-chants.ts`): the held word, the pair, the double
 * spine and the break are theirs, unchanged.
 *
 * The three chants (slice 1E1):
 *
 * - **The crest** (worn): Leadership's shape on the anthem plate, a filled
 *   iron spearhead where Command cuts its strike in strokes. One glyph,
 *   three states: bare for Anthem of Fury, hot-tipped for Anthem of Flame,
 *   between two posts for Defensive Anthem. One plate a body, shared with
 *   every shout (`RALLY`).
 * - **The break**: the bearer's attack skill spends Anthem of Flame and
 *   Defensive Anthem. Anthem of Fury is spent by the next attack skill, in a
 *   message under its own skill id, which breaks the plate and sings nothing: the
 *   pair is the cast's alone.
 *
 * The elites, Defensive Anthem and Anthem of Fury, add A's hairline to the
 * word, the pair and the plate.
 *
 * The six echoes (slice 1E2, #5938), the far word that stays:
 *
 * - **The held arc and the call** (cast, and a gift landing on an ally):
 *   Command's, unchanged. An echo on the singer calls nobody.
 * - **The echo arc** (worn): a short gold-spined steel arc off the rim,
 *   astern on the spear side, across from the refrain's edge. Cut open for a
 *   rhythm on the singer, closed for a gift; an ember at one tip for Burning
 *   Refrain, at both for Blazing Finale; half again as long for Enduring
 *   Harmony. One arc a body, the first echo by id.
 * - **What the arc does**: a bright run along it on a renewal. Hasty
 *   Refrain's outer edge is lit while the body moves; Soldier's Fury is lit
 *   while a chant or shout is worn and dim otherwise.
 * - **The ember** (the fire): a small hot dot on the ground under each foe
 *   Blazing Finale or Burning Refrain set alight. The message names no
 *   bearer, so nothing is drawn on one.
 *
 * Motivation's four echoes (#5983, `steel-finales.ts`) wear the arc closed,
 * with their own chants' bead in its middle.
 *
 * Nothing here says the Burning, the block, the adrenaline, the speed or the
 * armor: the first two have their own cues, the others no field.
 */

import { findStatusDefinition } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { GOLD } from "./fire-signatures.js";
import { GROUND_ART_LOOK } from "./ground-effect-look.js";
import { capped, clamp01, none } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { chantPair, heldWord, PULSE_HALF, PULSE_WIDE, pulseOf } from "./steel-chants.js";
import { commandCall, SPINE, wornWord } from "./steel-commands.js";
import { BREAK_FADE, BREAK_SECONDS, paintBead, paintBeadRun, swellOf } from "./steel-shouts.js";
import { arc, on, UP, wrap } from "./steel-signets.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD, IRON, SPARK, STEEL, stroke } from "./steel-vocab.js";

// --- The echo arc -------------------------------------------------------------------------

/** What a worn echo is: a rhythm of the singer's own, one of the four gifts, or Motivation's (#5983). */
type EchoKind = "rhythm" | "finale" | "brand" | "harmony" | "haste" | "bead";

/** The echoes by status id, sorted: the first one worn owns the body's one arc. */
export const ECHOES: ReadonlyMap<string, EchoKind> = new Map<string, EchoKind>([
  ["aggressive-refrain", "rhythm"],
  ["blazing-finale", "finale"],
  ["burning-refrain", "brand"],
  ["enduring-harmony", "harmony"],
  ["energizing-finale", "bead"],
  ["finale-of-restoration", "bead"],
  ["hasty-refrain", "haste"],
  ["mending-refrain", "bead"],
  ["purifying-finale", "bead"],
  ["soldiers-fury", "rhythm"],
]);

/** The arc's middle: rad off the facing to the spear side, and out from the body's edge, u. */
export const ARC_ASTERN = 2.2;
export const ARC_OUT = 4.8;
/** How far each side of the rim's top its middle keeps, for the health bar, rad. */
export const ARC_TOP_FREE = 0.6;
/** Its half-span, rad, how much longer Enduring Harmony's is, and a rhythm's half-cut, rad. */
export const ARC_SPAN = 0.34;
export const HARMONY_LONGER = 1.5;
export const ARC_CUT = 0.1;
const ARC_IRON = 3.4;
const ARC_STEEL = 2.2;
/** How far the steel, and the gold along it, stop short of the iron's ends, rad. */
const STEEL_IN = 0.02;
const LINE_IN = 0.05;
/** The hairline and the moving edge: how far out from the arc's middle, and how wide, u. */
const HAIR_OUT = 2.4;
const HAIR_WIDE = 0.5;
const MOVING_OUT = 1.4;
const MOVING_WIDE = 0.9;
/** An ember on the arc: how far in from the tip, rad, its radius, u, and its core's share. */
const DOT_IN = 0.06;
const DOT = 1.2;
const DOT_CORE = 0.45;
/** Soldier's Fury's alpha with no chant or shout on its bearer. */
export const FURY_DIM = 0.5;

/** The fire's two tones: the pool's own and the hot core's. */
const EMBER_GLOW = GROUND_ART_LOOK.fire.pool;
const EMBER_CORE = GOLD;

/** Where the arc sits for a body facing `facing`, rad: astern on the spear side, slid the nearer way off the top. */
export function echoAngle(facing: Point): number {
  const a = Math.atan2(facing.y, facing.x) + ARC_ASTERN;
  const off = wrap(a - UP);
  if (Math.abs(off) >= ARC_TOP_FREE) {
    return a;
  }
  return UP + (off < 0 ? -ARC_TOP_FREE : ARC_TOP_FREE);
}

/** Whether `frame`'s echo has the body's one arc. */
function ownsArc({ statusId, worn }: OnBodyFrame): boolean {
  for (const id of ECHOES.keys()) {
    if (worn.includes(id)) {
      return id === statusId;
    }
  }
  return false;
}

/** Whether a chant or a shout is on the body: what Soldier's Fury needs. */
function hearsWord({ worn }: OnBodyFrame): boolean {
  return worn.some((id) => {
    const category = findStatusDefinition(id)?.category;
    return category === "chant" || category === "shout";
  });
}

/** `frame`'s arc at `alpha`, with `pulse` the bright run along it: the whole line, still, under reduced motion; `emptied`, one whose bead has gone. */
function paintArc(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  kind: EchoKind,
  pulse: number | undefined,
  alpha: number,
  emptied = false,
): void {
  const fury = frame.statusId === "soldiers-fury";
  const lit = fury && hearsWord(frame);
  const shown = fury && !lit ? alpha * FURY_DIM : alpha;
  const r = frame.radius + ARC_OUT;
  const a = echoAngle(frame.facing);
  const span = ARC_SPAN * (kind === "harmony" ? HARMONY_LONGER : 1);
  const lo = a - span;
  const hi = a + span;
  const run = (from: number, to: number, out = 0): Point[] => arc(frame.at, r + out, from, to);
  const pieces: readonly (readonly [number, number])[] =
    kind === "rhythm"
      ? [
          [lo, a - ARC_CUT],
          [a + ARC_CUT, hi],
        ]
      : [[lo, hi]];
  for (const [from, to] of pieces) {
    stroke(painter, run(from, to), ARC_IRON, IRON, shown);
    stroke(painter, run(from + STEEL_IN, to - STEEL_IN), ARC_STEEL, STEEL, shown);
  }
  const first = lo + LINE_IN;
  const last = hi - LINE_IN;
  stroke(painter, run(first, last), SPINE, lit ? SPARK : PARAGON_GOLD, shown);
  if (fury) {
    stroke(painter, run(first, last, HAIR_OUT), HAIR_WIDE, ELITE_GOLD, shown);
  }
  if (kind === "haste" && frame.moving !== undefined) {
    stroke(painter, run(lo, hi, MOVING_OUT), MOVING_WIDE, SPARK, shown);
  }
  const tips =
    kind === "finale" ? [lo + DOT_IN, hi - DOT_IN] : kind === "brand" ? [lo + DOT_IN] : [];
  for (const tip of tips) {
    const { x, y } = on(frame.at, r, tip);
    painter.fillStyle(EMBER_GLOW, shown);
    painter.fillCircle(x, y, DOT);
    painter.fillStyle(EMBER_CORE, shown);
    painter.fillCircle(x, y, DOT * DOT_CORE);
  }
  if (pulse !== undefined) {
    const at = (q: number): number => first + (last - first) * clamp01(q);
    const bright = frame.reducedMotion
      ? run(first, last)
      : run(at(pulse - PULSE_HALF), at(pulse + PULSE_HALF));
    stroke(painter, bright, PULSE_WIDE, SPARK, shown);
  }
  if (kind === "bead" && !emptied) {
    // Mending Refrain pays all the while, as Song of Power does.
    const swell = frame.statusId === "mending-refrain" ? swellOf(frame) : 1;
    paintBead(painter, on(frame.at, r, a), shown, swell);
  }
}

/** Whether the end `frame` takes the arc's bead (#5983): the finale's own last fire, which names it. */
function beadTaken({ statusId, spentBy }: OnBodyFrame, kind: EchoKind): boolean {
  return kind === "bead" && spentBy === `paragon.${statusId}`;
}

/** A worn echo of `kind`: the arc while it owns the body's, its pulse, and its end: the bead taken, or the fade. */
export function echoArc(kind: EchoKind): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      if (ownsArc(frame)) {
        paintArc(painter, frame, kind, pulseOf(frame), 1);
      }
    },
    bounds(x, y, _tall, radius) {
      const reach = radius + ARC_OUT + HAIR_OUT + HAIR_WIDE;
      return { left: x - reach, top: y - reach, right: x + reach, bottom: y + reach };
    },
    end: {
      seconds: FADE_SECONDS,
      paint(painter, frame, t) {
        if (frame.reducedMotion || !ownsArc(frame)) {
          return;
        }
        if (beadTaken(frame, kind)) {
          const k = (t * FADE_SECONDS) / BREAK_SECONDS;
          if (k <= 1) {
            paintArc(painter, frame, kind, undefined, 1 - k * BREAK_FADE, true);
            paintBeadRun(painter, frame.at, frame.radius + ARC_OUT, echoAngle(frame.facing), k, 1);
          }
          return;
        }
        paintArc(painter, frame, kind, undefined, 1 - t);
      },
    },
  };
}

// --- The ember ----------------------------------------------------------------------------

/** How long the ember lasts, s, and how far below a foe's middle it lies, u: clear of the body and its rings. */
export const EMBER_SECONDS = 0.3;
export const EMBER_DOWN = ACTOR_RADIUS + 8;
/** Its radius, u, and how far it spreads as it dies. */
export const EMBER_RADIUS = 2.6;
const EMBER_GROW = 1.6;
/** How much of itself it loses by its end, its halo's alpha, and its two inner discs' shares. */
const EMBER_LOSS = 0.85;
const EMBER_HALO = 0.55;
const EMBER_BODY = 0.55;
const EMBER_HEART = 0.25;

/** The ember under the feet of each foe `frame`'s fire caught: at its first size, still, under reduced motion. */
function paintEmbers(painter: SignaturePainter, frame: ImpactFrame): void {
  if (frame.age > EMBER_SECONDS) {
    return;
  }
  const k = frame.reducedMotion ? 0 : clamp01(frame.age / EMBER_SECONDS);
  const r = EMBER_RADIUS + EMBER_GROW * k;
  const alpha = 1 - EMBER_LOSS * k;
  for (const { at, burned } of frame.hits) {
    if (!burned) {
      continue;
    }
    const y = at.y + EMBER_DOWN;
    painter.fillStyle(EMBER_GLOW, alpha * EMBER_HALO);
    painter.fillCircle(at.x, y, r);
    painter.fillStyle(EMBER_GLOW, alpha);
    painter.fillCircle(at.x, y, r * EMBER_BODY);
    painter.fillStyle(EMBER_CORE, alpha);
    painter.fillCircle(at.x, y, r * EMBER_HEART);
  }
}

/** A gift that sets foes alight, under `castStatus`: the call on its cast, the embers on each fire, whose message has its id too. */
function callAndEmbers(castStatus: string): ImpactArt {
  const call = commandCall(castStatus);
  return {
    ...call,
    takes: (strike) => call.takes?.(strike) !== false || strike.hits.some((hit) => hit.burned),
    paintGround(painter, frame) {
      call.paintGround(painter, frame);
      paintEmbers(painter, frame);
    },
    hitBounds(at) {
      const reach = EMBER_RADIUS + EMBER_GROW;
      const y = at.y + EMBER_DOWN;
      return { left: at.x - reach, top: y - reach, right: at.x + reach, bottom: y + reach };
    },
  };
}

export const STEEL_ECHOES_SIGNATURES: SignatureTable = {
  "paragon.anthem-of-flame": capped({
    cast: heldWord(2, false),
    impact: chantPair(false),
    onBody: wornWord("hot", { breaks: true, sung: true }),
  }),
  "paragon.defensive-anthem": capped({
    cast: heldWord(2, true),
    impact: chantPair(true),
    onBody: wornWord("walled", { elite: true, breaks: true, sung: true }),
  }),
  "paragon.anthem-of-fury": capped({
    cast: heldWord(2, true),
    impact: chantPair(true, "anthem-of-fury"),
    onBody: wornWord("bare", {
      elite: true,
      sung: true,
      firedAs: "paragon.anthem-of-fury",
    }),
  }),
  // The echoes (1E2, #5938): the two on the singer call nobody.
  "paragon.aggressive-refrain": { cast: heldWord(1, false), onBody: echoArc("rhythm") },
  "paragon.soldiers-fury": { cast: heldWord(1, true), onBody: echoArc("rhythm") },
  "paragon.blazing-finale": capped({
    cast: heldWord(1, false),
    impact: callAndEmbers("blazing-finale"),
    onBody: echoArc("finale"),
  }),
  "paragon.burning-refrain": capped({
    cast: heldWord(1, false),
    impact: callAndEmbers("burning-refrain"),
    onBody: echoArc("brand"),
  }),
  "paragon.enduring-harmony": capped({
    cast: heldWord(1, false),
    impact: commandCall(),
    onBody: echoArc("harmony"),
  }),
  "paragon.hasty-refrain": capped({
    cast: heldWord(1, false),
    impact: commandCall(),
    onBody: echoArc("haste"),
  }),
};
