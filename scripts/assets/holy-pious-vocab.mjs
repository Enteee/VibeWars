// The Mysticism marks that are not worn enchantments: board G of #5273
// (#6012), the three steel attacks, the touches that take and give, the
// three stances and the held charge. It stacks on board E's Holy on a
// Dervish (`holy-zeal-vocab.mjs`: the wash, the beats, the Monk's answer),
// on the scythe's reap and release (`steel-release-vocab.mjs` over
// `steel-scythe-vocab.mjs`) and on the Warrior's band marks
// (`steel-stance-vocab.mjs`). Nothing is copied. It adds:
//
// - THE LIT EDGE: A's crescent with its outer edge in Holy's light, an
//   attack struck while enchanted.
// - THE LIGHT CRESCENT: A's path filled with Holy's light over the warm
//   edge, no steel and no sand: a blow with no weapon damage.
// - THE TAKEN LIGHT: a foe's enchantment going out upward off its far rim.
// - THE GIFT: the light lit in her body and gone, motes from her chest to
//   the ally's, the Monk's answer bloom there.
// - THE SAND EDGE on the Warrior's teeth and stride, and the stride's edge
//   in Holy's light for Pious Haste's run.
// - THE HELD LIGHT: Extend Enchantments at the chest, no heart and no edge,
//   running out into the rim as it is spent.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { holyZealVocab } from "./holy-zeal-vocab.mjs";
import { steelReleaseVocab } from "./steel-release-vocab.mjs";
import { steelStanceVocab } from "./steel-stance-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

export const holyPiousVocab = (/** @type {number} */ S) => {
  const Z = holyZealVocab(S);
  const Y = steelReleaseVocab(S);
  const W = steelStanceVocab(S);
  const { u, R, HOLY, chest, answer, judge, holyMotes } = Z;

  // ---- the attacks ---------------------------------------------------------------------
  /**
   * The crescent's clear runs through `hits`, each as its outer and inner
   * edge: A's path and A's lune.
   * @param {Pt} c @param {Pt[]} hits @param {Pt[]} others
   */
  const lunes = (c, hits, others) => {
    const bodies = [c, ...hits, ...others];
    const P = Y.bestPath(c, hits, bodies);
    const half = (/** @type {number} */ k) =>
      u(Y.WIDE) * Math.pow(Math.sin(Math.PI * k), 0.7) + u(0.3);
    return Y.runs(P, bodies).map((run) => {
      const side = (/** @type {number} */ sg) =>
        run.map((j) => Y.on(P.c, (P.rs[j] ?? 0) + sg * half(P.ks[j] ?? 0), P.as[j] ?? 0));
      return { outer: side(1), inner: side(-1) };
    });
  };
  /**
   * Mystic Sweep and Aura Slicer: A's reap and a bite on each body; `lit`
   * (she was enchanted) turns the crescent's outer edge to Holy's light.
   * @param {Pt} c @param {Pt[]} hits @param {{ lit?: boolean, others?: Pt[] }} [o]
   */
  const piousReap = (c, hits, o = {}) => {
    const others = o.others ?? [];
    let s = Y.reap(c, hits, { others });
    if (o.lit ?? false)
      for (const { outer } of lunes(c, hits, others))
        s += line(outer, HOLY.edge, u(2.4), 0.8) + line(outer, HOLY.light, u(1.6), 1);
    return s + hits.map((t) => Y.reapBite(c, hits, t, { others })).join("");
  };
  /**
   * Banishing Strike: the crescent in light alone. The judgement on a
   * summoned body is `judge`, drawn by the caller on the ground.
   * @param {Pt} c @param {Pt[]} hits @param {{ others?: Pt[] }} [o]
   */
  const lightReap = (c, hits, o = {}) =>
    lunes(c, hits, o.others ?? [])
      .map(
        ({ outer, inner }) =>
          poly(
            [...outer, ...inner.slice().reverse()],
            HOLY.light,
            0.6,
            `stroke="${HOLY.edge}" stroke-width="${f(u(0.9))}" stroke-opacity="0.85" stroke-linejoin="round"`,
          ) + line(outer, HOLY.core, u(1.1), 0.95),
      )
      .join("");

  // ---- the touches ---------------------------------------------------------------------
  /**
   * The taken light: an arc of Holy's light on foe `t`'s far rim from `c`,
   * rising 0.35 r and going out over `k` 0..1. No shard, no smudge.
   * @param {Pt} t @param {Pt} c @param {number} [k]
   */
  const takenLight = (t, c, k = 0.4) => {
    const a0 = Math.atan2(t[1] - c[1], t[0] - c[0]);
    const at = /** @type {Pt} */ ([t[0], t[1] - R * 0.35 * k]);
    const arc = Array.from({ length: 13 }, (_, i) => Y.on(at, R - u(1), a0 - 0.7 + (1.4 * i) / 12));
    return (
      line(arc, HOLY.edge, u(3.4), 0.6 * (1 - k)) +
      line(arc, HOLY.light, u(2.2), 0.95 * (1 - k * 0.7)) +
      line(arc, HOLY.core, u(0.8), 1 - k * 0.7)
    );
  };
  /** The gift on her: a wash lit for the beat and gone as the motes go, `k` 0..1. @param {Pt} c */
  const giftFrom = (c, k = 0.3) => Z.wash(c, 1.6 * (1 - k));
  /** The gift's motes from her chest to the ally's, `k` how far the head has flown. @param {Pt} c @param {Pt} t */
  const giftMotes = (c, t, k = 0.7) => {
    const a = chest(c);
    const b = chest(t);
    let s = "";
    for (let i = 0; i < 7; i++) {
      const q = Math.max(0, k - i * 0.09);
      const p = /** @type {Pt} */ ([
        a[0] + (b[0] - a[0]) * q,
        a[1] + (b[1] - a[1]) * q - Math.sin(q * Math.PI) * u(5),
      ]);
      const r = u(1.7 - i * 0.12);
      s += disc(p[0], p[1], r * 1.7, HOLY.edge, 0.35) + disc(p[0], p[1], r, HOLY.mote, 0.95);
    }
    return s;
  };
  /** The gift's bloom on the ally, the Monk's answer sized by the heal. @param {Pt} t @param {number} hp @param {number} k @param {Rnd} rnd */
  const giftBloom = (t, hp, k, rnd) => answer(t, hp, k, rnd).over;

  // ---- the stances ---------------------------------------------------------------------
  /** A Warrior mark with its lit edge in `tone`. */
  const edged = (/** @type {string} */ mark, /** @type {string} */ tone) =>
    mark.replaceAll(W.STEEL.edge, tone);
  /** Heart of Fury (three teeth) and Pious Fury (two), edged sand. @param {Pt} c @param {Pt} v */
  const furyTeeth = (c, v, n = 3) => edged(W.teeth(c, v, { n }), Y.DERVISH.accent);
  /** Pious Haste's stride, edged sand; `run` (an enchantment paid) in Holy's light. @param {Pt} c @param {Pt} v */
  const hasteStride = (c, v, { run = false, moving = true } = {}) =>
    edged(W.stride(c, v, { moving }), run ? HOLY.light : Y.DERVISH.accent);

  // ---- the held charge -----------------------------------------------------------------
  /** The held light's radius, u: inside the wash's inner edge. */
  const HELD = 5.5;
  /** A soft round light at `c`, `r` px, `a` at its middle. @param {Pt} c */
  const glowAt = (c, /** @type {number} */ r, /** @type {number} */ a) =>
    [1, 0.8, 0.6, 0.4].map((k) => disc(c[0], c[1], r * k, HOLY.light, a * 0.3)).join("");
  /** Extend Enchantments worn: `a` fades it in place as it runs out. @param {Pt} b */
  const held = (b, a = 1) => glowAt(chest(b), u(HELD), a);
  /** Extend Enchantments spent: the light opening from the chest into the rim, `k` 0..1. @param {Pt} b */
  const heldSpend = (b, k = 0.5) => {
    const c = chest(b);
    const at = /** @type {Pt} */ ([c[0] + (b[0] - c[0]) * k, c[1] + (b[1] - c[1]) * k]);
    const r = u(HELD) + (R - u(1) - u(HELD)) * k;
    return (
      `<circle cx="${f(at[0])}" cy="${f(at[1])}" r="${f(r)}" fill="none" stroke="${HOLY.light}" stroke-width="${f(u(3))}" stroke-opacity="${f(0.35 * (1 - k * 0.5))}"/>` +
      `<circle cx="${f(at[0])}" cy="${f(at[1])}" r="${f(r)}" fill="none" stroke="${HOLY.light}" stroke-width="${f(u(1.4))}" stroke-opacity="${f(0.8 * (1 - k * 0.5))}"/>` +
      held(b, 1 - k)
    );
  };

  return {
    ...Z,
    release: Y.release,
    reap: Y.reap,
    band: W.band,
    streaks: W.streaks,
    warriorTeeth: W.teeth,
    warriorStride: W.stride,
    judge,
    holyMotes,
    HELD,
    piousReap,
    lightReap,
    takenLight,
    giftFrom,
    giftMotes,
    giftBloom,
    furyTeeth,
    hasteStride,
    held,
    heldSpend,
  };
};
