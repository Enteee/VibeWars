// The Steel chant vocabulary: Command board D (#5916, the Paragon's anthems
// and Bladeturn Refrain) on top of board C's shouts
// (`steel-command-vocab.mjs`, and through it Warrior L's). C's bark, plate,
// break, strike shape and gold are reused unchanged. D adds the sung word:
//
// - the pair: C's bark twice on one ring, the far one 10 u behind and
//   fainter. A shout is one bark, a chant is two.
// - the held word: what a Paragon shows while it draws breath, the first
//   Command skills with a cast. A short gold-spined arc where the bark will
//   leave from, growing with the cast; an anthem's second stands behind it
//   over the last third.
// - the double spine: C's plate and break with two gold lines for one.
// - the refrain's edge: one small steel blade laid aslant behind the shield
//   shoulder, off the rim, with a gold line along it. A pulse runs down the
//   line each time the echo is renewed.
//
// No new hex: Steel's colours and A's Paragon gold.

import { f, line, poly } from "./skill-signature-study-lib.mjs";
import { plateOwner, steelCommandVocab } from "./steel-command-vocab.mjs";

/** @typedef {[number, number]} Pt */

/** The five anthems, sorted by status id as `worn` is, and whether each is elite. All are C's strike shape. */
export const ANTHEMS = /** @type {Array<[string, boolean]>} */ ([
  ["anthem-of-disruption", false],
  ["anthem-of-envy", false],
  ["anthem-of-guidance", true],
  ["anthem-of-weariness", false],
  ["crippling-anthem", true],
]);

/** C's owner test with the anthems in the list: one plate a body, shouted or sung. @param {string[]} worn */
export const wordOwner = (worn) =>
  plateOwner(
    worn,
    ANTHEMS.map(([id]) => id),
  );

export const steelChantVocab = (/** @type {number} */ S) => {
  const C3 = steelCommandVocab(S);
  const { u, on, BODY, STEEL, PARAGON, SPINE, rimArc } = C3;

  // ---- the pair and the held word ------------------------------------------------------

  /** How far behind the near bark the far one rides, as ring age (10 u), and its fade. */
  const BEHIND = 0.25;
  const FAR_FADE = 0.6;

  /** The pair: C's bark at the ring's age `k`, and the same bark a beat behind. @param {Pt} c @param {Pt} v @param {number} k @param {{ elite?: boolean }} [o] */
  const pair = (c, v, k, o = {}) =>
    (k < BEHIND ? "" : `<g opacity="${f(FAR_FADE)}">${C3.callBark(c, v, k - BEHIND, o)}</g>`) +
    C3.callBark(c, v, k, o);

  /** Where the two words are held, u from the body's centre, and the near one's full half-span, rad. */
  const HELD_NEAR = BODY + 5.8;
  const HELD_FAR = BODY + 2.6;
  const HELD_SPAN = 0.36;
  /** When an anthem's second word starts, as cast progress. */
  const SECOND_AT = 2 / 3;

  /** One held word at `r`, half-span `span`: iron, steel, the spine. @param {Pt} c @param {number} a @param {number} r @param {number} span */
  const word = (c, a, r, span, elite = false) =>
    line(rimArc(c, u(r), a - span, a + span), STEEL.iron, u(3.4), 1) +
    line(rimArc(c, u(r), a - span * 0.95, a + span * 0.95), STEEL.steel, u(2.2), 1) +
    line(rimArc(c, u(r), a - span * 0.85, a + span * 0.85), PARAGON.gold, u(SPINE), 1) +
    (elite
      ? line(rimArc(c, u(r + 1.2), a - span * 0.85, a + span * 0.85), STEEL.eliteGold, u(0.5), 1)
      : "");

  /**
   * The held word at cast progress `t`, 0..1: the near one grows from a
   * fleck, and an anthem's (`sung`) second stands behind it over the last
   * third. @param {Pt} c @param {Pt} v the facing @param {number} t
   * @param {{ sung?: boolean, elite?: boolean }} [o]
   */
  const heldWord = (c, v, t, o = {}) => {
    const a = Math.atan2(v[1], v[0]);
    const second = Math.max(0, (t - SECOND_AT) / (1 - SECOND_AT));
    let s = "";
    if (o.sung && second > 0) s += word(c, a, HELD_FAR, HELD_SPAN * second);
    return s + word(c, a, HELD_NEAR, 0.08 + (HELD_SPAN - 0.08) * t, o.elite);
  };

  // ---- the worn anthem -----------------------------------------------------------------

  /** The anthem plate: C's strike plate with the double spine. @param {Pt} c @param {Pt} v @param {{ elite?: boolean, a?: number }} [o] */
  const anthem = (c, v, o = {}) => C3.command(c, v, "strike", { ...o, sung: true });
  /** The plate every chant shares, with no shape on it: what boards E and G put theirs on. @param {Pt} c @param {Pt} v */
  const sungPlate = (c, v) =>
    C3.atPlaces(v, (/** @type {number} */ a0) => {
      const lo = a0 - C3.PLATE_HALF,
        hi = a0 + C3.PLATE_HALF;
      return C3.plateOf(c, lo, hi) + C3.spine(c, lo + 0.03, hi - 0.03, 1, true);
    });
  /** The anthem's break, both spines snapped. @param {Pt} c @param {Pt} v @param {number} t */
  const anthemBreak = (c, v, t) => C3.commandBreak(c, v, t, { sung: true });

  // ---- the refrain -----------------------------------------------------------------------

  /** The edge's place: rad off the facing to the shield side, past the block arc (45° to 105°), and u out. */
  const ASTERN = 2.2;
  const EDGE_AT = BODY + 4.8;
  /** Its half-length and half-width, u, and its lean off the rim, rad. */
  const EDGE_LONG = 4.4;
  const EDGE_WIDE = 1.5;
  const LEAN = 0.4;
  /** The health bar's side: this many rad each side of screen-up stay clear. */
  const TOP_FREE = 0.6;

  /** The edge's angle for a body facing `v`: astern on the shield side, slid off the top. @param {Pt} v */
  const edgeAngle = (v) => {
    const a = Math.atan2(v[1], v[0]) - ASTERN;
    const d = Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2));
    if (Math.abs(d) >= TOP_FREE) return a;
    return -Math.PI / 2 + (d < 0 ? -TOP_FREE : TOP_FREE);
  };

  /**
   * The refrain worn: a small blade aslant, its point astern and out, one gold
   * line along it. `pulse` 0..1 is a renewal's run down the line, `lit` the
   * whole line held bright (reduced motion).
   * @param {Pt} c @param {Pt} v the facing @param {{ pulse?: number, lit?: boolean }} [o]
   */
  const refrain = (c, v, o = {}) => {
    const a = edgeAngle(v);
    const m = on(c, u(EDGE_AT), a);
    const w = a - Math.PI / 2 + LEAN;
    const t = /** @type {Pt} */ ([Math.cos(w), Math.sin(w)]);
    const n = /** @type {Pt} */ ([-t[1], t[0]]);
    const p = (/** @type {number} */ x, /** @type {number} */ y) =>
      /** @type {Pt} */ ([m[0] + u(t[0] * x + n[0] * y), m[1] + u(t[1] * x + n[1] * y)]);
    const blade = [
      p(-EDGE_LONG, -EDGE_WIDE),
      p(EDGE_LONG * 0.45, -EDGE_WIDE),
      p(EDGE_LONG, 0),
      p(EDGE_LONG * 0.45, EDGE_WIDE),
      p(-EDGE_LONG, EDGE_WIDE),
    ];
    const at = (/** @type {number} */ q) => -EDGE_LONG * 0.85 + EDGE_LONG * 1.6 * q;
    let s = poly(
      blade,
      STEEL.steel,
      1,
      `stroke="${STEEL.iron}" stroke-width="${f(u(0.8))}" stroke-linejoin="round"`,
    );
    s += line([p(at(0), 0), p(at(1), 0)], PARAGON.gold, u(SPINE), 1);
    if (o.lit) s += line([p(at(0), 0), p(at(1), 0)], STEEL.spark, u(SPINE), 1);
    if (o.pulse !== undefined) {
      const head = Math.min(1, o.pulse + 0.2),
        tail = Math.max(0, o.pulse - 0.2);
      s += line([p(at(tail), 0), p(at(head), 0)], STEEL.spark, u(SPINE + 0.7), 1);
    }
    return s;
  };

  return { ...C3, pair, heldWord, anthem, sungPlate, anthemBreak, refrain };
};
