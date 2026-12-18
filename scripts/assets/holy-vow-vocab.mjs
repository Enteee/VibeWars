// The Holy marks of Divine Favor, board B: the vows and the strips, the
// vocabulary for Monk slice 5 of #5273 on top of `holy-favor-vocab.mjs` (the
// favor, the seal, the boon, the eye, the blaze) and under it the cleanse,
// bond, guard, worn, mend, party and status boards.
//
// Everything of Divine Favor sits at the brow. Board A put the seal there; a
// vow is the seal bound by a fillet, a soft gold circlet across the brow from
// temple to temple: a promise the Monk made to itself (Divine Spirit, Blessed
// Aura, Holy Haste, Scribe's Insight). A vow pays in motes from the brow to
// the weapon hand, the hand being where every Holy board keeps Energy (the
// mend board's return, the bond board's zeal). The veil is a pale cap over
// the upper body: no foe's spell can find the face under it (Spell Breaker
// worn, Spell Shield while the cast bar runs). The strips take the Monk's own
// marks off as rising motes that come back down as the heal (Contemplation
// of Purity, Release Enchantments); the hex strips are the cleanse board's
// pane lift with new tells beside it: the toll (the recharge paid at the
// hand), the gutter (a failed spell's glow falling off the hand) and the
// quick (Peace and Harmony's seal with a running hand). Soft is help, edged
// is harm; nothing here has an edge.

import { disc, f, line } from "./skill-signature-study-lib.mjs";
import { holyFavorVocab } from "./holy-favor-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

export const holyVowVocab = (/** @type {number} */ S) => {
  const K = holyFavorVocab(S);
  const { u, R, TAU, HOLY, sealAt, seal, leaving, at } = K;

  /** The weapon hand, where Energy arrives and leaves on every Holy board. @param {Pt} b */
  const hand = (b) => /** @type {Pt} */ ([b[0] + R * 0.9, b[1] - R * 0.5]);
  /** The hand slot, where the mend board's banked hand sits. @param {Pt} b */
  const handSlot = (b) => /** @type {Pt} */ ([b[0] + R * 0.82, b[1] + R * 0.1]);

  /**
   * A short thread of Energy motes from `a` to `b`: `n` motes strung along
   * a shallow arc bowing `bulge` units to the left of travel, denser toward
   * `b`, each a 1.4 u gold mote with a glow and a white heart. The study
   * board's mote thread bows 14 u, which is a thread between bodies; this
   * one is for a hand's reach. `k` 0..1 how far the head has flown.
   * @param {Pt} a @param {Pt} b @param {number} n @param {Rnd} rnd @param {number} [k] @param {number} [bulge]
   */
  const thread = (a, b, n, rnd, k = 1, bulge = 2.5) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    let s = "";
    for (let i = 0; i < n; i++) {
      const t0 = (i + 0.3 + rnd() * 0.5) / n;
      const t = Math.min(1, t0 * k * 1.15);
      const bow = Math.sin(t * Math.PI) * u(bulge);
      const x = a[0] + dx * t + nx * bow;
      const y = a[1] + dy * t + ny * bow;
      const r = u(1.4 - (1 - t) * 0.3);
      s +=
        disc(x, y, r * 1.9, HOLY.glow, 0.3) +
        disc(x, y, r, HOLY.mote, 0.95) +
        disc(x, y, r * 0.4, HOLY.core, 0.95);
    }
    return s;
  };

  // ---- the vow ------------------------------------------------------------------------

  /**
   * The fillet: a soft gold circlet across the brow from temple to temple,
   * through the seal's place, dipping at the ends where it follows the
   * skin. 0.62 r each side of the centre, 0.22 r down at the ends, 1.4 u
   * light with a 0.5 u white heart. `k` 0..1 how lit.
   * @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const fillet = (b, k = 1, a = 1) => {
    const c = sealAt(b);
    const pts = /** @type {Pt[]} */ ([]);
    const n = 12;
    for (let i = 0; i <= n; i++) {
      const t = i / n - 0.5;
      pts.push([c[0] + t * 1.24 * R, c[1] + t * t * 4 * 0.22 * R]);
    }
    return (
      line(pts, HOLY.glow, u(2.8), 0.22 * a * k) +
      line(pts, HOLY.light, u(1.4), (0.75 + 0.2 * k) * a) +
      line(pts, HOLY.core, u(0.5), 0.9 * a * k)
    );
  };

  /**
   * The vow: a Divine Favor enchantment the Monk wears for itself, the
   * fillet with the seal on it. `k` 0..1 how lit; `flare` 0..1 the beat,
   * which brightens the seal and the band.
   * @param {Pt} b @param {number} [k] @param {number} [flare] @param {number} [a]
   */
  const vow = (b, k = 1, flare = 0, a = 1) =>
    fillet(b, Math.min(1, k + flare * 0.6), a) + seal(b, Math.min(1, k + flare * 0.5), a);

  /**
   * Holy Haste's vow: the fillet with two short ticks slanting back off it
   * at ±0.2 r, speed read as motion lines. `k` 0..1 how lit.
   * @param {Pt} b @param {number} [k] @param {number} [flare] @param {number} [a]
   */
  const hasteVow = (b, k = 1, flare = 0, a = 1) => {
    const c = sealAt(b);
    let s = vow(b, k, flare, a);
    for (const sgn of [-1, 1]) {
      const x = c[0] + sgn * 0.2 * R;
      const y = c[1] + 0.02 * R;
      const p0 = /** @type {Pt} */ ([x, y - u(0.4)]);
      const p1 = /** @type {Pt} */ ([x + sgn * u(2.2) * (1 + flare * 0.5), y + u(2.8)]);
      s += line([p0, p1], HOLY.light, u(1.2), 0.85 * a * k);
      s += line([p0, p1], HOLY.core, u(0.45), 0.9 * a * k);
    }
    return s;
  };

  /**
   * The vow paying: `n` motes on a short thread from the seal to the weapon
   * hand, the mend board's return run the other way inside one body. `k`
   * 0..1 how far they have flown. Divine Spirit pays as a Monk spell's cast
   * begins (a cost cut, nothing on the wire); Scribe's Insight pays three
   * as a signet lands (an `energy-gain`).
   * @param {Pt} b @param {number} n @param {Rnd} rnd @param {number} [k]
   */
  const pay = (b, n, rnd, k = 1) => thread(sealAt(b), hand(b), n, rnd, k, 2.5);

  /**
   * Blessed Signet's gather: a thread from each maintained ally's upkeep
   * mote, parked on its ring at r+3.25, back to the Monk's hand, five motes
   * each. The status board's tie, drawn the other way and all at once. `k`
   * 0..1.
   * @param {Pt[]} allies @param {Pt} monk @param {Rnd} rnd @param {number} [k]
   */
  const gather = (allies, monk, rnd, k = 1) => {
    let s = "";
    for (const a of allies) {
      s += thread(at(a, -TAU / 8, (R + u(3.25)) / R), hand(monk), 5, rnd, k, 6);
    }
    return s;
  };

  // ---- the veil ------------------------------------------------------------------------

  /**
   * The veil: a pale translucent cap over the upper body inside the rim,
   * from the top of the skin down to 0.15 r above the centre, with a soft
   * light line along its lower edge: no foe's spell can find the face under
   * it. `k` 0..1 draws it down from the brow. Spell Breaker wears it for the
   * duration; Spell Shield shows it only while the cast bar runs.
   * @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const veil = (b, k = 1, a = 1) => {
    const rr = R * 0.94;
    const cy = b[1];
    const y0 = cy - R * (0.94 - 0.79 * k);
    const dy = y0 - cy;
    const half = Math.sqrt(Math.max(0, rr * rr - dy * dy));
    const x0 = b[0] - half;
    const x1 = b[0] + half;
    const cap = `<path d="M ${f(x0)} ${f(y0)} A ${f(rr)} ${f(rr)} 0 ${dy < 0 ? "1" : "0"} 1 ${f(x1)} ${f(y0)} Z" fill="${HOLY.light}" fill-opacity="${f(0.2 * a)}"/>`;
    const hem =
      line(
        [
          [x0, y0],
          [x1, y0],
        ],
        HOLY.light,
        u(1.3),
        0.7 * a,
      ) +
      line(
        [
          [x0 + (x1 - x0) * 0.2, y0],
          [x0 + (x1 - x0) * 0.8, y0],
        ],
        HOLY.core,
        u(0.45),
        0.85 * a,
      );
    return cap + hem;
  };

  // ---- the strips -----------------------------------------------------------------------

  /**
   * The release: the Monk's own enchantments going, `n` of them. Their
   * marks are the caller's to fade; this is what rises off them: the
   * status board's leaving motes, 4 a mark, no higher than r+6, before they
   * come back down as the heal. `k` 0..1.
   * @param {Pt} b @param {number} n @param {number} k @param {Rnd} rnd
   */
  const release = (b, n, k, rnd) => leaving(b, Math.min(1, k), rnd, 4 * Math.max(1, n));

  /**
   * The toll: Withdraw Hexes' recharge paid at the hand slot, `n` short
   * gold ticks side by side over it, one per hex removed, 2 s each, fading
   * as `k` 0..1 runs out. A `recharge-lengthened` on the Monk.
   * @param {Pt} b @param {number} n @param {number} [k]
   */
  const toll = (b, n, k = 0) => {
    const h = handSlot(b);
    let s = "";
    const w = u(1.6);
    const x0 = h[0] - ((n - 1) * w) / 2;
    for (let i = 0; i < n; i++) {
      const x = x0 + i * w;
      const p0 = /** @type {Pt} */ ([x, h[1] - u(5.2)]);
      const p1 = /** @type {Pt} */ ([x, h[1] - u(2.6)]);
      s += line([p0, p1], HOLY.gold, u(0.9), 0.9 * (1 - k));
      s += line([p0, p1], HOLY.core, u(0.35), 0.8 * (1 - k));
    }
    return s;
  };

  /**
   * The gutter: a failed spell. The cast glow goes out and its light falls
   * off the hand toward the feet, five dimming motes, `k` 0..1 how far
   * down. A `spell-failed` on the Monk; Withdraw Hexes under Divine Favor 4.
   * @param {Pt} b @param {Rnd} rnd @param {number} [k]
   */
  const gutter = (b, rnd, k = 1) => {
    const h = hand(b);
    let s = disc(h[0], h[1], u(3), HOLY.glow, 0.25 * (1 - k));
    for (let i = 0; i < 5; i++) {
      const lag = i / 5;
      const t = Math.min(1, Math.max(0, k * 1.3 - lag * 0.3));
      const y = h[1] + t * R * 1.3;
      const x = h[0] + (rnd() - 0.5) * u(3) + lag * u(1.5);
      s += disc(x, y, u(1.3) * (1 - t * 0.4), HOLY.mote, 0.85 * (1 - t * 0.8));
    }
    return s;
  };

  /**
   * The quick: Peace and Harmony worn, the seal with a thin gold hand
   * running round it from the seal's centre out to 0.3 r, a clock that goes
   * fast: what is still worn beside it is going nine tenths faster. `turn`
   * 0..1 is where the hand is; `k` 0..1 how lit.
   * @param {Pt} b @param {number} [turn] @param {number} [k] @param {number} [a]
   */
  const quick = (b, turn = 0, k = 1, a = 1) => {
    const c = sealAt(b);
    const ang = -TAU / 4 + turn * TAU;
    const p1 = /** @type {Pt} */ ([c[0] + Math.cos(ang) * 0.3 * R, c[1] + Math.sin(ang) * 0.3 * R]);
    return (
      seal(b, k, a) +
      `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(0.3 * R)}" fill="none" stroke="${HOLY.glow}" stroke-width="${f(u(0.5))}" stroke-opacity="${f(0.35 * a * k)}"/>` +
      line([c, p1], HOLY.gold, u(1.1), 0.95 * a) +
      line([c, p1], HOLY.core, u(0.4), 0.85 * a * k)
    );
  };

  return {
    ...K,
    hand,
    handSlot,
    thread,
    fillet,
    vow,
    hasteVow,
    pay,
    gather,
    veil,
    release,
    toll,
    gutter,
    quick,
  };
};
