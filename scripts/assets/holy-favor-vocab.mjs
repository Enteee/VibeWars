// The Holy marks of Divine Favor: the vocabulary for Monk slice 5 of #5273,
// built on the cleanse vocabulary (`holy-cleanse-vocab.mjs`, and under it the
// bond, guard, worn, mend and status boards) and beside it the party
// vocabulary (`holy-party-vocab.mjs`: the fan, the bloom ladder, the doubled
// pour).
//
// Divine Favor is the Monk's primary: devotion, worn in the mind. Every mark
// of it sits at the brow, the one place on the body no other Holy mark uses
// (the lamps keep the heart side, the hands the shoulders, the guards the top
// rim, the armor band the inside of the rim, the cradle and the keel the
// feet, the hand lamps the weapon hand; Spotless Mind's 1 u white point is
// the shawl's and goes under a seal). Soft is help, edged is harm, as on
// every Holy board: nothing here has an edge.
//
// New on this board: the favor (the second heal every Monk spell on an ally
// brings, a white-hearted point falling from above the ring onto the brow and
// a soft flash there, never a pour), the seal (a Divine Favor enchantment
// worn, a 0.18 r soft gold disc at the brow), the boon (the seal with two
// rays down to the shoulders: a Monk whose spells carry more; the rays flare
// to the hands when the boon pays), the eye (the seal under a gold lid: a
// watch kept on an ally that pays at its end; the lid drops to close it) and
// the blaze (Divine Intervention's fatal blow turned at the brow).

import { disc, line } from "./skill-signature-study-lib.mjs";
import { holyCleanseVocab } from "./holy-cleanse-vocab.mjs";
import { holyPartyVocab } from "./holy-party-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

export const holyFavorVocab = (/** @type {number} */ S) => {
  const K = holyCleanseVocab(S);
  const P = holyPartyVocab(S);
  const { u, R, TAU, HOLY, endHeal } = K;

  /** The seal's centre: a touch under the worn board's brow, so the lid stays inside the skin. @param {Pt} b */
  const sealAt = (b) => /** @type {Pt} */ ([b[0], b[1] - R * 0.64]);
  /** The seal's radius in px. */
  const SEAL_R = 0.18 * R;
  /** The lid's radius in px, round the seal. */
  const LID_R = 0.22 * R;

  /**
   * The seal: a Divine Favor enchantment worn. A soft gold disc with a white
   * heart at the brow, a faint glow round it, no edge. `k` 0..1 how lit.
   * @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const seal = (b, k = 1, a = 1) => {
    const c = sealAt(b);
    const r = SEAL_R * (0.55 + 0.45 * k);
    return (
      disc(c[0], c[1], r * 1.7, HOLY.glow, 0.28 * a * k) +
      disc(c[0], c[1], r, HOLY.light, 0.92 * a) +
      disc(c[0], c[1], r * 0.45, HOLY.core, 0.95 * a * (0.6 + 0.4 * k))
    );
  };

  /**
   * The boon: the seal with two rays down to the shoulders, a Monk whose
   * spells carry more. `flare` 0..1 is the beat: the rays reach out to the
   * hands and widen as a spell pays.
   * @param {Pt} b @param {number} [k] @param {number} [flare] @param {number} [a]
   */
  const boon = (b, k = 1, flare = 0, a = 1) => {
    const c = sealAt(b);
    let s = seal(b, Math.min(1, k + flare * 0.5), a);
    for (const sgn of [-1, 1]) {
      const from = /** @type {Pt} */ ([c[0] + sgn * 0.13 * R, c[1] + 0.1 * R]);
      const to = /** @type {Pt} */ ([
        c[0] + sgn * (0.4 + 0.42 * flare) * R,
        c[1] + (0.3 + 0.1 * flare) * R,
      ]);
      s += line([from, to], HOLY.light, u(1.4 + 0.9 * flare), (0.8 + 0.2 * flare) * a * k);
      s += line([from, to], HOLY.core, u(0.55), 0.9 * a * k);
    }
    return s;
  };

  /**
   * The eye: the seal under a gold lid, a watch kept on an ally that pays
   * when it ends. `lid` 0..1 drops the lid flat over the seal and dims it:
   * the watch closing.
   * @param {Pt} b @param {number} [k] @param {number} [lid] @param {number} [a]
   */
  const eye = (b, k = 1, lid = 0, a = 1) => {
    const c = sealAt(b);
    const pts = /** @type {Pt[]} */ ([]);
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const ang = ((200 + 140 * (i / n)) / 360) * TAU;
      const x = c[0] + Math.cos(ang) * LID_R;
      const y0 = c[1] + Math.sin(ang) * LID_R;
      pts.push([x, y0 + (c[1] - u(0.6) - y0) * lid]);
    }
    return (
      seal(b, k * (1 - 0.75 * lid), a * (1 - 0.35 * lid)) +
      line(pts, HOLY.gold, u(1.6), 0.95 * a) +
      line(pts, HOLY.core, u(0.5), 0.8 * a * k)
    );
  };

  /**
   * The watch closing: the lid down by `k` and, if the watch pays, the worn
   * board's end bloom on the chest, 4 u plus a unit per 18 health.
   * Returns a Mark: the bloom's pool goes under the body.
   * @param {Pt} b @param {number} hp 0 for a close that pays nothing @param {number} k @param {Rnd} rnd
   */
  const close = (b, hp, k, rnd) => {
    const e = hp > 0 ? endHeal(b, hp, k, rnd) : { under: "", over: "" };
    return /** @type {Mark} */ ({ under: e.under, over: eye(b, 1, Math.min(1, k)) + e.over });
  };

  /**
   * The favor: the second heal every Monk spell on an ally brings. A
   * white-hearted gold point falls from just under r+6, over the brass ring,
   * onto the brow (`k` 0..1), then a soft flash opens at the brow and fades
   * (`k` 1..2). Never a pour, never a pool. `twice` is Smiter's Boon's
   * doubled favor: two points side by side.
   * @param {Pt} b @param {number} [k] @param {number} [a] @param {boolean} [twice]
   */
  const favor = (b, k = 1, a = 1, twice = false) => {
    const c = sealAt(b);
    const top = b[1] - R - u(5.5);
    const xs = twice ? [-u(1.7), u(1.7)] : [0];
    let s = "";
    if (k < 1) {
      const y = top + (c[1] - top) * k;
      for (const dx of xs) {
        s += line(
          [
            [c[0] + dx, y - u(4.5) * (0.35 + 0.65 * k)],
            [c[0] + dx, y],
          ],
          HOLY.mote,
          u(1.1),
          0.55 * a,
        );
        s += disc(c[0] + dx, y, u(2.2), HOLY.light, 0.6 * a);
        s += disc(c[0] + dx, y, u(1.2), HOLY.core, 0.95 * a);
      }
      return s;
    }
    const t = Math.min(1, k - 1);
    const rr = 0.16 * R + 0.18 * R * t;
    for (const dx of xs) {
      s += disc(c[0] + dx, c[1], rr * 1.5, HOLY.glow, 0.3 * (1 - t) * a);
      s += disc(c[0] + dx, c[1], rr, HOLY.light, 0.75 * (1 - t) * a);
      s += disc(c[0] + dx, c[1], u(1.3) * (1 - 0.5 * t), HOLY.core, 0.95 * (1 - t) * a);
    }
    return s;
  };

  /**
   * The blaze: Divine Intervention's fatal blow turned at the brow. A soft
   * white-hearted flash 0.45 r across with six short soft rays, no edge; `k`
   * 0..1 opens it, 1..2 fades it.
   * @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const blaze = (b, k = 1, a = 1) => {
    const c = sealAt(b);
    const r = 0.45 * R * (0.6 + 0.4 * Math.min(1, k));
    const fade = k > 1 ? Math.max(0, 2 - k) : 1;
    let s =
      disc(c[0], c[1], r, HOLY.light, 0.55 * fade * a) +
      disc(c[0], c[1], r * 0.5, HOLY.core, 0.95 * fade * a);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU + TAU / 12;
      const p0 = /** @type {Pt} */ ([
        c[0] + Math.cos(ang) * r * 0.75,
        c[1] + Math.sin(ang) * r * 0.75,
      ]);
      const p1 = /** @type {Pt} */ ([
        c[0] + Math.cos(ang) * r * 1.4,
        c[1] + Math.sin(ang) * r * 1.4,
      ]);
      s += line([p0, p1], HOLY.light, u(1.3), 0.7 * fade * a);
      s += line([p0, p1], HOLY.core, u(0.6), 0.9 * fade * a);
    }
    return s;
  };

  return {
    ...K,
    fan: P.fan,
    bloomFor: P.bloomFor,
    doubledPour: P.doubledPour,
    sealAt,
    SEAL_R,
    LID_R,
    seal,
    boon,
    eye,
    close,
    favor,
    blaze,
  };
};
