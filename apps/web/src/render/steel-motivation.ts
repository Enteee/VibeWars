/**
 * The Steel motivation (1G1, #5974; 1G2, #5975; 1G3, #5976), after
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
 * The Zeals and Energizing Chorus (slice 1G2), the cup and its bead the same:
 *
 * - **The glint**: board A's blue star at the hand of the ally who answered and
 *   its two motes to the chest, for the Energy it got. At full Energy there is
 *   none, and the bead still goes in.
 * - **Energizing Chorus** pays by a cheaper word, not by Energy: its bead goes
 *   in as that word begins, and nothing follows.
 *
 * The Purifications and Song of Power (slice 1G3), the cup the same:
 *
 * - **The wipe**: a gold-lined steel stroke down the body and a dark chip pushed
 *   off its foot, for each condition taken. Song of Purification answers five
 *   skills and keeps its one bead until the fifth.
 * - **The swell** (Song of Power): the bead breathes while worn, because this
 *   chant pays all the while. Nothing was kept, so its end is the plain fade.
 *
 * The elites, Song of Restoration and Song of Purification, add A's hairline to
 * the word, the pair and the plate. No amount is drawn: the heal is in the number.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { SignatureStrike } from "./combat-feedback.js";
import type { Box } from "./graphics-cull.js";
import { capped, clamp01 } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { handBounds, TRIGGER_GLINT } from "./steel-blows.js";
import { chantPair, heldWord } from "./steel-chants.js";
import { type Heard, wornWord } from "./steel-commands.js";
import { BREATH, breathAge, breathOf, paintBreath } from "./steel-signets.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { along, chestAt, IRON, STEEL, STEEL_EDGE, step, stroke } from "./steel-vocab.js";

// --- The breath, sung ---------------------------------------------------------------------

/** The gold line down each stroke of the breath: its width, and how far it stops short of the far and near ends, u. */
export const BREATH_LINE = 0.8;
const LINE_FAR_IN = 0.6;
const LINE_NEAR_IN = 0.4;

/** Lion's Comfort's breath at each body healed, all in one beat, with the gold line down each stroke. */
function paintSungBreath(painter: SignaturePainter, frame: ImpactFrame): void {
  if (frame.age > BREATH.life(frame)) {
    return;
  }
  const k = breathAge(frame);
  for (const healed of frame.hits.filter((hit) => hit.healed >= 1)) {
    paintBreath(painter, healed, k);
    for (const { far, near } of breathOf(healed.at, healed.facing, k)) {
      const way = along(far, near);
      const line = [step(far, way, LINE_FAR_IN), step(near, way, -LINE_NEAR_IN)];
      stroke(painter, line, BREATH_LINE, PARAGON_GOLD, 1 - k * 0.4);
    }
  }
}

// --- The wipe -----------------------------------------------------------------------------

/** The stroke's half-length, how far left of the body's middle it runs, and its three widths, u. */
export const WIPE = 8;
export const WIPE_LEFT = 3;
const WIPE_IRON = 4;
const WIPE_STEEL = 2.6;
export const WIPE_LINE = 1;
/** How fast its foot runs down, in lives, and how far behind its head follows. */
const WIPE_RUN = 1.6;
const WIPE_BEHIND = 0.8;
/** When, 0..1 of its life, it begins to go out, and how fast; reduced motion holds it there, whole. */
const WIPE_WHOLE = 0.6;
const WIPE_FADE = 1.5;
/** The chip: how far under the foot it starts, when it is pushed off and how far, u, its corners and its lit edge. */
const CHIP_UNDER = 2.6;
const CHIP_FROM = 0.4;
const CHIP_PUSH = 5;
const CHIP: readonly Point[] = [
  { x: -2.4, y: -1.2 },
  { x: 1.8, y: -1.8 },
  { x: 2.6, y: 0.8 },
  { x: -1, y: 1.9 },
];
const CHIP_EDGE = 0.5;
/** The tallest body the bounds of an answer at the chest hold, u. */
export const TALLEST = 4 * ACTOR_RADIUS;

/** The wipe on a body whose chest is at `c`, `k` 0..1 through its life. The screen's, not the facing's: things fall down. */
function paintWipe(painter: SignaturePainter, c: Point, k: number): void {
  const x = c.x - WIPE_LEFT;
  const foot = c.y - WIPE + 2 * WIPE * Math.min(1, k * WIPE_RUN);
  const head = c.y - WIPE + 2 * WIPE * Math.max(0, k * WIPE_RUN - WIPE_BEHIND);
  const alpha = 1 - Math.max(0, k - WIPE_WHOLE) * WIPE_FADE;
  const line = [
    { x, y: head },
    { x, y: foot },
  ];
  stroke(painter, line, WIPE_IRON, IRON, alpha);
  stroke(painter, line, WIPE_STEEL, STEEL_EDGE, alpha);
  stroke(painter, line, WIPE_LINE, PARAGON_GOLD, alpha);
  const y = foot + CHIP_UNDER + CHIP_PUSH * Math.max(0, k - CHIP_FROM);
  const chip = CHIP.map((p) => ({ x: x + p.x, y: y + p.y }));
  painter.fillStyle(IRON, alpha);
  painter.fillPoints(chip, true);
  painter.lineStyle(CHIP_EDGE, STEEL, alpha);
  painter.strokePoints(chip, true);
}

/** What the wipe paints round a body with its feet at `x`, `y`, whatever its height: the stroke at its chest, and the chip under it. */
export function wipeBounds({ x, y }: Point): Box {
  const wide = WIPE_LEFT + 3;
  return {
    left: x - wide,
    top: chestAt({ x, y }, TALLEST).y - WIPE - WIPE_IRON / 2,
    right: x + wide,
    bottom: y + WIPE + CHIP_UNDER + CHIP_PUSH + 1,
  };
}

// --- The answers --------------------------------------------------------------------------

/** What a word gives back, on its own: the art of the answer, and whether a message pays it. */
export interface Answer extends Omit<ImpactArt, "takes" | "paintGround" | "bounds"> {
  readonly paid: (strike: SignatureStrike) => boolean;
}

/** The breath, sung, at each body healed. */
export const BREATH_ANSWER: Answer = {
  paid: ({ hits }) => hits.some((hit) => hit.healed >= 1),
  life: (frame) => BREATH.life(frame),
  paintAir: paintSungBreath,
  // The answer is at the ally, wherever the singer stands.
  hitBounds: ({ x, y }) => BREATH.bounds(x, y, ACTOR_RADIUS),
};

/** The wipe, down each body a condition was taken off. */
export const WIPE_ANSWER: Answer = {
  paid: ({ hits }) => hits.some((hit) => hit.removed >= 1),
  life: () => FADE_SECONDS,
  paintAir(painter, { age, hits, reducedMotion }) {
    if (age > FADE_SECONDS) {
      return;
    }
    const k = reducedMotion ? WIPE_WHOLE : clamp01(age / FADE_SECONDS);
    for (const hit of hits) {
      if (hit.removed >= 1) {
        paintWipe(painter, chestAt(hit.at, hit.tall), k);
      }
    }
  },
  hitBounds: wipeBounds,
  removalHits: true,
};

/** `landing` as a word is cast, and `answer` as it pays: two messages under one skill id, any other declined. */
export function landingAndAnswer(
  landing: ImpactArt,
  isCast: (strike: Heard) => boolean,
  { paid, ...answer }: Answer,
): ImpactArt {
  return {
    ...landing,
    ...answer,
    takes: (strike) => isCast(strike) || paid(strike),
    life: (frame) => Math.max(landing.life(frame), answer.life(frame)),
    paintAir(painter, frame) {
      if (!isCast(frame)) {
        answer.paintAir(painter, frame);
      }
    },
  };
}

/** The pair as `status` is sung, and `answer` as it is answered. */
export function songAnd(status: string, elite: boolean, answer: Answer): ImpactArt {
  return landingAndAnswer(
    chantPair(elite, status),
    ({ casterApplied }) => casterApplied.includes(status),
    answer,
  );
}

/**
 * The glint at the ally who answered: that message's caster. The cast's own
 * message may hold Energy too, Leadership's, which is not the chant's.
 */
const CHANT_GLINT: Answer = {
  paid: ({ energy }) => energy,
  life: (frame) => TRIGGER_GLINT.life(frame),
  paintAir: (painter, frame) => {
    TRIGGER_GLINT.paintAir(painter, frame);
  },
  casterBounds: handBounds,
  energyOnly: true,
};

// --- The chants ---------------------------------------------------------------------------

/** Whether a use of any skill ended the chant: Song of Restoration's end is in the ally's own skill's message. */
const spentByAny = ({ spentBy }: OnBodyFrame): boolean => spentBy !== null;

/**
 * A chant that keeps a word, by its status id; `taken`, the end that takes its
 * bead: the answer's own, unless told; `swells`, whether the bead does.
 */
export function keptWord(
  status: string,
  impact: ImpactArt,
  {
    elite = false,
    taken,
    swells = false,
  }: { elite?: boolean; taken?: (frame: OnBodyFrame) => boolean; swells?: boolean } = {},
): SkillSignature {
  return capped({
    cast: heldWord(2, elite),
    impact,
    onBody: wornWord("cup", {
      elite,
      sung: true,
      swells,
      taken: taken ?? (({ spentBy }) => spentBy === `paragon.${status}`),
    }),
  });
}

/** A Restoration by its status id: the breath for its answer. */
const restoration = (status: string): SkillSignature =>
  keptWord(status, songAnd(status, false, BREATH_ANSWER));

/** A Zeal by its status id: the glint for its answer. */
const zeal = (status: string): SkillSignature =>
  keptWord(status, songAnd(status, false, CHANT_GLINT));

/** A Purification by its status id: the wipe for its answer. */
const purification = (status: string, elite: boolean): SkillSignature =>
  keptWord(status, songAnd(status, elite, WIPE_ANSWER), { elite });

export const STEEL_MOTIVATION_SIGNATURES: SignatureTable = {
  // 1G1, the Restorations.
  "paragon.song-of-restoration": keptWord(
    "song-of-restoration",
    songAnd("song-of-restoration", true, BREATH_ANSWER),
    { elite: true, taken: spentByAny },
  ),
  "paragon.aria-of-restoration": restoration("aria-of-restoration"),
  "paragon.chorus-of-restoration": restoration("chorus-of-restoration"),
  "paragon.ballad-of-restoration": restoration("ballad-of-restoration"),
  // 1G2, the Zeals, and Energizing Chorus, whose answer is its end alone.
  "paragon.zealous-anthem": zeal("zealous-anthem"),
  "paragon.aria-of-zeal": zeal("aria-of-zeal"),
  "paragon.lyric-of-zeal": zeal("lyric-of-zeal"),
  "paragon.energizing-chorus": keptWord("energizing-chorus", chantPair(false, "energizing-chorus")),
  // 1G3, the Purifications, and Song of Power, which keeps nothing to take.
  "paragon.lyric-of-purification": purification("lyric-of-purification", false),
  "paragon.song-of-purification": purification("song-of-purification", true),
  "paragon.song-of-power": keptWord("song-of-power", chantPair(false, "song-of-power"), {
    taken: () => false,
    swells: true,
  }),
};
