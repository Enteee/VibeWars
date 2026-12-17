// Holy, the Protection Prayers reversals, bonds and maintained
// enchantments: the shapes board B of the Monk slice 4 adds on top of
// board A's guard vocabulary (holy-guard-vocab.mjs). Same light, same
// limits: a soft gold-white stroke with a white heart and no edge, nothing
// past r+6, nothing on the ground except what board A put there.
//
// The hook: a reversal. A short guard on the top rim whose blow-side end
// curls inward and ends in a held drop; the blow it catches is turned and
// falls as the worn board's answer on the chest. Mark of Protection's
// hook has a long tail to the chest: it turns every hit for ten seconds.
// The patch: Reverse Hex's one-hit reduction, a small soft square on the
// rim at the hex's side. The knot: a bond, two short strokes crossed at
// the top rim with a white point where they meet; Life Bond's knot has a
// leash, a stub toward the Monk's side. The barrier: the armor band closed
// round the whole body. The attunement: Faith's inner mote arc for heals
// up and a hushed grey stroke at the weapon hand for damage down. The
// keel: a guard on the bottom rim, more under you. The sieve: the guard
// as five dots, conditions fall through it. The draft: three motes in a V
// above the head, the sky open for the next enchantment.

import { disc, line } from "./skill-signature-study-lib.mjs";
import { holyGuardVocab } from "./holy-guard-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

/** @param {number} S px per unit */
export const holyBondVocab = (S) => {
  const K = holyGuardVocab(S);
  const { u, TAU, HOLY, R, UP, arcPts, softArc, at, chest } = K;

  const GUARD_R = R + u(1);
  const DOWN = TAU / 4;
  const BLOOD = "#c84a4a";
  const HUSH = "#7c8794";

  /** A mark from an over string. @param {string} over */
  const over = (over) => /** @type {Mark} */ ({ under: "", over });

  /** The held drop: a white point in a gold halo. @param {Pt} p @param {number} g radius px */
  const drop = (p, g, k = 1, flare = 0) =>
    disc(p[0], p[1], g * (1.8 + flare), HOLY.light, 0.3 * k) +
    disc(p[0], p[1], g, HOLY.light, 0.9 * k) +
    disc(p[0], p[1], g * 0.55, HOLY.core, k);

  /**
   * The hook: a reversal worn. The arc runs from the heart side over the
   * top to the blow side (upper right), then curls inward past the rim
   * and ends in a held drop. `long` (Mark of Protection) carries the curl
   * on down to the chest. `k` 0..1 how lit, `flare` 0..1 the turn.
   * @param {Pt} b @param {{ k?: number, flare?: number, long?: boolean }} [o]
   */
  const hook = (b, o = {}) => {
    const k = o.k ?? 1;
    const flare = o.flare ?? 0;
    const a0 = UP - TAU * 0.14;
    const a1 = UP + TAU * 0.09;
    let s = softArc(arcPts(b, GUARD_R, a0, a1), u(2), k, flare);
    // the curl: a small circle tangent to the arc's blow-side end, turning inward
    const end = /** @type {Pt} */ ([b[0] + Math.cos(a1) * GUARD_R, b[1] + Math.sin(a1) * GUARD_R]);
    const cr = R * 0.22;
    const cc = /** @type {Pt} */ ([end[0] - Math.cos(a1) * cr, end[1] - Math.sin(a1) * cr]);
    const curl = arcPts(cc, cr, a1, a1 + TAU * (o.long ? 0.42 : 0.55));
    s += softArc(curl, u(1.6), k, flare);
    const tip = curl[curl.length - 1];
    if (o.long) {
      const c = chest(b);
      const tail = /** @type {Pt[]} */ ([
        tip,
        [(tip[0] + c[0]) / 2 + R * 0.08, (tip[1] + c[1]) / 2],
        c,
      ]);
      s += softArc(tail, u(1.3), k * 0.85, flare);
      s += drop(c, u(1.6), k, flare);
    } else {
      s += drop(tip, u(1.4), k, flare);
    }
    return over(s);
  };

  /**
   * The turn: the hook's drop opening on the chest as the worn board's
   * answer, no sky, sized by the health it gave. `k` 0..2 its life.
   * @param {Pt} b @param {number} hp @param {number} k @param {Rnd} rnd @param {boolean} [long]
   */
  const turn = (b, hp, k, rnd, long = false) =>
    K.merge(hook(b, { k: 1, flare: Math.max(0, 1 - k * 0.8), long }), K.answer(b, hp, k, rnd));

  /**
   * The patch: Reverse Hex's one reduced hit, a small soft square at the
   * rim on the hex slot's side. `pop` 0..1 the hit spending it.
   * @param {Pt} b @param {number} [k] @param {number} [pop]
   */
  const patch = (b, k = 1, pop = 0) => {
    const c = at(b, UP + TAU * 0.11, (R + u(1)) / R);
    const h = u(1.7) * (1 + pop * 0.6);
    const pts = /** @type {Pt[]} */ ([
      [c[0] - h, c[1] - h],
      [c[0] + h, c[1] - h],
      [c[0] + h, c[1] + h],
      [c[0] - h, c[1] + h],
      [c[0] - h, c[1] - h],
    ]);
    let s = line(pts, HOLY.light, u(2.4), 0.25 * k * (1 - pop * 0.5));
    s += line(pts, HOLY.light, u(1.2), 0.9 * k * (1 - pop));
    s += line(pts, HOLY.core, u(0.5), 0.95 * k * (1 - pop));
    if (pop > 0) {
      for (let i = 0; i < 4; i++) {
        const a = TAU * (i / 4 + 0.125);
        const d = h * (1 + pop * 1.6);
        s += disc(
          c[0] + Math.cos(a) * d,
          c[1] + Math.sin(a) * d,
          u(0.9),
          HOLY.core,
          0.9 * (1 - pop),
        );
      }
    }
    return over(s);
  };

  /**
   * The knot: a bond worn, two short strokes crossed at the top rim with a
   * white point where they meet. `leash` adds Life Bond's stub toward the
   * Monk's side (left), three motes fading. `flare` the bond acting.
   * @param {Pt} b @param {{ k?: number, flare?: number, leash?: boolean }} [o]
   */
  const knot = (b, o = {}) => {
    const k = o.k ?? 1;
    const flare = o.flare ?? 0;
    const c = at(b, UP, GUARD_R / R);
    const L = u(2.6) * (1 + flare * 0.4);
    let s = "";
    for (const t of [TAU * 0.1, -TAU * 0.1]) {
      const a = UP + TAU / 4 + t; // along the rim, tilted
      const pts = /** @type {Pt[]} */ ([
        [c[0] - Math.cos(a) * L, c[1] - Math.sin(a) * L],
        [c[0] + Math.cos(a) * L, c[1] + Math.sin(a) * L],
      ]);
      s += softArc(pts, u(1.7), k, flare);
    }
    s += drop(c, u(1.3), k, flare);
    if (o.leash) {
      for (let i = 1; i <= 3; i++) {
        const p = at(b, UP - TAU * (0.07 + i * 0.045), GUARD_R / R + i * 0.03);
        s += disc(p[0], p[1], u(1.1) * (1 - i * 0.2), HOLY.mote, 0.85 * k * (1 - i * 0.22));
      }
    }
    return over(s);
  };

  /**
   * The pull: Life Bond's half of a blow travelling from the ally's knot
   * to the Monk's hand, a thread of motes and one dark bead `t` 0..1 of
   * the way along it. Drawn only at the beat.
   * @param {Pt} ally @param {Pt} monk @param {number} t @param {Rnd} rnd
   */
  const pull = (ally, monk, t, rnd) => {
    const a = at(ally, UP, GUARD_R / R);
    const m = /** @type {Pt} */ ([monk[0] + R * 0.9, monk[1] - R * 0.5]);
    let s = K.moteThread(a, m, 7, rnd, 0.7);
    const p = /** @type {Pt} */ ([
      a[0] + (m[0] - a[0]) * t,
      a[1] + (m[1] - a[1]) * t - R * 0.35 * Math.sin(t * Math.PI),
    ]);
    s += disc(p[0], p[1], u(2.4), BLOOD, 0.35) + disc(p[0], p[1], u(1.5), BLOOD, 0.95);
    return s;
  };

  /**
   * The barrier: the armor band closed round the whole body, with a thin
   * white heart. `crack` 0..1 opens it in four places (the Monk below
   * half: it is coming off).
   * @param {Pt} b @param {number} [k] @param {number} [crack]
   */
  const barrier = (b, k = 1, crack = 0) => {
    let s = "";
    const r = R - u(1.3);
    if (crack === 0) {
      s += line(arcPts(b, r, 0, TAU), HOLY.gold, u(1.4), 0.75 * k);
      s += line(arcPts(b, r, 0, TAU), HOLY.core, u(0.4), 0.5 * k);
    } else {
      const gap = TAU * 0.04 * crack;
      for (let i = 0; i < 4; i++) {
        const a0 = (i / 4) * TAU + gap + TAU / 8;
        const a1 = ((i + 1) / 4) * TAU - gap + TAU / 8;
        s += line(arcPts(b, r, a0, a1), HOLY.gold, u(1.4), 0.75 * k * (1 - crack * 0.5));
        s += line(arcPts(b, r, a0, a1), HOLY.core, u(0.4), 0.5 * k * (1 - crack * 0.5));
      }
    }
    return over(s);
  };

  /**
   * The attunement: Faith's inner mote arc under the top rim (heals up)
   * and a hushed grey stroke on the lower-right rim, the weapon hand
   * (damage down). @param {Pt} b @param {number} [k]
   */
  const attune = (b, k = 1) => {
    let s = line(
      arcPts(b, R - u(1.8), UP - TAU * 0.15, UP + TAU * 0.15),
      HOLY.mote,
      u(1.1),
      0.8 * k,
    );
    const hand = arcPts(b, R - u(1.2), TAU * 0.06, TAU * 0.16);
    s += line(hand, HUSH, u(1.8), 0.7 * k);
    s += line(hand, "#2a2f36", u(0.6), 0.6 * k);
    return over(s);
  };

  /**
   * The keel: a guard on the bottom rim, ±45°, more under you (Vital
   * Blessing). @param {Pt} b @param {number} [k] @param {number} [flare]
   */
  const keel = (b, k = 1, flare = 0) =>
    over(softArc(arcPts(b, GUARD_R, DOWN - TAU / 8, DOWN + TAU / 8), u(2), k, flare));

  /**
   * The sieve: the guard as five dots across the top rim; conditions fall
   * through it (Purifying Veil). `fall` 0..1 drops a mote from each dot.
   * @param {Pt} b @param {number} [k] @param {number} [fall]
   */
  const sieve = (b, k = 1, fall = 0) => {
    let s = "";
    for (let i = 0; i < 5; i++) {
      const a = UP + TAU * (-0.11 + 0.055 * i);
      const p = at(b, a, GUARD_R / R);
      s += disc(p[0], p[1], u(1.9), HOLY.light, 0.3 * k);
      s += disc(p[0], p[1], u(1.1), HOLY.light, 0.9 * k);
      s += disc(p[0], p[1], u(0.5), HOLY.core, k);
      if (fall > 0 && i % 2 === 0) {
        s += disc(p[0], p[1] + R * 0.55 * fall, u(0.9), HOLY.mote, 0.9 * (1 - fall));
      }
    }
    return over(s);
  };

  /**
   * The draft: three motes in a V above the head, between r+4 and r+6,
   * the sky open for the next enchantment (Air of Enchantment). `flare`
   * runs a thread from them down to the brass ring.
   * @param {Pt} b @param {number} [k] @param {number} [flare]
   */
  const draft = (b, k = 1, flare = 0) => {
    const pts = /** @type {Pt[]} */ ([
      at(b, UP - TAU * 0.07, (R + u(5.8)) / R),
      at(b, UP, (R + u(4.2)) / R),
      at(b, UP + TAU * 0.07, (R + u(5.8)) / R),
    ]);
    let s = "";
    for (const p of pts) {
      s += disc(p[0], p[1], u(2.2), HOLY.light, 0.25 * k * (1 + flare));
      s += disc(p[0], p[1], u(1.2), HOLY.mote, 0.9 * k);
      s += disc(p[0], p[1], u(0.5), HOLY.core, k);
    }
    s += line([pts[0], pts[1], pts[2]], HOLY.light, u(0.8), 0.35 * k);
    if (flare > 0) {
      const ring = at(b, UP, (R + u(3.25)) / R);
      s += line([pts[1], ring], HOLY.core, u(1.2), 0.9 * flare);
    }
    return over(s);
  };

  /**
   * Zealous Benediction's return: seven energy's worth of motes flying
   * from the ally's chest back to the Monk's hand after the pour, the
   * healing board's return with one more mote. @param {Pt} ally @param {Pt} monk @param {Rnd} rnd @param {number} [k]
   */
  const zeal = (ally, monk, rnd, k = 1) =>
    K.moteThread(
      chest(ally),
      /** @type {Pt} */ ([monk[0] + R * 0.9, monk[1] - R * 0.5]),
      4,
      rnd,
      k,
    );

  /** The hook going: thin and fading, `t` 0..1. @param {Pt} b @param {number} t @param {boolean} [long] */
  const hookFading = (b, t, long = false) => hook(b, { k: 1 - t * 0.75, long });

  return {
    ...K,
    BLOOD,
    HUSH,
    drop,
    hook,
    turn,
    patch,
    knot,
    pull,
    barrier,
    attune,
    keel,
    sieve,
    draft,
    zeal,
    hookFading,
  };
};
