// The Steel chant vocabulary: Command board D (#5916, the Paragon's anthems
// and Bladeturn Refrain) on top of board C's commands
// (`steel-command-vocab.mjs`, which sits on Warrior L's shouts and holds
// Paragon A's gold). C's bark, plate, place, break and calls are reused
// unchanged. D adds the one idea the chants bring: the word is sung, not
// shouted, and what is sung doubles.
//
// - the doubled bark (a chant or an echo landing): two of C's spined barks on
//   the renderer's ring, one behind the other along the word's direction,
//   12 u apart, both leaving with the ring. C's shouts never double. One bark
//   is a shouted word, two a sung one; the rule holds for Leadership and
//   Motivation (boards E to H) as well.
// - the held word (the cast): the first Command skills with an activation.
//   The near bark forms at the chanter's own rim, toward the facing, and
//   grows from nothing to its full span over the cast, with its spine; at the
//   release it is the near bark of the pair. Stopped, it is gone, as E's
//   readied spark. Reduced motion: held at full span from the first frame.
// - the sung plate (an anthem worn): L's plate at L's place with the twin
//   spine, two gold lines along its middle where C runs one, and no shape
//   cut over them: the twin spine is the whole read, and the status icon
//   names the anthem. Every Command anthem rides the bearer's next attack
//   skill. One plate per body across the Warrior's shouts, the
//   Paragon's shouts and its anthems: the first worn id, sorted. The status
//   icon names the anthem.
// - the spend: the bearer's next attack skill ends the anthem (`spentBy` on
//   the frame, as a stance's), and the plate breaks as L's, the twin spine
//   snapped with it, when the ended anthem owned the plate. The rider on the
//   foe (Weakness, Crippled, the interrupt, the float) is the existing look.
// - the turned edge (Bladeturn Refrain worn): on the ground in front of the
//   feet, an 11 u iron-outlined steel bar lying across the facing at r+3.5,
//   its leading third bent away from the body (11 u), the twin spine along its
//   straight part. A blow against it draws nothing of ours; the renewal
//   (`renewedAt`) lights its outer edge spark-white for 250 ms.
//
// No new hex: Steel's colours and A's Paragon gold.

import { f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelCommandVocab, COMMAND } from "./steel-command-vocab.mjs";
import { RALLY } from "./steel-shout-vocab.mjs";

/** @typedef {[number, number]} Pt */

/** The five Command anthems, sorted by status id as `worn` is. All of them ride the next attack skill. */
export const ANTHEM = /** @type {readonly string[]} */ ([
  "anthem-of-disruption",
  "anthem-of-envy",
  "anthem-of-guidance",
  "anthem-of-weariness",
  "crippling-anthem",
]);

/** Whether a worn status id is a sung Command word: its plate wears the twin spine. @param {string} id */
export const isSung = (id) => ANTHEM.includes(id);

/**
 * The plate's owner among `worn`: the first by id among the Warrior's
 * shouts, the Paragon's shouts and its anthems, or `undefined` with none.
 * C's `plateOwner`, grown by the five. @param {string[]} worn
 */
export const plateOwner = (worn) =>
  [...worn]
    .sort()
    .find((id) => isSung(id) || [...RALLY, ...COMMAND].some(([known]) => known === id));

export const steelChantVocab = (/** @type {number} */ S) => {
  const Cv = steelCommandVocab(S);
  const { u, on, STEEL, PARAGON, BODY, RIM_IN, RIM_OUT, PLATE_HALF, rimArc, plateOf } = Cv;
  const { atPlaces, breakAt } = Cv;
  const RIM_MID = (RIM_IN + RIM_OUT) / 2;
  /** The twin spine: each line's width and its offset from the plate's middle, u. */
  const TWIN = 0.6;
  const TWIN_OFF = 0.9;
  /** How far the far bark rides ahead of the near one, in the ring's age: 12 u. */
  const SUNG_APART = 0.3;
  /** The bark's reach off the ring's radius, u, as C2 draws it. */
  const BARK_HALF = 2.2;
  /** The turned edge: how far in front of the feet, its length and the bend, u. */
  const EDGE_OUT = 3.5;
  const EDGE_BACK = 5.5;
  const EDGE_FORE = 3;
  const EDGE_BEND = 2.8;

  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);

  /** The twin spine between `a0` and `a1`, rad, either side of the plate's middle. @param {Pt} c @param {number} a0 @param {number} a1 */
  const twinSpine = (c, a0, a1, a = 1) =>
    line(rimArc(c, u(RIM_MID - TWIN_OFF), a0, a1, 6), PARAGON.gold, u(TWIN), a) +
    line(rimArc(c, u(RIM_MID + TWIN_OFF), a0, a1, 6), PARAGON.gold, u(TWIN), a);

  /**
   * The sung plate: L's plate at L's place with the twin spine and no shape. `elite` adds A's hairline along the inner edge
   * (Crippling Anthem, Anthem of Guidance); `a` fades it (the end).
   * @param {Pt} c @param {Pt} v the facing @param {{ elite?: boolean, a?: number }} [o]
   */
  const anthem = (c, v, o = {}) =>
    atPlaces(
      v,
      (/** @type {number} */ a0) => {
        const lo = a0 - PLATE_HALF,
          hi = a0 + PLATE_HALF;
        let s = plateOf(c, lo, hi) + twinSpine(c, lo + 0.03, hi - 0.03);
        s += line(rimArc(c, u(RIM_OUT - 0.5), a0 - 0.19, a0 + 0.19, 6), STEEL.edge, u(0.5), 1);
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

  /** L's break with the twin spine snapped across it, a pair on each piece; `t` 0..1. @param {Pt} c @param {Pt} v @param {number} t */
  const anthemBreak = (c, v, t) =>
    atPlaces(v, (/** @type {number} */ a0) => {
      const gap = 0.04 + 0.2 * t;
      const a = 1 - t * 0.8;
      return (
        breakAt(c, a0, t) +
        twinSpine(c, a0 - PLATE_HALF - gap + 0.03, a0 - gap - 0.03, a) +
        twinSpine(c, a0 + gap + 0.03, a0 + PLATE_HALF + gap - 0.03, a)
      );
    });

  /**
   * The doubled bark: two of C's spined barks on the renderer's ring toward
   * `v`, the near one at the ring's age `k` and the far one 12 u ahead.
   * Turned to one ally it is the sung call (Bladeturn Refrain). @param {Pt} c @param {Pt} v @param {number} k
   * @param {{ elite?: boolean }} [o]
   */
  const sungBark = (c, v, k, o = {}) =>
    Cv.callBark(c, v, k, o) + Cv.callBark(c, v, k + SUNG_APART, o);

  /**
   * The held word: the near bark forming at the chanter's own rim toward
   * `v` over the cast, `p` 0..1 of it: C's bark at the ring's age 0, its
   * span grown from a sliver to the full 0.42 rad, the spine with it.
   * @param {Pt} c @param {Pt} v @param {number} p @param {{ elite?: boolean, a?: number }} [o]
   */
  const heldWord = (c, v, p, o = {}) => {
    const a0 = ang(v);
    const r = BODY + 2;
    const span = 0.42 * (0.12 + 0.88 * Math.min(1, Math.max(0, p)));
    const alpha = o.a ?? 1;
    const skin = poly(
      [
        ...rimArc(c, u(r - BARK_HALF), a0 - span, a0 + span, 6),
        ...rimArc(c, u(r + BARK_HALF), a0 + span, a0 - span, 6),
      ],
      STEEL.steel,
      alpha,
      `stroke="${STEEL.iron}" stroke-width="${f(u(0.8))}" stroke-linejoin="round"`,
    );
    let s = skin;
    s += line(
      rimArc(c, u(r + 1.6), a0 - span * 0.9, a0 + span * 0.9, 6),
      STEEL.edge,
      u(0.9),
      alpha,
    );
    s += line(
      rimArc(c, u(r + 0.2), a0 - span * 0.85, a0 + span * 0.85, 6),
      PARAGON.gold,
      u(1.1),
      alpha,
    );
    if (o.elite)
      s += line(
        rimArc(c, u(r - 0.9), a0 - span * 0.8, a0 + span * 0.8, 6),
        STEEL.eliteGold,
        u(0.5),
        alpha,
      );
    return s;
  };

  /**
   * The turned edge: Bladeturn Refrain worn. Ground art in front of the
   * feet along the facing `v`: a steel bar lying across it, iron-outlined,
   * its leading third bent away from the body, the twin spine along the
   * straight part. `pulse` 0..1 is the renewal: the outer edge lit
   * spark-white; `a` fades it (the end). @param {Pt} c @param {Pt} v
   * @param {{ pulse?: number, a?: number }} [o]
   */
  const turnedEdge = (c, v, o = {}) => {
    const a0 = ang(v);
    const base = on(c, u(BODY + EDGE_OUT), a0);
    const r = /** @type {Pt} */ ([Math.cos(a0), Math.sin(a0)]);
    const t = /** @type {Pt} */ ([-Math.sin(a0), Math.cos(a0)]);
    const p = (/** @type {number} */ x, /** @type {number} */ y) =>
      /** @type {Pt} */ ([
        base[0] + (t[0] * x + r[0] * y) * u(1),
        base[1] + (t[1] * x + r[1] * y) * u(1),
      ]);
    const alpha = o.a ?? 1;
    const bar = [p(-EDGE_BACK, 0), p(EDGE_FORE, 0), p(EDGE_FORE + EDGE_BEND, EDGE_BEND)];
    let s = line(bar, STEEL.iron, u(3.2), alpha);
    s += line(bar, STEEL.steel, u(2.0), alpha);
    s += line([p(-EDGE_BACK + 0.5, -0.5), p(EDGE_FORE - 0.3, -0.5)], PARAGON.gold, u(0.45), alpha);
    s += line([p(-EDGE_BACK + 0.5, 0.5), p(EDGE_FORE - 0.3, 0.5)], PARAGON.gold, u(0.45), alpha);
    s += line(
      [p(EDGE_FORE, 1.1), p(EDGE_FORE + EDGE_BEND * 0.9, EDGE_BEND + 0.9)],
      STEEL.edge,
      u(0.6),
      alpha,
    );
    if (o.pulse !== undefined && o.pulse > 0) {
      const lit = [
        p(-EDGE_BACK, 1.5),
        p(EDGE_FORE + 0.3, 1.5),
        p(EDGE_FORE + EDGE_BEND + 0.7, EDGE_BEND + 1.3),
      ];
      s += line(lit, STEEL.spark, u(0.8), alpha * o.pulse);
    }
    return s;
  };

  return { ...Cv, SUNG_APART, twinSpine, anthem, anthemBreak, sungBark, heldWord, turnedEdge };
};
