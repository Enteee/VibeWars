// The Steel motivation vocabulary: Motivation board G (#5967, the Paragon's
// eleven Motivation chants) on top of board E's echoes
// (`steel-echo-vocab.mjs`, and through it D's chants, C's shouts and Warrior
// L's). D's held word, pair and double spine are reused unchanged, and so
// are the breath of Lion's Comfort and board A's glint. G adds the word that
// is kept for you:
//
// - the cup: Motivation's shape on the chant plate, a filled iron bowl open
//   outward with one gold bead in it, where Command cuts its strike and
//   Leadership sets its spearhead. One glyph for all eleven.
// - the bead taken: the end when the ally acts. The bead leaves the cup for
//   the chest and the empty plate goes out behind it. Nothing snaps: D's
//   break is a word spent on a foe, this is a word received.
// - the breath, sung: the breath of Lion's Comfort with a gold line down each
//   stroke, the four Restorations' heal.
// - the wipe: a gold-lined steel stroke drawn down the body, one dark chip
//   pushed off its foot, the two Purifications' condition lost.
//
// No new hex: Steel's colours and A's Paragon gold.

import { disc, line, poly } from "./skill-signature-study-lib.mjs";
import { ANTHEMS } from "./steel-chant-vocab.mjs";
import { plateOwner } from "./steel-command-vocab.mjs";
import { LEADERSHIP, steelEchoVocab } from "./steel-echo-vocab.mjs";
import { steelSignetVocab } from "./steel-signet-vocab.mjs";

/** @typedef {[number, number]} Pt */

/** The eleven Motivation chants, sorted by status id as `worn` is, and whether each is elite. */
export const MOTIVATION = /** @type {Array<[string, boolean]>} */ ([
  ["aria-of-restoration", false],
  ["aria-of-zeal", false],
  ["ballad-of-restoration", false],
  ["chorus-of-restoration", false],
  ["energizing-chorus", false],
  ["lyric-of-purification", false],
  ["lyric-of-zeal", false],
  ["song-of-power", false],
  ["song-of-purification", true],
  ["song-of-restoration", true],
  ["zealous-anthem", false],
]);

/** C's owner test with D's, E's and G's chants in the list: one plate a body. @param {string[]} worn */
export const keptOwner = (worn) =>
  plateOwner(
    worn,
    [...ANTHEMS, ...LEADERSHIP, ...MOTIVATION].map(([id]) => id),
  );

export const steelMotivationVocab = (/** @type {number} */ S) => {
  const E = steelEchoVocab(S);
  const { breath } = steelSignetVocab(S);
  const { u, on, add, rot, dir, BODY, STEEL, PARAGON, RIM_IN, RIM_OUT, PLATE_HALF, rimArc } = E;
  const RIM_MID = (RIM_IN + RIM_OUT) / 2;

  // ---- the cup ---------------------------------------------------------------------------

  /** The bowl's radius, u, how far its lip stands out from the plate's middle, and the bead's radius. */
  const BOWL = 2.1;
  const LIP = 0.7;
  const BEAD = 1.15;

  /** The bead at `p`: gold in an iron rim, its core lit. @param {Pt} p @param {number} [swell] */
  const bead = (p, swell = 1, a = 1) =>
    disc(p[0], p[1], u(BEAD * swell + 0.35), STEEL.iron, a) +
    disc(p[0], p[1], u(BEAD * swell), PARAGON.gold, a) +
    disc(p[0], p[1], u(BEAD * swell * 0.45), STEEL.spark, a);

  /**
   * Motivation's shape at a plate's middle `m`, `r` out from the body, `t`
   * along the rim, in L's glyph scale: the bowl, open outward. `full` sets
   * the bead in it, `swell` its size. @param {Pt} m @param {Pt} r @param {Pt} t
   * @param {{ full?: boolean, swell?: number }} [o]
   */
  const cup = (m, r, t, o = {}) => {
    const p = (/** @type {number} */ x, /** @type {number} */ y) =>
      /** @type {Pt} */ ([
        m[0] + (t[0] * x + r[0] * y) * u(1),
        m[1] + (t[1] * x + r[1] * y) * u(1),
      ]);
    const bowl = Array.from({ length: 9 }, (_, i) => {
      const q = Math.PI + (i / 8) * Math.PI;
      return p(Math.cos(q) * BOWL, LIP + Math.sin(q) * BOWL);
    });
    const s = poly(bowl, STEEL.iron, 1);
    return (o.full ?? true) ? s + bead(p(0, LIP), o.swell) : s;
  };

  /**
   * The Motivation plate: D's sung plate with the cup for Command's shape.
   * `elite` adds L's hairline, `full: false` is the cup its bead has left.
   * @param {Pt} c @param {Pt} v the facing
   * `sung: false` is a shout's one spine (board H).
   * @param {{ elite?: boolean, full?: boolean, swell?: number, sung?: boolean, a?: number }} [o]
   */
  const kept = (c, v, o = {}) =>
    E.atPlaces(
      v,
      (/** @type {number} */ a0) => {
        const lo = a0 - PLATE_HALF,
          hi = a0 + PLATE_HALF;
        const r = /** @type {Pt} */ ([Math.cos(a0), Math.sin(a0)]);
        const t = /** @type {Pt} */ ([-Math.sin(a0), Math.cos(a0)]);
        let s = E.plateOf(c, lo, hi) + E.spine(c, lo + 0.03, hi - 0.03, 1, o.sung ?? true);
        s += line(rimArc(c, u(RIM_OUT - 0.5), a0 - 0.19, a0 + 0.19, 6), STEEL.edge, u(0.5), 1);
        s += cup(on(c, u(RIM_MID), a0), r, t, o);
        if (o.elite)
          s += line(
            rimArc(c, u(RIM_IN + 0.5), a0 - 0.19, a0 + 0.19, 6),
            STEEL.eliteGold,
            u(0.5),
            1,
          );
        return s;
      },
      o.a,
    );

  // ---- the bead taken --------------------------------------------------------------------

  /**
   * The end: the bead runs from the cup to the chest with a short gold tail,
   * the empty plate going out behind it, `t` 0..1 over 250 ms.
   * @param {Pt} c @param {Pt} v @param {number} t @param {{ elite?: boolean }} [o]
   */
  const taken = (c, v, t, o = {}) =>
    `<g opacity="${String(1 - t * 0.8)}">${kept(c, v, { ...o, full: false })}</g>` +
    E.atPlaces(v, (/** @type {number} */ a0) => {
      const at = (/** @type {number} */ k) => on(c, u((RIM_MID + LIP) * (1 - Math.max(0, k))), a0);
      return line([at(t - 0.35), at(t)], PARAGON.gold, u(1.3), 0.9) + bead(at(t));
    });

  // ---- the answers -----------------------------------------------------------------------

  /** The breath's strokes, as `steelSignetVocab.breath` lays them: the side and the fan, rad. */
  const SIDE = -0.9;
  const FAN = [-0.35, 0, 0.35];

  /** The breath, sung: Lion's Comfort's three strokes, each with the gold line down it; `k` 0..1. @param {Pt} c @param {Pt} v @param {number} k */
  const sungBreath = (c, v, k) =>
    breath(c, add(c, v, u(40)), k) +
    FAN.map((off) => {
      const way = rot(rot(dir(c, add(c, v, u(40))), SIDE), off);
      return line(
        [add(c, way, u(BODY + 8.4 - 6 * k)), add(c, way, u(BODY + 3.4 - 3 * k))],
        PARAGON.gold,
        u(0.8),
        1 - k * 0.4,
      );
    }).join("");

  /** The glint: board A's Energy, at the hand and going into the chest. @param {Pt} c @param {Pt} v */
  const zeal = (c, v) => E.glint(c, add(c, v, u(40)));

  /** The wipe's half-length and its place on the body, u right of the middle on the screen. */
  const WIPE = 8;
  const WIPE_X = -3;

  /**
   * The wipe: a gold-lined steel stroke drawn down the body, and one dark
   * chip pushed off its foot, `k` 0..1 over 300 ms. The screen's, not the
   * facing's: things fall down. @param {Pt} c @param {number} k
   */
  const wipe = (c, k) => {
    const x = c[0] + u(WIPE_X);
    const foot = c[1] + u(-WIPE + 2 * WIPE * Math.min(1, k * 1.6));
    const head = c[1] + u(-WIPE + 2 * WIPE * Math.max(0, k * 1.6 - 0.8));
    const a = 1 - Math.max(0, k - 0.6) * 1.5;
    const cy = foot + u(2.6 + 5 * Math.max(0, k - 0.4));
    const chip = /** @type {Pt[]} */ ([
      [x - u(2.4), cy - u(1.2)],
      [x + u(1.8), cy - u(1.8)],
      [x + u(2.6), cy + u(0.8)],
      [x - u(1), cy + u(1.9)],
    ]);
    return (
      line(
        [
          [x, head],
          [x, foot],
        ],
        STEEL.iron,
        u(4),
        a,
      ) +
      line(
        [
          [x, head],
          [x, foot],
        ],
        STEEL.edge,
        u(2.6),
        a,
      ) +
      line(
        [
          [x, head],
          [x, foot],
        ],
        PARAGON.gold,
        u(1),
        a,
      ) +
      poly(chip, STEEL.iron, a, `stroke="${STEEL.steel}" stroke-width="${String(u(0.5))}"`)
    );
  };

  return { ...E, bead, cup, kept, taken, sungBreath, zeal, wipe };
};
