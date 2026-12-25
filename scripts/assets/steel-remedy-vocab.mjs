// The Steel remedy vocabulary: Paragon board I (#5980, the no-attribute
// chants and signets) on top of board G's chants
// (`steel-motivation-vocab.mjs`) and board F's clasp
// (`steel-leadership-vocab.mjs`). The cup, the bead taken, the wipe and the
// clasp are reused unchanged. I adds:
//
// - the cut link: a hex lost. A gold-lined steel stroke drawn level across
//   the body cuts a dark iron ring at the chest, and the halves part. A
//   condition is wiped off, a hex is cut.
// - the notches: adrenaline gained. Two short gold-lined strokes across the
//   spear's shaft under the hand, one a strike.
// - the hot clasp: the clasp's gold line gone to flame, Cautery Signet's
//   price, on her alone; and L's hairline beside it, for the elite.
//
// No new hex: Steel's colours, A's Paragon gold and the renderer's flame.

import { line } from "./skill-signature-study-lib.mjs";
import { ANTHEMS } from "./steel-chant-vocab.mjs";
import { plateOwner } from "./steel-command-vocab.mjs";
import { LEADERSHIP } from "./steel-echo-vocab.mjs";
import { steelLeadershipVocab } from "./steel-leadership-vocab.mjs";
import { MOTIVATION, steelMotivationVocab } from "./steel-motivation-vocab.mjs";

/** @typedef {[number, number]} Pt */

/** The two chants of no attribute, sorted by status id as `worn` is. */
export const UNBOUND = ["hexbreaker-aria", "song-of-concentration"];

/** C's owner test with every chant of D, E, G and I in the list: one plate a body. @param {string[]} worn */
export const unboundOwner = (worn) =>
  plateOwner(worn, [...[...ANTHEMS, ...LEADERSHIP, ...MOTIVATION].map(([id]) => id), ...UNBOUND]);

export const steelRemedyVocab = (/** @type {number} */ S) => {
  const G = steelMotivationVocab(S);
  const { clasp, heldSpear, flameCue, ARROW } = steelLeadershipVocab(S);
  const { u, add, hand, star, STEEL, PARAGON } = G;

  // ---- the cut link ------------------------------------------------------------------------

  /** The link's radius, u, how far each half parts, and the stroke's half-length. */
  const LINK = 4.6;
  const PART = 5;
  const CUT = 11;

  /**
   * The cut link: the stroke runs level across the chest by a third of the
   * beat, then the ring's halves part up and down and go out, `k` 0..1 over
   * 300 ms. The screen's, not the facing's. @param {Pt} c @param {number} k
   */
  const cutLink = (c, k) => {
    const cut = Math.min(1, k * 3);
    const part = Math.max(0, (k - 0.33) / 0.67);
    const a = 1 - part * 0.7;
    const half = (/** @type {number} */ s) => {
      const m = add(c, [0, s], u(0.4 + PART * part));
      const arc = Array.from({ length: 9 }, (_, i) => {
        const q = (i / 8) * Math.PI;
        return /** @type {Pt} */ ([m[0] + Math.cos(q) * u(LINK), m[1] + s * Math.sin(q) * u(LINK)]);
      });
      return line(arc, STEEL.steel, u(3.6), a) + line(arc, STEEL.iron, u(2.4), a);
    };
    const x0 = c[0] + u(-CUT + 2 * CUT * Math.max(0, k * 1.5 - 0.7));
    const x1 = c[0] + u(-CUT + 2 * CUT * cut);
    const stroke = /** @type {Pt[]} */ ([
      [Math.min(x0, x1), c[1]],
      [x1, c[1]],
    ]);
    return (
      half(-1) +
      half(1) +
      line(stroke, STEEL.iron, u(4), a) +
      line(stroke, STEEL.edge, u(2.6), a) +
      line(stroke, PARAGON.gold, u(1), a)
    );
  };

  // ---- on the shaft --------------------------------------------------------------------------

  /** The clasp's middle over the hand, u, as F sets it. */
  const CLASP_UP = 5;
  /** The notches' places under the hand, u, and their half-width. */
  const NOTCHES = [3.2, 6.8];
  const NOTCH = 4.4;

  /**
   * The notches: two short strokes across the shaft under the hand, the upper
   * first, `k` 0..1 over 300 ms. @param {Pt} c @param {Pt} t @param {number} k
   */
  const notches = (c, t, k) => {
    const p = hand(c, t);
    const a = 1 - Math.max(0, k - 0.6) * 1.8;
    return NOTCHES.map((down, i) => {
      const open = Math.min(1, Math.max(0, k * 5 - i));
      const m = add(p, [0, 1], u(down));
      const d = /** @type {Pt} */ ([0.94, -0.34]);
      const across = (/** @type {number} */ w) => [add(m, d, -u(w * open)), add(m, d, u(w * open))];
      return open === 0
        ? ""
        : line(across(NOTCH), STEEL.iron, u(3.2), a) +
            line(across(NOTCH * 0.92), STEEL.edge, u(2), a) +
            line(across(NOTCH * 0.8), PARAGON.gold, u(1), a);
    }).join("");
  };

  /** F's clasp with L's hairline down its outer side: Cautery Signet's. @param {Pt} c @param {Pt} t @param {number} k @param {{ lit?: boolean }} [o] */
  const eliteClasp = (c, t, k, o = {}) => {
    const p = add(hand(c, t), [0, -1], u(CLASP_UP));
    const side = (/** @type {number} */ y) => add(add(p, [1, 0], u(2.2)), [0, y], u(3));
    return clasp(c, t, k, o) + line([side(-1), side(1)], STEEL.eliteGold, u(0.7), 1);
  };

  /**
   * The hot clasp: the closed clasp, its gold line gone to flame from the hand
   * up, `k` 0..1 over 300 ms. @param {Pt} c @param {Pt} t @param {number} k
   */
  const hotClasp = (c, t, k) => {
    const p = add(hand(c, t), [0, -1], u(CLASP_UP));
    const at = (/** @type {number} */ y) => add(p, [0, 1], u(y));
    const top = 2.4 - 4.8 * Math.min(1, k * 2);
    const s =
      eliteClasp(c, t, 1) +
      line([at(2.4), at(top)], ARROW.flame, u(2), 1) +
      line([at(2.2), at(top + 0.4)], ARROW.flameTip, u(0.8), 1) +
      (k >= 0.5 ? star(at(top), u(4), ARROW.flameTip, 0.9, 4) : "");
    return `<g opacity="${String(1 - Math.max(0, k - 0.6) * 1.8)}">${s}</g>`;
  };

  return { ...G, clasp, heldSpear, flameCue, ARROW, cutLink, notches, eliteClasp, hotClasp };
};
