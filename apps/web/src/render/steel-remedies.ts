/**
 * The Steel remedies (1I1, #5989; 1I2, #5990), after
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
 *
 * The three signets (1I2), Leadership's clasp on the cast:
 *
 * - **The notches** (Signet of Aggression, adrenaline gained): two short
 *   gold-lined strokes across the spear's shaft under the clasp, the upper
 *   first. Always two, for two strikes; the gain is the weapon's.
 * - **The wipe** (a condition lost): Motivation's, on her for Remedy Signet, on
 *   every cleared body at once for Cautery Signet.
 * - **The hot clasp** (Cautery Signet's price): the clasp still shut, its gold
 *   line gone to flame from the hand up, while her own Burning lands. The
 *   flames on her body are the renderer's.
 *
 * With nothing gained or lost the clasp plays alone.
 */

import { ACTOR_RADIUS } from "./arena-snapshot.js";

import type { Box } from "./graphics-cull.js";
import { FLAME_TIP_COLOUR } from "./ground-effect-look.js";
import { capped, clamp01, none } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { BRAND_FLAME } from "./steel-arrows.js";
import { chantPair } from "./steel-chants.js";
import { CLASP, ELITE_CLASP, paintClasp, type Shaft, shaftOf } from "./steel-leadership.js";
import {
  type Answer,
  keptWord,
  songAnd,
  TALLEST,
  WIPE_ANSWER,
  wipeBounds,
} from "./steel-motivation.js";
import { on } from "./steel-signets.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { chestAt, IRON, star, STEEL, STEEL_EDGE, stroke } from "./steel-vocab.js";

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

// --- On the spear -------------------------------------------------------------------------

/** When, 0..1 of its life, a mark on the spear begins to go out, and how fast. */
const SPEAR_WHOLE = 0.6;
const SPEAR_FADE = 1.8;
/** The frame reduced motion holds: both notches across, the line hot to its top. */
const SPEAR_STILL = 0.5;
/** How far round the caster's hand a mark on its spear may lie, u, wherever the spear points. */
const SPEAR_REACH = 3 * ACTOR_RADIUS;

/** An art on the caster's spear while `pays`: `paint` at `k` 0..1 of its life, at `alpha`. */
function onSpear(
  painter: SignaturePainter,
  { age, reducedMotion, casterWeapon, casterFeet }: ImpactFrame,
  paint: (painter: SignaturePainter, shaft: Shaft, k: number, alpha: number, grip: Point) => void,
): void {
  if (age > FADE_SECONDS || casterWeapon === undefined || casterFeet === undefined) {
    return;
  }
  const k = reducedMotion ? SPEAR_STILL : clamp01(age / FADE_SECONDS);
  const alpha = 1 - Math.max(0, k - SPEAR_WHOLE) * SPEAR_FADE;
  paint(painter, shaftOf(casterWeapon.tip, casterFeet), k, alpha, casterWeapon.grip);
}

/** What a mark on the spear paints round the caster's hand. */
function spearBounds(hand: Point): Box {
  return {
    left: hand.x - SPEAR_REACH,
    top: hand.y - SPEAR_REACH,
    right: hand.x + SPEAR_REACH,
    bottom: hand.y + SPEAR_REACH,
  };
}

/** The notches' places down the shaft from the clasp's middle, their half-length and their three widths, u. */
export const NOTCHES = [8.2, 11.8] as const;
export const NOTCH = 4.4;
const NOTCH_IRON = 3.2;
const NOTCH_STEEL = 2;
export const NOTCH_LINE = 1;
/** How fast a notch opens, in lives; the lower waits for the upper. */
const NOTCH_OPEN = 5;
/** A notch's slope, up toward its outer end, rad. */
const NOTCH_SLOPE = 0.35;

/**
 * Two notches across `shaft`, the upper first, down the line from the clasp to
 * the hand at `grip`: this far from the tip the feet no longer give the shaft.
 */
function paintNotches(
  painter: SignaturePainter,
  { clasp, out }: Shaft,
  k: number,
  alpha: number,
  grip: Point,
): void {
  const up = Math.atan2(clasp.y - grip.y, clasp.x - grip.x);
  const across = up + out * (Math.PI / 2 - NOTCH_SLOPE);
  NOTCHES.forEach((down, index) => {
    const half = NOTCH * clamp01(k * NOTCH_OPEN - index);
    if (half === 0) {
      return;
    }
    const middle = on(clasp, -down, up);
    const line = (share: number): Point[] => [
      on(middle, -half * share, across),
      on(middle, half * share, across),
    ];
    stroke(painter, line(1), NOTCH_IRON, IRON, alpha);
    stroke(painter, line(0.92), NOTCH_STEEL, STEEL_EDGE, alpha);
    stroke(painter, line(0.8), NOTCH_LINE, PARAGON_GOLD, alpha);
  });
}

/** Signet of Aggression's land: the notches if she had a word for it, else nothing. */
const NOTCHED: ImpactArt = {
  life: ({ casterWordSpent }) => (casterWordSpent ? FADE_SECONDS : 0),
  paintGround: none,
  paintAir(painter, frame) {
    if (frame.casterWordSpent) {
      onSpear(painter, frame, paintNotches);
    }
  },
  bounds: (x, y) => spearBounds({ x, y }),
  casterBounds: spearBounds,
};

/** The hot line: half its length, its flame and its tip's widths, how far short the tip's stops, and the star at its head, u. */
const HOT_HALF = 2.4;
export const HOT_FLAME = 2;
const HOT_CORE = 0.8;
const HOT_CORE_IN = 0.2;
const HOT_STAR = 4;
/** When, 0..1 of its life, the heat is up the whole line. */
const HOT_UP = 0.5;

/** The elite's shut clasp on `shaft`, its line hot from the hand up. */
function paintHotClasp(painter: SignaturePainter, shaft: Shaft, k: number, alpha: number): void {
  paintClasp(painter, shaft, 1, true, alpha);
  const { clasp, up } = shaft;
  const top = -HOT_HALF + 2 * HOT_HALF * Math.min(1, k / HOT_UP);
  const run = (from: number, to: number): Point[] => [on(clasp, from, up), on(clasp, to, up)];
  stroke(painter, run(-HOT_HALF, top), HOT_FLAME, BRAND_FLAME, alpha);
  if (k > 0) {
    const core = run(-HOT_HALF + HOT_CORE_IN, top - HOT_CORE_IN);
    stroke(painter, core, HOT_CORE, FLAME_TIP_COLOUR, alpha);
  }
  if (k >= HOT_UP) {
    star(painter, on(clasp, top, up), HOT_STAR, FLAME_TIP_COLOUR, 0.9 * alpha);
  }
}

// --- The signets' wipes -------------------------------------------------------------------

const cleared = ({ hits }: ImpactFrame): boolean => hits.some((hit) => hit.removed >= 1);

/** Remedy Signet's land: the wipe on her, or on a clean body nothing. */
const WIPED: ImpactArt = {
  life: (frame) => (cleared(frame) ? FADE_SECONDS : 0),
  paintGround: none,
  paintAir: WIPE_ANSWER.paintAir,
  bounds: (x, y) => wipeBounds({ x, y }),
  hitBounds: wipeBounds,
  removalHits: true,
};

/** Whether she set herself Burning: Infuse Condition may have moved it to a minion, and then her clasp stays gold. */
const burns = ({ casterApplied }: ImpactFrame): boolean => casterApplied.includes("burning");

/** Cautery Signet's land: a wipe a cleared body, however many it lost, and the heat on her alone. */
const SEARED: ImpactArt = {
  ...WIPED,
  life: (frame) => (cleared(frame) || burns(frame) ? FADE_SECONDS : 0),
  paintAir(painter, frame) {
    WIPED.paintAir(painter, frame);
    if (burns(frame)) {
      onSpear(painter, frame, paintHotClasp);
    }
  },
  casterBounds: spearBounds,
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
  // 1I2, #5990, the three signets.
  "paragon.signet-of-aggression": capped({ cast: CLASP, impact: NOTCHED }),
  "paragon.remedy-signet": capped({ cast: CLASP, impact: WIPED }),
  "paragon.cautery-signet": capped({ cast: ELITE_CLASP, impact: SEARED }),
};
