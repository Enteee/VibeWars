/**
 * The Steel remedies (1I1, #5989), after
 * `docs/art/5273-steel-remedies-study.md`: Paragon board I, the skills of no
 * attribute, work done with an edge. The held word and the pair are Command's
 * (`steel-chants.ts`), and the cup and the bead taken Motivation's
 * (`steel-motivation.ts`), all unchanged: a chant that waits for its bearer
 * wears the cup, whatever its attribute.
 *
 * The two chants:
 *
 * - **The cut link** (Hexbreaker Aria, a hex lost): a gold-lined steel stroke
 *   level across the body through a dark ring at the chest, whose halves part.
 *   A condition is wiped off down the body; a hex holds it, so it is cut
 *   across. The bead goes in beside it, and alone when there was no hex.
 * - **The bead alone** (Song of Concentration): it goes in as the ally's next
 *   skill begins, and nothing follows.
 */

import type { Box } from "./graphics-cull.js";
import { clamp01 } from "./signature-kit.js";
import type { Point, SignaturePainter, SignatureTable } from "./skill-signatures.js";
import { chantPair } from "./steel-chants.js";
import { type Answer, keptWord, songAnd, TALLEST } from "./steel-motivation.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { chestAt, IRON, STEEL, STEEL_EDGE, stroke } from "./steel-vocab.js";

// --- The cut link -------------------------------------------------------------------------

/** The ring's radius, how far apart its halves stand whole, and how far each then parts, u. */
export const LINK = 4.6;
const LINK_GAP = 0.4;
export const PART = 5;
/** The stroke's half-length, u. */
export const CUT = 11;
/** The widths, u: a half's steel edge and its iron, then the stroke's three. */
const LINK_STEEL = 3.6;
const LINK_IRON = 2.4;
const CUT_IRON = 4;
const CUT_STEEL = 2.6;
export const CUT_LINE = 1;
/** When, 0..1 of its life, the stroke is across and the halves begin to part. */
const CUT_ACROSS = 1 / 3;
/** The stroke's tail: how fast it follows, in lives, and how far behind. */
const TAIL_RUN = 1.5;
const TAIL_BEHIND = 0.7;
/** How much of it goes out as the halves part. */
const CUT_FADE = 0.7;
/** The frame reduced motion holds: the stroke all but whole, the halves parting. */
const CUT_STILL = 0.55;
const HALF_STEPS = 8;

/** The cut link on a body whose chest is at `c`, `k` 0..1 through its life. The screen's, not the facing's, as the wipe. */
function paintCut(painter: SignaturePainter, c: Point, k: number): void {
  const part = clamp01((k - CUT_ACROSS) / (1 - CUT_ACROSS));
  const alpha = 1 - part * CUT_FADE;
  for (const way of [-1, 1]) {
    const y = c.y + way * (LINK_GAP + PART * part);
    const half = Array.from({ length: HALF_STEPS + 1 }, (_, index) => {
      const q = (index / HALF_STEPS) * Math.PI;
      return { x: c.x + Math.cos(q) * LINK, y: y + way * Math.sin(q) * LINK };
    });
    stroke(painter, half, LINK_STEEL, STEEL, alpha);
    stroke(painter, half, LINK_IRON, IRON, alpha);
  }
  const line = [
    { x: c.x - CUT + 2 * CUT * Math.max(0, k * TAIL_RUN - TAIL_BEHIND), y: c.y },
    { x: c.x - CUT + 2 * CUT * Math.min(1, k / CUT_ACROSS), y: c.y },
  ];
  stroke(painter, line, CUT_IRON, IRON, alpha);
  stroke(painter, line, CUT_STEEL, STEEL_EDGE, alpha);
  stroke(painter, line, CUT_LINE, PARAGON_GOLD, alpha);
}

/** What the cut paints round a body with its feet at `x`, `y`, whatever its height. */
function cutBounds({ x, y }: Point): Box {
  const wide = CUT + CUT_IRON / 2;
  const high = LINK_GAP + PART + LINK + LINK_STEEL / 2;
  return {
    left: x - wide,
    top: chestAt({ x, y }, TALLEST).y - high,
    right: x + wide,
    bottom: y + high,
  };
}

/** The cut link, across each body a hex was taken off. */
const CUT_ANSWER: Answer = {
  paid: ({ hits }) => hits.some((hit) => hit.removedHexes >= 1),
  life: () => FADE_SECONDS,
  paintAir(painter, { age, hits, reducedMotion }) {
    if (age > FADE_SECONDS) {
      return;
    }
    const k = reducedMotion ? CUT_STILL : clamp01(age / FADE_SECONDS);
    for (const hit of hits) {
      if (hit.removedHexes >= 1) {
        paintCut(painter, chestAt(hit.at, hit.tall), k);
      }
    }
  },
  hitBounds: cutBounds,
  removalHits: true,
};

export const STEEL_REMEDIES_SIGNATURES: SignatureTable = {
  // 1I1, #5989, the two chants.
  "paragon.hexbreaker-aria": keptWord(
    "hexbreaker-aria",
    songAnd("hexbreaker-aria", false, CUT_ANSWER),
  ),
  "paragon.song-of-concentration": keptWord(
    "song-of-concentration",
    chantPair(false, "song-of-concentration"),
  ),
};
