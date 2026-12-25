/**
 * The Steel motivation (1G1, #5974), after
 * `docs/art/5273-steel-motivation-study.md`: Paragon board G, Motivation, a
 * word kept for you. A chant is sung as Command's are (`steel-chants.ts`):
 * the held word, the pair and the double spine are theirs, unchanged.
 *
 * The Restorations (slice 1G1):
 *
 * - **The cup** (worn): Motivation's shape on the chant plate, a filled iron
 *   bowl open outward with one gold bead in it. One glyph for them all, the
 *   singer's too; the status icon names the chant. One plate a body, shared
 *   with every shout (`RALLY`).
 * - **The bead taken**: the ally did what the chant waited for, so the bead
 *   runs from the cup to the chest and the empty plate goes out behind it.
 *   Nothing snaps: Command's break is a word spent on a foe.
 * - **The breath, sung**: Lion's Comfort's breath with a gold line down each
 *   stroke, at the ally whose Health came back. At full Health there is none,
 *   and the bead still goes in.
 * - **The cast test**: an answer comes back under the chant's own skill id.
 *   The pair is the cast's alone, and a message with only the chant's end is
 *   declined.
 *
 * The elite, Song of Restoration, adds A's hairline to the word, the pair and
 * the plate. No amount is drawn: the heal is in the number.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { capped, clamp01 } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  OnBodyFrame,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { chantPair, heldWord } from "./steel-chants.js";
import { wornWord } from "./steel-commands.js";
import { BREATH, breathOf } from "./steel-signets.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { along, step, stroke } from "./steel-vocab.js";

// --- The breath, sung ---------------------------------------------------------------------

/** The gold line down each stroke of the breath: its width, and how far it stops short of the far and near ends, u. */
export const BREATH_LINE = 0.8;
const LINE_FAR_IN = 0.6;
const LINE_NEAR_IN = 0.4;

/** Lion's Comfort's breath at who was healed, with the gold line down each stroke. */
function paintSungBreath(painter: SignaturePainter, frame: ImpactFrame): void {
  const healed = frame.hits.find((hit) => hit.healed >= 1);
  if (healed === undefined || frame.age > BREATH.life(frame)) {
    return;
  }
  BREATH.paintAir(painter, frame);
  const k = frame.reducedMotion ? 0.5 : clamp01(frame.age / FADE_SECONDS);
  for (const { far, near } of breathOf(healed.at, healed.facing, k)) {
    const way = along(far, near);
    const line = [step(far, way, LINE_FAR_IN), step(near, way, -LINE_NEAR_IN)];
    stroke(painter, line, BREATH_LINE, PARAGON_GOLD, 1 - k * 0.4);
  }
}

// --- The Restorations ---------------------------------------------------------------------

/** The pair as `status` is sung, and the breath as its answer heals: two messages under one skill id. */
function songAndBreath(status: string, elite: boolean): ImpactArt {
  const pair = chantPair(elite, status);
  return {
    ...pair,
    takes: (strike) =>
      strike.casterApplied.includes(status) || strike.hits.some((hit) => hit.healed >= 1),
    life: (frame) => Math.max(pair.life(frame), BREATH.life(frame)),
    paintAir: paintSungBreath,
    // The answer is at the ally, wherever the singer stands.
    hitBounds: ({ x, y }) => BREATH.bounds(x, y, ACTOR_RADIUS),
  };
}

/** Whether a use of any skill ended the chant: Song of Restoration's end is in the ally's own skill's message. */
const spentByAny = ({ spentBy }: OnBodyFrame): boolean => spentBy !== null;

/** A Restoration by its status id; `taken`, the end that takes its bead: the answer's own, unless told. */
function restoration(
  status: string,
  { elite = false, taken }: { elite?: boolean; taken?: (frame: OnBodyFrame) => boolean } = {},
): SkillSignature {
  return capped({
    cast: heldWord(2, elite),
    impact: songAndBreath(status, elite),
    onBody: wornWord("cup", {
      elite,
      sung: true,
      taken: taken ?? (({ spentBy }) => spentBy === `paragon.${status}`),
    }),
  });
}

export const STEEL_MOTIVATION_SIGNATURES: SignatureTable = {
  "paragon.song-of-restoration": restoration("song-of-restoration", {
    elite: true,
    taken: spentByAny,
  }),
  "paragon.aria-of-restoration": restoration("aria-of-restoration"),
  "paragon.chorus-of-restoration": restoration("chorus-of-restoration"),
  "paragon.ballad-of-restoration": restoration("ballad-of-restoration"),
};
