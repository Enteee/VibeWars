// The Steel interrupts vocabulary: the Ranger's interrupting shots for the
// #5273 study boards, first drawn for Marksmanship board B (#5474). It
// stacks on `steel-arrow-vocab.mjs` (board A, #5464): the same point, smear
// and strike, the same green vanes. What board A cut, board B adds: the one
// beat an interrupting arrow has that a plain skill arrow does not, keyed on
// `interrupted` and nothing else.
//
// The shapes:
//   the pin       the interrupt: the strike moved off the chest to the foe's
//                 near hand, the hand that casts or swings. The shaft stands
//                 through the hand, the Warrior parry's six-point spark at the
//                 entry, and two steel ticks behind it where the hand was
//                 thrown back. Steel's interrupt is at the hand (the parry);
//                 the arrow's is the parry at a distance.
//   the daze      the handover to the renderer's Dazed sparks: three dazed
//                 stars thrown from the pinned hand up to the head over
//                 400 ms, then the renderer's two orbiting sparks alone.
//   the second    Disrupting Shot's bonus packet: a steel four-point star and
//   bite          two sparks out the far side of the body, after the pin, on a hit whose
//                 `damage` counts two. No shaft: it is not a second arrow.
//   the readied   Disrupting Accuracy's cast: a six-point steel spark at the
//   spark         empty bow hand, growing over the 2 s cast, green at its
//                 heart. The preparation's one look of its own.
//   the snap      Arcane's interrupt as the renderer draws it
//                 (arcane-vocab.ts), for the reads-apart panels only: a
//                 lilac glass dot at the hand crossed by two pink hairlines.
//   the pane      the lock layer's disable pane (skill-locks.ts), for the
//                 panels that say where a disable shows: a grey square at
//                 the hand slot on the body's left. It is the renderer's.

import { disc, f, line } from "./skill-signature-study-lib.mjs";
import { steelArrowVocab } from "./steel-arrow-vocab.mjs";

/** @typedef {[number, number]} Pt */

export const steelInterruptVocab = (/** @type {number} */ S) => {
  const V = steelArrowVocab(S);
  const { u, BODY, STEEL, ARROW, dir, rot, add, on, ang, chest, head, star, stuck } = V;

  // The renderer's Arcane snap colours (arcane-vocab.ts), drawn only to set
  // the pin beside them.
  const SNAP = { glass: "#a99ab8", plum: "#4e2466", pink: "#ff8fd4" };
  const PANE = { fill: "#6b7079", rim: "#2c3036" };

  // ---- the pin ---------------------------------------------------------------------

  /**
   * The foe's near hand, the one the pin lands on: a quarter turn round the
   * rim from the chest, so the pin never sits on the renderer's gold star.
   * @param {Pt} t @param {Pt} c
   */
  const pinAt = (t, c) => add(t, rot(dir(t, c), 1.05), u(BODY + 1));

  /**
   * The pin: the interrupt. The renderer's gold attack star stays at the
   * chest, where every attack-skill hit has it; ours lands on the near hand:
   * the parry's six-point spark, two steel ticks behind the hand along the
   * flight where it was thrown back, the shaft standing through it. `k`
   * scales the spark. @param {Pt} t @param {Pt} c
   * @param {{ k?: number, noShaft?: boolean, noStar?: boolean }} [o]
   */
  const pin = (t, c, o = {}) => {
    const k = o.k ?? 1;
    const h = pinAt(t, c);
    const d = dir(c, h);
    const side = rot(d, Math.PI / 2);
    let s = o.noStar ? "" : star(chest(t, c), u(4.5), STEEL.gold, 0.9);
    for (const sg of [-1, 1]) {
      const a = add(add(h, d, u(3.5)), side, sg * u(2.6));
      const b = add(a, d, u(6) * k);
      s += line([a, b], STEEL.iron, u(2.2), 0.95) + line([a, b], STEEL.steel, u(1), 1);
    }
    if (!o.noShaft) s += stuck(h, d);
    s += star(h, u(6) * k, STEEL.spark, 1, 6) + star(h, u(2.6) * k, STEEL.edge, 1, 4);
    s += disc(h[0], h[1], u(1.2) * k, STEEL.ironDark, 1);
    return s;
  };

  // ---- the payoffs -------------------------------------------------------------------

  /**
   * The daze: three dazed stars between the pinned hand and the head, the
   * 400 ms before the renderer's Dazed sparks (`V.dazed`) are the whole
   * read. `from` is where they leave, the hand or the chest. @param {Pt} t @param {Pt} c
   */
  const daze = (t, c, from = pinAt(t, c)) => {
    const h = head(t);
    let s = "";
    for (let i = 0; i < 3; i++) {
      const q = 0.3 + i * 0.3;
      const p = add(
        [from[0] + (h[0] - from[0]) * q, from[1] + (h[1] - from[1]) * q],
        [1, 0],
        u((i - 1) * 3),
      );
      s +=
        star(p, u(3.6 - i * 0.4), STEEL.iron, 0.9 - i * 0.15) +
        star(p, u(2.9 - i * 0.4), STEEL.dazed, 1 - i * 0.15);
    }
    return s;
  };

  /**
   * The second bite: Disrupting Shot's bonus packet. A steel four-point star
   * with an iron rim out the far side of the body, the piercing packet gone
   * through, and two short sparks thrown on along the flight; no shaft and
   * no gold of its own. @param {Pt} t @param {Pt} c
   */
  const secondBite = (t, c) => {
    const d = dir(c, t);
    const e = add(add(t, d, u(BODY - 2)), [0, -1], u(2));
    let s = star(e, u(5.2), STEEL.iron, 1) + star(e, u(4), STEEL.steel, 1);
    for (const sg of [-1, 1]) {
      const a = ang(d) + sg * 0.6;
      const p0 = on(e, u(3), a);
      const p1 = on(e, u(7), a);
      s += line([p0, p1], STEEL.iron, u(2), 0.95) + line([p0, p1], STEEL.edge, u(0.9), 1);
    }
    return s;
  };

  /**
   * The readied spark: Disrupting Accuracy's cast at the empty bow hand,
   * `k` 0..1 through the 2 s cast. A six-point steel spark with a green
   * heart. @param {Pt} c @param {Pt} t @param {number} k
   */
  const readied = (c, t, k) => {
    const g = add(c, dir(c, t), u(BODY + 5));
    const r = u(3 + 4 * k);
    return (
      star(g, r + u(1), STEEL.iron, 0.9, 6) +
      star(g, r, STEEL.edge, 1, 6) +
      disc(g[0], g[1], u(1.6), ARROW.fletch, 1)
    );
  };

  // ---- the renderer's, for the panels ------------------------------------------------

  /** Arcane's snap at the hand (arcane-vocab.ts). @param {Pt} t @param {Pt} c */
  const snap = (t, c) => {
    const h = pinAt(t, c);
    let s = disc(h[0], h[1], u(3.4), SNAP.glass, 0.9) + disc(h[0], h[1], u(1.6), "#f4eefa", 1);
    for (const sg of [-1, 1]) {
      const a = add(h, [-1, sg], u(3.6));
      const b = add(h, [1, -sg], u(3.6));
      s += line([a, b], SNAP.plum, u(1.6), 1) + line([a, b], SNAP.pink, u(0.8), 1);
    }
    return s;
  };

  /** The lock layer's pane at the hand slot on the body's left (skill-locks.ts). @param {Pt} t */
  const pane = (t) => {
    const x = t[0] - u(BODY + 7);
    const y = t[1] - u(4);
    const w = u(7);
    return `<rect x="${f(x - w / 2)}" y="${f(y - w / 2)}" width="${f(w)}" height="${f(w)}" fill="${PANE.fill}" stroke="${PANE.rim}" stroke-width="${f(u(1))}"/>`;
  };

  return { ...V, SNAP, PANE, pinAt, pin, daze, secondBite, readied, snap, pane };
};
