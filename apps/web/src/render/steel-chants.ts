/**
 * The Steel chants (#5923), after `docs/art/5273-steel-chants-study.md`:
 * Paragon board D, Command, the word sung on. The one idea: a shout is one
 * word, a chant is doubled. What the commands (`steel-commands.ts`) draw
 * once, an anthem draws twice.
 *
 * The five anthems (slice 1D1):
 *
 * - **The held word** (the cast): a short gold-spined arc on the ground
 *   before the singer, where the bark will leave from. It grows with the
 *   cast; the second stands behind it over the last third.
 * - **The pair** (the word lands): the order bark on the renderer's ring,
 *   and the same bark behind it, nearer the singer and fainter.
 * - **The anthem plate** (worn): the command plate with the strike shape
 *   and two gold lines for one; which anthem is the status icon's to say.
 *   One plate a body, shared with every shout (`RALLY`).
 * - **The break**: both lines snapped, when the bearer's attack skill spent
 *   the anthem that owned the plate. Anthem of Guidance is spent as the
 *   attack skill starts, in a message under its own skill id, which breaks
 *   the plate and sings nothing: the pair is the cast's alone.
 *
 * The elites, Crippling Anthem and Anthem of Guidance, add A's hairline to
 * all three.
 *
 * Nothing here says the Weakness, the Crippled, the interrupt, Envy's bonus
 * or "cannot be blocked": the first three have their own cues, the last two
 * no field.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { capped, none } from "./signature-kit.js";
import type {
  CastArt,
  ImpactArt,
  ImpactFrame,
  OnBodyArt,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { command, GOLD_SPINE, SPINE } from "./steel-commands.js";
import {
  arc,
  bark,
  type BarkColours,
  barkWay,
  paintBark,
  ringAge,
  ringOf,
} from "./steel-signets.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { ELITE_GOLD, IRON, STEEL, STEEL_EDGE, stroke } from "./steel-vocab.js";

/** The anthems' status ids, sorted as `worn` is. */
export const ANTHEM_IDS = [
  "anthem-of-disruption",
  "anthem-of-envy",
  "anthem-of-guidance",
  "anthem-of-weariness",
  "crippling-anthem",
] as const;
export type AnthemId = (typeof ANTHEM_IDS)[number];

const ELITES: ReadonlySet<AnthemId> = new Set(["anthem-of-guidance", "crippling-anthem"]);

// --- The held word ------------------------------------------------------------------------

/** Where the near and the far word are held, out from the singer's middle, u. */
export const HELD_NEAR = ACTOR_RADIUS + 5.8;
export const HELD_FAR = ACTOR_RADIUS + 2.6;
/** A word's full half-span, and the fleck the near one grows from, rad. */
const HELD_SPAN = 0.36;
const HELD_FLECK = 0.08;
/** The cast's progress when the second word starts. */
export const SECOND_AT = 2 / 3;
const HELD_IRON = 3.4;
const HELD_STEEL = 2.2;
/** The hairline's place, out from the word's middle, and its width, u. */
const HELD_HAIR_AT = 1.2;
const HELD_HAIR = 0.5;
const HELD_STEPS = 6;

/** One held word `r` out toward `a`: iron, steel, the spine, and an elite's hairline. */
function paintWord(
  painter: SignaturePainter,
  c: Point,
  a: number,
  r: number,
  span: number,
  elite: boolean,
): void {
  const run = (radius: number, share: number): Point[] =>
    arc(c, radius, a - span * share, a + span * share, HELD_STEPS);
  stroke(painter, run(r, 1), HELD_IRON, IRON, 1);
  stroke(painter, run(r, 0.95), HELD_STEEL, STEEL, 1);
  stroke(painter, run(r, 0.85), SPINE, PARAGON_GOLD, 1);
  if (elite) {
    stroke(painter, run(r + HELD_HAIR_AT, 0.85), HELD_HAIR, ELITE_GOLD, 1);
  }
}

/**
 * The held word: the near one grows from a fleck with the cast's progress,
 * and with `arcs` 2 the far one stands behind it over the last third. Under
 * reduced motion both stand full from the first frame. A cast let go or
 * stopped holds nothing.
 */
export function heldWord(arcs: 1 | 2, elite: boolean): CastArt {
  return {
    paintGround(painter, { beat, facing, feet, reducedMotion }) {
      if (beat.phase !== "casting") {
        return;
      }
      const t = reducedMotion ? 1 : beat.progress;
      const a = Math.atan2(facing.y, facing.x);
      const second = (t - SECOND_AT) / (1 - SECOND_AT);
      if (arcs === 2 && second > 0) {
        paintWord(painter, feet, a, HELD_FAR, HELD_SPAN * second, false);
      }
      paintWord(painter, feet, a, HELD_NEAR, HELD_FLECK + (HELD_SPAN - HELD_FLECK) * t, elite);
    },
    paintAir: none,
  };
}

// --- The pair -----------------------------------------------------------------------------

/** How far behind the near bark the far one rides, u, and its share of the near one's alpha. */
export const PAIR_BEHIND = 10;
export const PAIR_FADE = 0.75;

/**
 * The pair: the order bark, and the same bark `PAIR_BEHIND` nearer the
 * singer once the ring has left it room. With `castStatus`, only when its
 * status was just put on the singer: its spend runs under its own id too,
 * and that message it declines (#5921).
 */
export function chantPair(elite: boolean, castStatus?: string): ImpactArt {
  const near = bark("order", elite, GOLD_SPINE);
  const colours: BarkColours = {
    fill: STEEL,
    outline: IRON,
    lit: STEEL_EDGE,
    spine: GOLD_SPINE,
    ...(elite ? { inner: ELITE_GOLD } : {}),
  };
  const pair: ImpactArt = {
    ...near,
    paintGround(painter, frame) {
      const from = frame.shoutedFrom;
      const way = barkWay("order", frame);
      const ring = from === undefined ? undefined : ringOf(frame, from.radius);
      if (from === undefined || way === undefined || ring === undefined) {
        return;
      }
      const behind = ring.radius - PAIR_BEHIND;
      if (behind >= from.radius) {
        const a = Math.atan2(way.y, way.x);
        paintBark(painter, from.at, behind, a, ringAge(frame), ring.alpha * PAIR_FADE, colours);
      }
      near.paintGround(painter, frame);
    },
  };
  if (castStatus === undefined) {
    return pair;
  }
  const isCast = (strike: Pick<ImpactFrame, "casterApplied">): boolean =>
    strike.casterApplied.includes(castStatus);
  return {
    ...pair,
    takes: isCast,
    paintGround(painter, frame) {
      if (isCast(frame)) {
        pair.paintGround(painter, frame);
      }
    },
  };
}

// --- The anthem plate ---------------------------------------------------------------------

/** The anthem plate: the command's strike plate with the double spine, broken by the attack skill that spends it. */
function anthemPlate(id: AnthemId): OnBodyArt {
  return command("strike", {
    elite: ELITES.has(id),
    breaks: true,
    sung: true,
    ...(id === "anthem-of-guidance" ? { firedAs: `paragon.${id}` } : {}),
  });
}

function anthem(id: AnthemId): SkillSignature {
  const elite = ELITES.has(id);
  return capped({
    cast: heldWord(2, elite),
    impact: chantPair(elite, id === "anthem-of-guidance" ? id : undefined),
    onBody: anthemPlate(id),
  });
}

export const STEEL_CHANTS_SIGNATURES: SignatureTable = {
  "paragon.anthem-of-weariness": anthem("anthem-of-weariness"),
  "paragon.anthem-of-disruption": anthem("anthem-of-disruption"),
  "paragon.anthem-of-envy": anthem("anthem-of-envy"),
  "paragon.crippling-anthem": anthem("crippling-anthem"),
  "paragon.anthem-of-guidance": anthem("anthem-of-guidance"),
};
