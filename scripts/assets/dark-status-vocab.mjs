// The Dark marks worn on a body and the Blood Magic takes that are not a
// strike: Necromancer slice 2 of #5273, built on the Dark vocabulary of
// `dark-study-vocab.mjs` (#5332's smoke, droplet, life thread, pulse).
// Each worn mark returns what lies under the body (`under`: the pool) and
// what sits on and round it (`over`: the leech, a collar, a ring, a bound
// hand), as the Holy and Earth statuses boards did, so a body can wear
// several at once and the stack can be judged.
//
// The Dark hex is a leech: a smoke parasite whose head sits on the right
// shoulder slot (the hex's place since Rodgort's Mark) and whose body curls
// down the outside of the flank, a maroon bead in its head, over a smoke
// pool under the feet. The renderer's violet halo stays the read of
// "hexed"; the leech says Dark, and a second mark at a second place says
// which hex. Nothing reaches past r+6, the bodies' outer limit, so the
// health bar at r+8 is never touched.
//
// Two lights. Anything drawn ON the body is lit along its upper edge with
// the pale violet, always: the body is dark on every floor, and smoke on it
// is invisible otherwise (the claws of #5332 did the same). Anything on the
// GROUND (the pool, the bond, the leech off the rim) takes that rim only on
// dark floors, `rimOn` (#5289's rule).
//
// Every hex that takes answers the same way, the bite: the mark pulses once
// and three beads are drawn out of the chest into it. Nothing is drawn
// from the hex's caster, who may be across the map. Smoke never rises: a
// mark ends by sliding down into its pool, and the pool thins out.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { darkVocab } from "./dark-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */

export const darkStatusVocab = (/** @type {number} */ S) => {
  const D = darkVocab(S);
  const {
    u,
    BODY,
    TAU,
    DARK,
    ellipse,
    tendril,
    droplet,
    darkPulse,
    darkSmoke,
    smokePool,
    drips,
    lifeThread,
    burst,
    hand,
    chest,
    head,
    sacrifice,
  } = D;
  const R = BODY * S;
  const BRASS = "#c9a24a";
  const LIT = DARK.rim;

  /** A point on the body at `ang` (0 = right, y down), `k` radii out. */
  const at = (/** @type {Pt} */ b, /** @type {number} */ ang, /** @type {number} */ k) =>
    /** @type {Pt} */ ([b[0] + Math.cos(ang) * R * k, b[1] + Math.sin(ang) * R * k]);
  /** The right shoulder slot's centre: x 1.05 r, y -0.95 r (Air board, #5293). @param {Pt} b */
  const slot = (b) => /** @type {Pt} */ ([b[0] + R * 1.05, b[1] - R * 0.95]);
  /** The left (casting) hand: x -0.95 r, y 0.1 r. @param {Pt} b */
  const offHand = (b) => /** @type {Pt} */ ([b[0] - R * 0.95, b[1] + R * 0.1]);
  /** The pool's centre under a body. @param {Pt} b */
  const poolAt = (b) => /** @type {Pt} */ ([b[0], b[1] + R * 0.62]);
  /** The lit rim on dark floors (#5289) for ground shapes. */
  const rimOn = { value: false };

  /** An ellipse outline. @param {Pt} c */
  const ring = (
    c,
    /** @type {number} */ rx,
    /** @type {number} */ ry,
    /** @type {string} */ stroke,
    /** @type {number} */ w,
    /** @type {number} */ a,
  ) =>
    `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${stroke}" stroke-width="${f(w)}" stroke-opacity="${f(a)}"/>`;
  /** An elliptical arc from `a0` to `a1` (radians, y down). @param {Pt} c */
  const arc = (
    c,
    /** @type {number} */ rx,
    /** @type {number} */ ry,
    /** @type {number} */ a0,
    /** @type {number} */ a1,
    /** @type {string} */ stroke,
    /** @type {number} */ w,
    /** @type {number} */ a,
  ) => {
    const p0 = [c[0] + Math.cos(a0) * rx, c[1] + Math.sin(a0) * ry],
      p1 = [c[0] + Math.cos(a1) * rx, c[1] + Math.sin(a1) * ry];
    const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
    return `<path d="M ${f(p0[0])} ${f(p0[1])} A ${f(rx)} ${f(ry)} 0 ${String(large)} 1 ${f(p1[0])} ${f(p1[1])}" fill="none" stroke="${stroke}" stroke-width="${f(w)}" stroke-opacity="${f(a)}" stroke-linecap="round"/>`;
  };
  /** A smoke stroke on the body: deep under, smoke over, lit along its upper edge, always. @param {Pt[]} pts */
  const litLine = (pts, /** @type {number} */ w, a = 1) =>
    line(pts, DARK.deep, w * 1.7, 0.6 * a) +
    line(pts, DARK.smoke, w, 0.95 * a) +
    line(
      pts.map((p) => /** @type {Pt} */ ([p[0] - w * 0.25, p[1] - w * 0.3])),
      LIT,
      w * 0.38,
      0.85 * a,
    );
  /** A smoke disc on the body, lit on its upper left, always. @param {Pt} p */
  const litDisc = (p, /** @type {number} */ r, a = 1) =>
    disc(p[0], p[1], r * 1.35, DARK.deep, 0.5 * a) +
    disc(p[0], p[1], r, DARK.smoke, 0.95 * a) +
    disc(p[0] - r * 0.3, p[1] - r * 0.3, r * 0.45, LIT, 0.8 * a);
  /** A smoke disc on the ground: the rim only when `rimOn`. @param {Pt} p */
  const groundDisc = (p, /** @type {number} */ r, a = 1) =>
    disc(p[0], p[1], r * 1.35, DARK.deep, 0.45 * a) +
    disc(p[0], p[1], r, DARK.smoke, 0.9 * a) +
    (rimOn.value ? disc(p[0] - r * 0.3, p[1] - r * 0.3, r * 0.45, LIT, 0.6 * a) : "");

  // ---- the pool and the leech ------------------------------------------------------

  /**
   * The smoke pool under a hexed body: 1.6 r wide, 1.16 r tall, so its sides
   * and a 3 u crescent show past the rim. `k` is its growth, `a` its fade.
   * @param {Pt} b
   */
  const pool = (b, k = 1, a = 1) => {
    const c = poolAt(b),
      rx = R * 0.8 * (0.4 + 0.6 * k),
      ry = R * 0.58 * (0.4 + 0.6 * k);
    let s =
      ellipse(c, rx * 1.15, ry * 1.15, DARK.deep, 0.4 * a) +
      ellipse(c, rx, ry, DARK.smoke, 0.75 * a) +
      ellipse(c, rx * 0.5, ry * 0.45, DARK.deep, 0.55 * a);
    if (rimOn.value) s += ring(c, rx, ry, LIT, u(1.1), 0.55 * a);
    return s;
  };

  /**
   * The leech: a smoke head with a maroon bead in it on the slot, and a body
   * of four thinning segments curling down the OUTSIDE of the right flank,
   * from the slot to the waist, hugging the rim. `k` grows it in at the
   * cast, `a` fades it, `pulse` is the bite's flare (0..1), `maw` adds Soul
   * Leech's teeth, `size` scales it (Life Transfer's is 1.3), `slide` is the
   * end beat, the whole thing sliding down into the pool.
   * @param {Pt} b @param {{ k?: number, a?: number, pulse?: number, maw?: boolean, size?: number, slide?: number }} [o]
   */
  const leech = (b, o = {}) => {
    const k = o.k ?? 1,
      a = o.a ?? 1,
      size = o.size ?? 1,
      slide = o.slide ?? 0;
    const h0 = slot(b);
    const h = /** @type {Pt} */ ([h0[0] + slide * R * 0.1, h0[1] + slide * R * 1.45]);
    const hr = u(4.4) * size * (0.55 + 0.45 * k);
    let s = "";
    // the body: segments down the outside of the flank, at 1.12 r, thinning
    const n = 4;
    const a0 = -TAU / 8, // the slot's angle
      a1 = TAU / 10; // just below the waist
    for (let i = n; i >= 1; i--) {
      const t = i / n;
      const an = a0 + (a1 - a0) * t * k * (1 - slide * 0.5);
      const p = at(b, an, 1.12 * (1 - slide * 0.25));
      p[1] += slide * R * 0.9;
      const r = hr * (0.95 - t * 0.55);
      s += groundDisc(p, r, a * (1 - t * 0.25));
    }
    // the head
    s += groundDisc(h, hr, a);
    s += droplet([h[0] + hr * 0.12, h[1] + hr * 0.15], 1.3 * size, [0, 1], 0, a * k);
    if (o.maw) {
      const tooth = (/** @type {number} */ x, /** @type {number} */ len) =>
        poly(
          [
            [x - u(0.9), h[1] + hr * 0.5],
            [x + u(0.9), h[1] + hr * 0.5],
            [x, h[1] + hr * 0.5 + len],
          ],
          DARK.deep,
          0.98 * a,
        ) +
        line(
          [
            [x - u(0.9), h[1] + hr * 0.5],
            [x, h[1] + hr * 0.5 + len],
          ],
          LIT,
          u(0.5),
          0.7 * a,
        );
      s +=
        tooth(h[0] - hr * 0.55, u(2.6)) +
        tooth(h[0] - hr * 0.05, u(3)) +
        tooth(h[0] + hr * 0.45, u(2.6));
      s += disc(h[0], h[1] - hr * 0.25, u(1), DARK.pulse, 0.85 * a);
    }
    if (o.pulse) s += darkPulse(h, 7 * o.pulse, a);
    return s;
  };

  /** The Dark hex worn plain: pool under, leech over. @param {Pt} b @param {Parameters<typeof leech>[1]} [o] */
  const hex = (b, o = {}) =>
    /** @type {Mark} */ ({ under: pool(b, o.k ?? 1, o.a ?? 1), over: leech(b, o) });

  /**
   * The bite every taking hex answers with: `n` beads drawn out of the
   * chest toward `to` (the mark's point) along a short lit thread, at `t`.
   * @param {Pt} b @param {Pt} to @param {Rnd} rnd
   */
  const bite = (b, to, rnd, t = 0.6, n = 3) => {
    const c = chest(b);
    let s = litLine([c, [(c[0] + to[0]) / 2, (c[1] + to[1]) / 2 + u(1.5)], to], u(2), 0.8);
    for (let i = 0; i < n; i++) {
      const q = Math.min(1, Math.max(0, t - i * 0.22 + (rnd() - 0.5) * 0.08));
      const p = /** @type {Pt} */ ([
        c[0] + (to[0] - c[0]) * q,
        c[1] + (to[1] - c[1]) * q + Math.sin(q * Math.PI) * u(1.5),
      ]);
      const d = /** @type {Pt} */ ([to[0] - c[0], to[1] - c[1]]);
      const L = Math.hypot(d[0], d[1]) || 1;
      s += droplet(p, 1.3, [d[0] / L, d[1] / L], 0.3 + q * 0.5);
    }
    return s;
  };

  /**
   * The end beat of a worn Dark mark: the leech slides down into the pool,
   * which spreads thin, `t` 0..1. Nothing rises.
   * @param {Pt} b @param {Parameters<typeof leech>[1]} [o]
   */
  const sink = (b, /** @type {number} */ t, o = {}) =>
    /** @type {Mark} */ ({
      under: pool(b, 1 + t * 0.35, 1 - t * 0.7),
      over: leech(b, { ...o, slide: t, a: 1 - t * 0.8, k: 1 - t * 0.4 }),
    });

  // ---- the second marks: what says which hex ---------------------------------------

  /**
   * Life Siphon's drain: beads drawn along a short lit thread from the chest
   * into the leech, always, phase `t`. `w` 1 for Siphon, 2 for Transfer.
   * @param {Pt} b
   */
  const siphon = (b, t = 0, w = 1, a = 1) => {
    const c = chest(b),
      to = slot(b);
    let s = litLine(
      [c, [c[0] + (to[0] - c[0]) * 0.5, c[1] + (to[1] - c[1]) * 0.5 + u(1.5)], to],
      u(1.6 + 0.8 * (w - 1)),
      0.85 * a,
    );
    for (let i = 0; i < 3; i++) {
      const q = (t + i / 3) % 1;
      const p = /** @type {Pt} */ ([
        c[0] + (to[0] - c[0]) * q,
        c[1] + (to[1] - c[1]) * q + Math.sin(q * Math.PI) * u(1.5),
      ]);
      s += droplet(p, 1.2 + 0.3 * (w - 1), [0.7, -0.7], 0.25, a);
      if (w > 1) s += droplet([p[0] - u(2), p[1] + u(1.6)], 1.1, [0.7, -0.7], 0.25, a);
    }
    return s;
  };

  /**
   * Spoil Victor's collar: a smoke band round the neck, 1.1 r wide, lit
   * along its top, that tightens at the trigger (`tight` 0..1) and squeezes
   * two beads down.
   * @param {Pt} b
   */
  const collar = (b, tight = 0, a = 1) => {
    const c = /** @type {Pt} */ ([b[0], b[1] - R * 0.5]),
      rx = R * 0.74 * (1 - tight * 0.18),
      ry = R * 0.22;
    const w = u(3) * (1 + tight * 0.35);
    let s =
      ring(c, rx, ry, DARK.deep, w * 1.6, 0.55 * a) + ring(c, rx, ry, DARK.smoke, w, 0.95 * a);
    s += arc(c, rx, ry, Math.PI + 0.15, TAU - 0.15, LIT, w * 0.4, 0.85 * a); // the lit top
    s += arc(c, rx, ry, 0.2, Math.PI - 0.2, DARK.deep, w * 0.3, 0.8 * a); // the dark under-line
    // the knot at the front
    const kn = /** @type {Pt} */ ([c[0], c[1] + ry]);
    s +=
      disc(kn[0], kn[1], w * 0.95, DARK.deep, 0.95 * a) +
      disc(kn[0], kn[1], w * 0.42, DARK.maroon, 0.95 * a) +
      disc(kn[0] - w * 0.15, kn[1] - w * 0.15, w * 0.15, DARK.maroonLit, 0.9 * a);
    if (tight > 0) {
      s += darkPulse(kn, 5.5 * tight, a);
      s +=
        droplet([kn[0] - u(2.2), kn[1] + u(4.5) * tight], 1.1, [0, 1], 0.4 * tight, a) +
        droplet([kn[0] + u(2.8), kn[1] + u(6.5) * tight], 1.1, [0, 1], 0.5 * tight, a);
    }
    return s;
  };

  /**
   * Mark of Fury's ring: an open smoke ring on the chest, 5.5 u, lit on its
   * upper left, a maroon bead at its top: a target, struck. `broken` 0..1
   * is the end, the ring in three arcs falling.
   * @param {Pt} b
   */
  const furyRing = (b, broken = 0, a = 1) => {
    const c = chest(b),
      r = u(5.5);
    const w = u(2);
    if (broken === 0) {
      let s = ring(c, r, r, DARK.deep, w * 1.7, 0.55 * a) + ring(c, r, r, DARK.smoke, w, 0.95 * a);
      s += arc(c, r, r, Math.PI * 0.95, Math.PI * 1.75, LIT, w * 0.4, 0.9 * a);
      s += droplet([c[0], c[1] - r], 1.3, [0, 1], 0, a);
      return s;
    }
    let s = "";
    for (let i = 0; i < 3; i++) {
      const a0 = (i / 3) * TAU - TAU / 4 + 0.25,
        a1 = a0 + TAU / 3 - 0.5;
      const dy = broken * u(7) * (1 + i * 0.3),
        dx = (i - 1) * broken * u(3.5);
      const cc = /** @type {Pt} */ ([c[0] + dx, c[1] + dy]);
      s +=
        arc(cc, r, r, a0, a1, DARK.deep, w * 1.5, 0.5 * (1 - broken * 0.6) * a) +
        arc(cc, r, r, a0, a1, DARK.smoke, w, (1 - broken * 0.6) * a) +
        arc(cc, r, r, a0, a0 + 0.5, LIT, w * 0.4, (1 - broken * 0.6) * a);
    }
    return s;
  };

  /**
   * Mark of Subversion's bound hand: three smoke loops round the off hand,
   * lit along their tops, and a deep knot with a bead. `flash` 0..1 is the
   * trigger, the failed spell's dark palm and beads falling from the hand.
   * @param {Pt} b
   */
  const boundHand = (b, flash = 0, a = 1) => {
    const h = offHand(b);
    let s = "";
    const rx = u(4),
      ry = u(1.6);
    for (let i = 0; i < 3; i++) {
      const c = /** @type {Pt} */ ([h[0], h[1] - u(2.6) + i * u(2.6)]);
      s +=
        ring(c, rx, ry, DARK.deep, u(2.4), 0.55 * a) +
        ring(c, rx, ry, DARK.smoke, u(1.4), 0.95 * a) +
        arc(c, rx, ry, Math.PI + 0.2, TAU - 0.2, LIT, u(0.6), 0.85 * a);
    }
    const kn = /** @type {Pt} */ ([h[0] + u(3.6), h[1]]);
    s +=
      disc(kn[0], kn[1], u(1.9), DARK.deep, 0.95 * a) +
      disc(kn[0], kn[1], u(0.8), DARK.maroon, 0.95 * a) +
      disc(kn[0] - u(0.4), kn[1] - u(0.4), u(0.3), DARK.maroonLit, 0.9 * a);
    if (flash > 0) {
      s += darkPulse(h, 6.5 * flash, a);
      s +=
        droplet([h[0] - u(1), h[1] + u(5.5) * flash], 1.1, [0, 1], 0.5 * flash, a) +
        droplet([h[0] + u(1.8), h[1] + u(8.5) * flash], 1.1, [0, 1], 0.6 * flash, a);
    }
    return s;
  };

  /**
   * Blood Bond's bond: a low smoke tendril along the ground between the
   * pools of the hexed bodies, a bead sliding along it at `t`. Ground art.
   * @param {Pt[]} bodies @param {Rnd} rnd
   */
  const bond = (bodies, rnd, t = 0.3, a = 1) => {
    let s = "";
    for (let i = 0; i + 1 < bodies.length; i++) {
      const p = poolAt(bodies[i]),
        q = poolAt(bodies[i + 1]);
      const mid = /** @type {Pt} */ ([
        (p[0] + q[0]) / 2 + (rnd() - 0.5) * u(4),
        (p[1] + q[1]) / 2 + u(4),
      ]);
      s += tendril([p, mid, q], 2.2, 0.85 * a, rimOn.value);
      const k = (t + i * 0.5) % 1;
      const bead =
        k < 0.5
          ? [p[0] + (mid[0] - p[0]) * k * 2, p[1] + (mid[1] - p[1]) * k * 2]
          : [mid[0] + (q[0] - mid[0]) * (k - 0.5) * 2, mid[1] + (q[1] - mid[1]) * (k - 0.5) * 2];
      s += droplet(/** @type {Pt} */ (bead), 1.4, [1, 0], 0.2, a);
    }
    return s;
  };

  /**
   * Blood Bond's gift: when an ally hits a bonded foe, a bead runs along
   * the ground from the foe's pool to the ally's feet and a lit pulse
   * beats there, `t` 0..1.
   * @param {Pt} foe @param {Pt} ally @param {Rnd} rnd
   */
  const gift = (foe, ally, rnd, t = 1) => {
    const p = poolAt(foe),
      q = D.feet(ally);
    const mid = /** @type {Pt} */ ([
      (p[0] + q[0]) / 2 + (rnd() - 0.5) * u(3),
      (p[1] + q[1]) / 2 + u(2),
    ]);
    let s = tendril([p, mid, q], 1.6, 0.6 * Math.min(1, 2 - t * 2 + 0.3), rimOn.value);
    const k = Math.min(1, t);
    s += droplet(
      [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k],
      1.4,
      [q[0] - p[0] > 0 ? 1 : -1, 0],
      0.4,
    );
    if (t >= 1)
      s +=
        disc(q[0], q[1], u(4.5), DARK.maroonLit, 0.35) +
        disc(q[0], q[1], u(2.2), DARK.maroonLit, 0.75);
    return s;
  };

  // ---- the marks on a friend ------------------------------------------------------

  /**
   * Vampiric Spirit's beads: three maroon droplets on a flat orbit round the
   * chest, each trailing a lit wisp, phase `t`; the only Dark mark worn by a
   * friend that is blood.
   * @param {Pt} b
   */
  const spiritBeads = (b, t = 0, a = 1) => {
    const c = chest(b);
    let s = "";
    for (let i = 0; i < 3; i++) {
      const an = t * TAU + (i / 3) * TAU;
      const p = /** @type {Pt} */ ([
        c[0] + Math.cos(an) * R * 0.62,
        c[1] + Math.sin(an) * R * 0.22,
      ]);
      const tail = /** @type {Pt} */ ([
        c[0] + Math.cos(an - 0.6) * R * 0.62,
        c[1] + Math.sin(an - 0.6) * R * 0.22,
      ]);
      const front = Math.sin(an) > -0.2;
      s +=
        litLine([tail, p], u(1.6), (front ? 0.8 : 0.5) * a) +
        droplet(p, 1.5, [1, 0], 0, (front ? 1 : 0.7) * a);
    }
    return s;
  };

  /**
   * Jaundiced Gaze's mark on the caster: a green bead at the casting hand
   * with two green wisps hanging off it; the next enchantment comes cheap.
   * @param {Pt} b
   */
  const jaundiceMark = (b, a = 1) => {
    const h = offHand(b);
    let s = tendril(
      [h, [h[0] - u(2.5), h[1] + u(4.5)], [h[0] - u(1), h[1] + u(9)]],
      1.6,
      0.7 * a,
      false,
    )
      .replaceAll(DARK.smoke, DARK.greenDeep)
      .replaceAll(DARK.deep, DARK.greenDeep);
    s += tendril(
      [h, [h[0] + u(2.5), h[1] + u(4)], [h[0] + u(1.5), h[1] + u(7.5)]],
      1.3,
      0.6 * a,
      false,
    )
      .replaceAll(DARK.smoke, DARK.greenDeep)
      .replaceAll(DARK.deep, DARK.greenDeep);
    s +=
      disc(h[0], h[1], u(3.6), DARK.greenDeep, 0.95 * a) +
      disc(h[0], h[1], u(2.6), DARK.green, 0.95 * a) +
      disc(h[0] - u(0.9), h[1] - u(0.9), u(1), "#d6e8a8", 0.9 * a);
    return s;
  };

  // ---- the takes ---------------------------------------------------------------------

  /**
   * Strip Enchantment's tear: the brass ring at r+3.25 split in two arcs
   * that lift off (`k` 0..1), each wrapped in smoke, and dissolve.
   * @param {Pt} b @param {Rnd} rnd
   */
  const tear = (b, /** @type {number} */ k, rnd) => {
    const r = R + 3.25 * S;
    let s = "";
    for (const side of [-1, 1]) {
      const c = /** @type {Pt} */ ([b[0] + side * k * u(7), b[1] + k * u(5)]);
      const a0 = side > 0 ? -TAU / 4 + 0.25 : TAU / 4 + 0.25,
        a1 = a0 + TAU / 2 - 0.5;
      s +=
        arc(c, r, r, a0, a1, DARK.deep, u(3.6), 0.55 * k) +
        arc(c, r, r, a0, a1, BRASS, u(2), 1 - k * 0.55);
      const am = (a0 + a1) / 2;
      const m = /** @type {Pt} */ ([c[0] + Math.cos(am) * r, c[1] + Math.sin(am) * r]);
      s += darkSmoke(m, 1, m[1] + u(10), rnd, 0.35 + k * 0.5, rimOn.value, 0.85);
    }
    for (let i = 0; i < 3; i++)
      s += droplet(
        [b[0] + (rnd() - 0.5) * R, b[1] + R * 0.3 + rnd() * R * 0.6 * k],
        1.1,
        [0, 1],
        0.3 * k,
        k,
      );
    return s;
  };

  /**
   * Jaundiced Gaze's lift: the enchantment ring pulled off the target and
   * down the beam toward the caster's eyes, going green as it goes, `k` 0..1.
   * @param {Pt} b @param {Pt} eyesAt
   */
  const jaundice = (b, eyesAt, /** @type {number} */ k) => {
    const r0 = R + 3.25 * S;
    const r = r0 * (1 - k * 0.65);
    const c = /** @type {Pt} */ ([b[0] + (eyesAt[0] - b[0]) * k, b[1] + (eyesAt[1] - b[1]) * k]);
    const ry = r * (1 - k * 0.55);
    return (
      ring(c, r, ry, DARK.deep, u(3), 0.55) +
      ring(c, r, ry, BRASS, u(2), 1 - k) +
      ring(c, r, ry, DARK.green, u(2), k)
    );
  };

  /**
   * Oppressive Gaze's press: a smoke slab over a body coming down (`k` 0..1)
   * from above the head to the shoulders, lit along its top, where it
   * squirts smoke down the flanks. At `k` 1 the body is under it.
   * @param {Pt} b @param {Rnd} rnd
   */
  const press = (b, /** @type {number} */ k, rnd, a = 1) => {
    const cy = b[1] - R * (1.45 - 0.85 * k);
    const rx = R * 0.98,
      ry = R * 0.24;
    let s =
      ellipse([b[0], cy + u(1.2)], rx * 1.1, ry * 1.3, DARK.deep, 0.55 * a) +
      ellipse([b[0], cy], rx, ry, DARK.smoke, 0.95 * a) +
      ellipse([b[0], cy - ry * 0.3], rx * 0.7, ry * 0.4, DARK.deep, 0.45 * a) +
      arc([b[0], cy], rx, ry, Math.PI + 0.1, TAU - 0.1, LIT, u(1.1), 0.85 * a);
    if (k > 0.6) {
      const q = (k - 0.6) / 0.4;
      s += darkSmoke([b[0] - rx * 0.9, cy], 1, b[1] + R * 1.1, rnd, q * 0.7, rimOn.value, a);
      s += darkSmoke([b[0] + rx * 0.9, cy], 1, b[1] + R * 1.1, rnd, q * 0.7, rimOn.value, a);
    }
    return s;
  };

  /**
   * Barbed Signet's barbs: `n` deep-violet hooked spikes stuck in a body's
   * flanks (`k` 1) or flying to it (`k` < 1, streaked from `from`), each lit
   * along its back, drips running from each wound once in.
   * @param {Pt} b @param {Rnd} rnd @param {Pt} [from]
   */
  const barbs = (b, rnd, k = 1, from, n = 3) => {
    let s = "";
    const angs = [-0.55, 0.3, 2.65];
    for (let i = 0; i < n; i++) {
      const an = angs[i % angs.length];
      const tip = at(b, an, 0.68);
      const out = at(b, an, 1.36);
      let p = tip,
        q = out;
      if (k < 1 && from) {
        const mx = from[0] + (out[0] - from[0]) * k,
          my = from[1] + (out[1] - from[1]) * k - Math.sin(k * Math.PI) * u(10);
        const d = /** @type {Pt} */ ([out[0] - from[0], out[1] - from[1]]);
        const L = Math.hypot(d[0], d[1]) || 1;
        q = [mx, my];
        p = [mx + (d[0] / L) * u(7), my + (d[1] / L) * u(7)];
        s += line([[mx - (d[0] / L) * u(9), my - (d[1] / L) * u(9)], q], DARK.smoke, u(1.6), 0.55);
      }
      const d = /** @type {Pt} */ ([p[0] - q[0], p[1] - q[1]]);
      const L = Math.hypot(d[0], d[1]) || 1;
      const nx = -d[1] / L,
        ny = d[0] / L;
      const hook = /** @type {Pt} */ ([
        q[0] + nx * u(2.8) + (d[0] / L) * u(1.8),
        q[1] + ny * u(2.8) + (d[1] / L) * u(1.8),
      ]);
      const pts = /** @type {Pt[]} */ ([
        p,
        [q[0] + nx * u(1.4), q[1] + ny * u(1.4)],
        hook,
        [q[0] - nx * u(1.4), q[1] - ny * u(1.4)],
      ]);
      s += poly(pts, DARK.deep, 0.98);
      s += line([p, [q[0] - nx * u(0.7), q[1] - ny * u(0.7)]], LIT, u(0.9), 0.9);
      if (k >= 1) s += drips([tip[0], tip[1] + u(1)], 1, rnd, 4 + rnd() * 3);
    }
    return s;
  };

  /** A plain hit on a body (an ally's attack): a white pin and a short ring. @param {Pt} b */
  const hit = (b) =>
    disc(b[0], b[1] - R * 0.2, u(3), "#ffffff", 0.9) +
    ring([b[0], b[1] - R * 0.2], u(7), u(7), "#ffffff", u(1), 0.5);

  /** The condition cue of a bleeding body, as `body-conditions.ts` draws it: drops off the bottom edge. @param {Pt} b @param {Rnd} rnd */
  const bleedCue = (b, rnd) => drips([b[0], b[1] + R * 0.9], 2, rnd, 5, 0.9);
  /** The poison cue: bubbles rising from the upper flanks, green. @param {Pt} b */
  const poisonCue = (b) =>
    disc(b[0] - R * 0.85, b[1] - R * 0.55, u(1.6), DARK.green, 0.9) +
    disc(b[0] - R * 0.7, b[1] - R * 0.95, u(1.1), DARK.green, 0.8) +
    disc(b[0] + R * 0.85, b[1] - R * 0.5, u(1.4), DARK.green, 0.9);

  // ---- Blood Magic enchantments, the price, orders and wells (board B) ----------------
  //
  // The Dark enchantment is a vein: the caster's own blood put to work, a
  // maroon cord from the heart to the casting hand over the upper left of
  // the body, under the renderer's brass ring. The hex is a thing attached
  // on the right; the enchantment is the body's own, on the left. Energy
  // is the pale violet (`DARK.pulse`), never blue: blue is the ally ring.
  // Every sacrifice is paid the same way, the price: droplets fall from the
  // casting hand into the pool, which darkens, before the cast's smoke.

  const PALE = DARK.pulse;
  const PALE_LIT = "#f1eaff";
  const GOLD = "#ffd76a";
  const VIOLET_POOL = "#a77bff";

  /** @param {Pt} a @param {Pt} b @param {number} t */
  const lerp = (a, b, t) =>
    /** @type {Pt} */ ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);

  /** A pale bead: energy, as the droplet is health. @param {Pt} p */
  const paleBead = (p, r = 1.3, a = 1) =>
    disc(p[0], p[1], u(r) * 1.15, DARK.smoke, 0.85 * a) +
    disc(p[0], p[1], u(r) * 0.85, PALE, a) +
    disc(p[0] - u(r) * 0.3, p[1] - u(r) * 0.3, u(r) * 0.3, "#ffffff", 0.8 * a);

  /** The vein's path: chest, a bowed middle, the casting hand. @param {Pt} b */
  const veinPath = (b) => {
    const c = chest(b),
      h = offHand(b);
    const m = /** @type {Pt} */ ([(c[0] + h[0]) / 2 - R * 0.05, (c[1] + h[1]) / 2 - R * 0.22]);
    return /** @type {[Pt, Pt, Pt]} */ ([c, m, h]);
  };
  /** A point `t` along the vein, 0 the chest, 1 the hand. @param {Pt} b @param {number} t */
  const veinAt = (b, t) => {
    const [c, m, h] = veinPath(b);
    return t < 0.5 ? lerp(c, m, t * 2) : lerp(m, h, (t - 0.5) * 2);
  };

  /**
   * The Dark enchantment worn plain: the vein. `energy` draws it pale (the
   * wearer gains energy), `w` its width in units (Blood is Power's is 1.7),
   * `k` grows it in from the chest, `a` fades it, `beads` puts that many
   * beads on it at phase `t`, running in toward the heart (`inward`, a gain)
   * or out toward the hand (a payment).
   * @param {Pt} b
   * @param {{ k?: number, a?: number, w?: number, energy?: boolean, beads?: number, t?: number, inward?: boolean }} [o]
   */
  const vein = (b, o = {}) => {
    const k = o.k ?? 1,
      a = o.a ?? 1,
      w = u(o.w ?? 1.1);
    const col = o.energy ? PALE : DARK.maroon,
      deep = o.energy ? DARK.smoke : DARK.maroonDeep,
      lit = o.energy ? PALE_LIT : DARK.maroonLit;
    const [c, m, h] = veinPath(b);
    const pts =
      k >= 1 ? [c, m, h] : k > 0.5 ? [c, m, lerp(m, h, (k - 0.5) * 2)] : [c, lerp(c, m, k * 2)];
    let s =
      line(pts, deep, w * 1.8, 0.75 * a) +
      line(pts, col, w, 0.95 * a) +
      line(
        pts.map((p) => /** @type {Pt} */ ([p[0] - u(0.35), p[1] - u(0.5)])),
        lit,
        w * 0.35,
        0.75 * a,
      );
    // the heart, where the vein meets the chest
    s += disc(c[0], c[1], w * 1.15, deep, 0.9 * a) + disc(c[0], c[1], w * 0.7, col, a);
    const n = o.beads ?? 0;
    for (let i = 0; i < n; i++) {
      const ph = ((o.t ?? 0) + i / n) % 1;
      const p = veinAt(b, o.inward === false ? ph : 1 - ph);
      s += o.energy ? paleBead(p, 1.3, a) : droplet(p, 1.3, [0, 1], 0, a);
    }
    return s;
  };

  /**
   * The price: `n` droplets falling from the casting hand into the pool,
   * which darkens as they land; every sacrifice is paid the same way, before
   * the cast's smoke. `k` 0..1.
   * @param {Pt} b @param {number} n @param {Rnd} rnd
   */
  const price = (b, n, rnd, k = 1) =>
    /** @type {Mark} */ ({
      under: pool(b, 0.45 + 0.55 * k, 0.5 + 0.5 * k),
      over: sacrifice(offHand(b), n, rnd, k),
    });

  /** Awaken the Blood: the eyes lit maroon, a bead at each, lit above. @param {Pt} b */
  const awake = (b, a = 1) => {
    let s = "";
    for (const side of [-1, 1]) {
      const p = /** @type {Pt} */ ([b[0] + side * R * 0.3, b[1] - R * 0.58]);
      s +=
        disc(p[0], p[1], u(1.9), DARK.maroonDeep, 0.9 * a) +
        disc(p[0], p[1], u(1.3), DARK.maroon, a) +
        disc(p[0] - u(0.4), p[1] - u(0.5), u(0.5), DARK.maroonLit, 0.9 * a);
    }
    s += line(
      [
        [b[0] - R * 0.42, b[1] - R * 0.72],
        [b[0] + R * 0.42, b[1] - R * 0.72],
      ],
      DARK.maroonLit,
      u(0.6),
      0.55 * a,
    );
    return s;
  };

  /**
   * A thorn of smoke off the casting hand, pointing out and down, lit along
   * its upper edge, `len` units long; a droplet hangs from its tip when
   * `drop`.
   * @param {Pt} h @param {number} ang @param {number} len
   */
  const thorn = (h, ang, len, drop = false, a = 1) => {
    const tip = /** @type {Pt} */ ([h[0] + Math.cos(ang) * u(len), h[1] + Math.sin(ang) * u(len)]);
    const nx = -Math.sin(ang) * u(1.1),
      ny = Math.cos(ang) * u(1.1);
    let s =
      poly([[h[0] + nx, h[1] + ny], [h[0] - nx, h[1] - ny], tip], DARK.deep, 0.98 * a) +
      line([[h[0] - nx, h[1] - ny], tip], LIT, u(0.55), 0.75 * a);
    if (drop) s += droplet([tip[0], tip[1] + u(2.4)], 1.2, [0, 1], 0.15, a);
    return s;
  };
  /** Cultist's Fervor: three thorns on the casting hand, the middle one bleeding: every spell costs blood. @param {Pt} b */
  const thornHand = (b, a = 1) => {
    const h = offHand(b);
    return (
      thorn(h, TAU * 0.38, 3.2, false, a) +
      thorn(h, TAU * 0.47, 3.8, true, a) +
      thorn(h, TAU * 0.56, 3.2, false, a)
    );
  };
  /** Signet of Suffering's wait: one long thorn on the casting hand with a drop hanging from it: the next skill on a foe bleeds. @param {Pt} b */
  const waitingThorn = (b, a = 1) => thorn(offHand(b), TAU * 0.5, 5.2, true, a);

  /**
   * Demonic Flesh: a smoke mantle over the shoulders, lit along its top,
   * three ridges on it: flesh that bites the adjacent foes at every cast
   * on a foe. `k` grows it in.
   * @param {Pt} b
   */
  const mantle = (b, k = 1, a = 1) => {
    const a0 = -TAU * 0.44,
      a1 = -TAU * 0.06;
    const mid = (a0 + a1) / 2,
      half = ((a1 - a0) / 2) * k;
    let s =
      arc(b, R * 0.96, R * 0.96, mid - half, mid + half, DARK.deep, u(4.4), 0.8 * a) +
      arc(b, R * 0.96, R * 0.96, mid - half, mid + half, DARK.smoke, u(3), 0.95 * a) +
      arc(b, R * 1.05, R * 1.05, mid - half, mid + half, LIT, u(0.7), 0.7 * a);
    for (let i = 0; i < 3; i++) {
      const an = mid + (i - 1) * half * 0.6;
      const p = at(b, an, 0.96);
      s += groundDisc(p, u(2.2), a) + disc(p[0], p[1], u(0.7), DARK.maroon, 0.9 * a);
    }
    return s;
  };

  /** @typedef {"pin" | "bead" | "pulse"} OrderToken */
  /** An order's token at `p`: a white pin (Order of Pain), a maroon bead (Order of the Vampire), a pale pulse (Dark Fury). @param {Pt} p @param {OrderToken} token */
  const orderToken = (p, token, a = 1) =>
    token === "pin"
      ? disc(p[0], p[1], u(1.7), "#ffffff", 0.95 * a) +
        ring(p, u(3.4), u(3.4), "#ffffff", u(0.7), 0.6 * a)
      : token === "bead"
        ? droplet(p, 1.6, [0, 1], 0, a)
        : darkPulse(p, 4.5, a) + paleBead(p, 1.1, a);

  /**
   * An order: a smoke pennant hanging from the casting hand toward the pool,
   * tapering, lit along its left edge, with the order's token at its tip; an
   * order is called out to the whole party, so it hangs where the party
   * sees it. `k` lets it down.
   * @param {Pt} b @param {OrderToken} token
   */
  const pennant = (b, token, k = 1, a = 1) => {
    const h = offHand(b);
    const top = /** @type {Pt} */ ([h[0] - u(0.5), h[1] + u(1)]);
    const foot = /** @type {Pt} */ ([h[0] - R * 0.1, h[1] + R * 0.78 * k]);
    const w = u(3.2);
    let s =
      poly([[top[0] - w / 2, top[1]], [top[0] + w / 2, top[1]], foot], DARK.deep, 0.9 * a) +
      poly(
        [
          [top[0] - w * 0.36, top[1] + u(0.4)],
          [top[0] + w * 0.36, top[1] + u(0.4)],
          [foot[0], foot[1] - u(0.8)],
        ],
        DARK.smoke,
        0.95 * a,
      ) +
      line([[top[0] - w / 2, top[1]], foot], LIT, u(0.6), 0.75 * a);
    s += orderToken([foot[0], foot[1] + u(2.2)], token, a * k);
    return s;
  };

  /**
   * The order's beat on a party member's hit: at the foe `t`, hit by the
   * ally `al`. Pain: the hit's pin and three dark beads bursting from it.
   * Vampire: the pin and beads drawn out of the foe's chest along a short
   * thread into the ally's weapon hand. Fury: the pin and a pale pulse on
   * the ally's weapon hand. `k` 0..1.
   * @param {OrderToken} token @param {Pt} t @param {Pt} al @param {Rnd} rnd
   */
  const orderBeat = (token, t, al, rnd, k = 1) => {
    const h = hand(al, t);
    const c = chest(t);
    if (token === "pin") {
      let s = hit(t);
      for (let i = 0; i < 3; i++) {
        const an = -TAU * 0.3 + (i - 1) * 0.7 + (rnd() - 0.5) * 0.2;
        const d = u(3 + 7 * k);
        s += droplet(
          [c[0] + Math.cos(an) * d, c[1] + Math.sin(an) * d],
          1.3,
          [Math.cos(an), Math.sin(an)],
          0.3 * k,
          1 - 0.4 * k,
        );
      }
      return s;
    }
    if (token === "bead") return hit(t) + lifeThread(c, h, rnd, { k, thick: true });
    return hit(t) + darkPulse(h, 6 * k) + paleBead(h, 1.2);
  };

  /**
   * The gift: a smoke thread from the giver's hand `from` to the taker's
   * chest `to` with pale beads on it (energy) or droplets (health), `k` how
   * far it has got.
   * @param {Pt} from @param {Pt} to @param {Rnd} rnd
   */
  const giftThread = (from, to, rnd, k = 1, energy = true, a = 1) => {
    const end = lerp(from, to, k);
    const mid = /** @type {Pt} */ ([
      (from[0] + end[0]) / 2 + (rnd() - 0.5) * u(3),
      (from[1] + end[1]) / 2 + u(2.5) * k,
    ]);
    let s =
      line([from, mid, end], DARK.deep, u(2.6), 0.55 * a) +
      line([from, mid, end], DARK.smoke, u(1.5), 0.9 * a) +
      line(
        [from, mid, end].map((p) => /** @type {Pt} */ ([p[0] - u(0.3), p[1] - u(0.5)])),
        LIT,
        u(0.45),
        0.6 * a,
      );
    const n = 4;
    for (let i = 0; i < n; i++) {
      const tt = ((i + 0.5) / n) * k;
      const p = tt < 0.5 ? lerp(from, mid, tt * 2) : lerp(mid, end, (tt - 0.5) * 2);
      s += energy ? paleBead(p, 1.2, a) : droplet(p, 1.2, [0, 1], 0, a);
    }
    if (k >= 1) s += darkPulse(to, 5, a);
    return s;
  };

  /**
   * The pool drunk: Offering of Blood. Pale beads drawn up out of the
   * pool along the vein into the heart, `k` 0..1, the pool thinning as
   * they go.
   * @param {Pt} b
   */
  const drunkPool = (b, k) =>
    /** @type {Mark} */ ({
      under: pool(b, 1, 1 - 0.7 * k),
      over:
        vein(b, { a: 0.6 + 0.4 * k }) +
        [0, 1, 2]
          .map((i) => paleBead(veinAt(b, Math.max(0, Math.min(1, 1 - k * 1.3 + i * 0.22))), 1.3))
          .join(""),
    });

  /**
   * A well, `r` units across, as the renderer draws every well (#4054: the
   * violet pool, its rim, short wisps rising) plus the Blood signature: the
   * corpse's blood as a maroon heart, a shallow dome in the pool's centre
   * lit on its upper left. `gold` adds the elite edge at the rim (the first
   * second of Well of Power), `k` grows the heart in, `wisp` the wisps'
   * phase 0..1.
   * @param {Pt} c @param {number} r @param {{ k?: number, a?: number, gold?: boolean, wisp?: number, heart?: number }} [o]
   */
  const wellPool = (c, r, o = {}) => {
    const k = o.k ?? 1,
      a = o.a ?? 1,
      rx = u(r),
      ry = u(r) * 0.56;
    let s =
      ellipse(c, rx, ry, VIOLET_POOL, 0.16 * a) + ring(c, rx, ry, VIOLET_POOL, u(1), 0.55 * a);
    if (o.gold) s += ring(c, rx + u(2.5), ry + u(1.6), GOLD, u(1.2), 0.7 * a);
    // the renderer's wisps: short strokes rising from the pool, fading
    const ph = o.wisp ?? 0.4;
    for (let i = 0; i < 5; i++) {
      const cyc = (ph + i / 5) % 1;
      const x = c[0] + ((i / 5) * 2 - 1 + 0.2) * rx * 0.6;
      const base = c[1] + ry * 0.3 - ry * 0.5 * cyc;
      s += line(
        [
          [x, base],
          [x, base - ry * 0.18],
        ],
        VIOLET_POOL,
        u(0.9),
        0.75 * Math.sin(Math.PI * cyc) * a,
      );
    }
    // the heart: a shallow maroon dome, lit upper left
    const hr = u(o.heart ?? 7) * k;
    s +=
      ellipse(c, hr * 1.25, hr * 0.8, DARK.maroonDeep, 0.8 * a) +
      ellipse(c, hr, hr * 0.62, DARK.maroon, 0.95 * a) +
      ellipse([c[0] - hr * 0.3, c[1] - hr * 0.22], hr * 0.4, hr * 0.2, DARK.maroonLit, 0.8 * a);
    if (rimOn.value) s += arc(c, rx, ry, TAU * 0.52, TAU * 0.86, LIT, u(1), 0.45 * a);
    return s;
  };

  /**
   * The well's gift: beads running along the ground from the heart `c` to
   * the ally's feet, a faint tendril under them; maroon for health, every
   * other one pale when `energy` (Well of Power). `t` the phase.
   * @param {Pt} c @param {Pt} ally @param {Rnd} rnd
   */
  const wellGift = (c, ally, rnd, t = 0.3, energy = false, a = 1) => {
    const q = poolAt(ally);
    const mid = /** @type {Pt} */ ([
      (c[0] + q[0]) / 2 + (rnd() - 0.5) * u(4),
      (c[1] + q[1]) / 2 + u(3),
    ]);
    let s = tendril([c, mid, q], 1.6, 0.6 * a, rimOn.value);
    for (let i = 0; i < 2; i++) {
      const k = (t + i * 0.5) % 1;
      const p = k < 0.5 ? lerp(c, mid, k * 2) : lerp(mid, q, (k - 0.5) * 2);
      s += energy && i === 1 ? paleBead(p, 1.3, a) : droplet(p, 1.3, [1, 0], 0.15, a);
    }
    return s;
  };

  /**
   * A burst along the ground: Signet of Agony's. A smoke sheet runs out
   * from the feet `c` to `r` units with a jagged deep rim and a few shards
   * past it; lit on its upper left on dark floors. Drawn under the bodies,
   * so the caster stays readable: the body burst is for strikes on a body.
   * @param {Pt} c @param {number} r @param {Rnd} rnd @param {number} [a]
   */
  const groundBurst = (c, r, rnd, a = 1) => {
    const rx = u(r),
      ry = rx * 0.56;
    const pts = /** @type {Pt[]} */ ([]);
    const n = 18;
    for (let i = 0; i < n; i++) {
      const an = (i / n) * TAU;
      const k = (i % 2 === 0 ? 1 : 0.9) * (0.95 + rnd() * 0.08);
      pts.push([c[0] + Math.cos(an) * rx * k, c[1] + Math.sin(an) * ry * k]);
    }
    let s =
      ellipse(c, rx * 0.97, ry * 0.97, DARK.smoke, 0.22 * a) +
      ellipse(c, rx * 0.6, ry * 0.6, DARK.deep, 0.18 * a) +
      line([...pts, pts[0]], DARK.deep, u(1.8), 0.7 * a) +
      line([...pts, pts[0]], DARK.smoke, u(0.8), 0.6 * a);
    for (let i = 0; i < 7; i++) {
      const an = rnd() * TAU;
      const d = /** @type {Pt} */ ([Math.cos(an), Math.sin(an) * 0.56]);
      s += line(
        [
          [c[0] + d[0] * rx * 0.86, c[1] + d[1] * rx * 0.86],
          [c[0] + d[0] * rx * (1.06 + rnd() * 0.1), c[1] + d[1] * rx * (1.06 + rnd() * 0.1)],
        ],
        DARK.deep,
        u(1.4),
        0.75 * a,
      );
    }
    if (rimOn.value) s += arc(c, rx, ry, TAU * 0.52, TAU * 0.86, LIT, u(1), 0.5 * a);
    return s;
  };

  /** The price returning: Blood Renewal's end. The pool draws in to the feet and the body's rim flashes lit maroon once, `k` 0..1. @param {Pt} b */
  const priceReturns = (b, k) =>
    /** @type {Mark} */ ({
      under: pool(b, 1 - 0.8 * k, 1 - 0.6 * k),
      over:
        vein(b, { a: 1 - 0.7 * k, beads: 3, t: 0.2, inward: true }) +
        ring(b, R * 1.02, R * 1.02, DARK.maroonLit, u(1.2 + 0.8 * k), 0.75 * Math.sin(Math.PI * k)),
    });

  return {
    u,
    R,
    BODY,
    TAU,
    DARK,
    BRASS,
    LIT,
    TRAIN: D.TRAIN,
    HALL: D.HALL,
    WET_SAND: D.WET_SAND,
    HEAVENLY: D.HEAVENLY,
    rimOn,
    at,
    slot,
    offHand,
    poolAt,
    pool,
    leech,
    hex,
    bite,
    sink,
    siphon,
    collar,
    furyRing,
    boundHand,
    bond,
    gift,
    spiritBeads,
    jaundiceMark,
    tear,
    jaundice,
    press,
    barbs,
    hit,
    bleedCue,
    poisonCue,
    litLine,
    litDisc,
    // board B: Blood enchantments, the price, orders, wells
    PALE,
    GOLD,
    VIOLET_POOL,
    lerp,
    paleBead,
    veinAt,
    vein,
    price,
    awake,
    thorn,
    thornHand,
    waitingThorn,
    mantle,
    orderToken,
    pennant,
    orderBeat,
    giftThread,
    drunkPool,
    wellPool,
    wellGift,
    priceReturns,
    groundBurst,
    // from the Dark vocabulary
    hand,
    chest,
    head,
    eyes: D.eyes,
    feet: D.feet,
    fallen: D.fallen,
    castSmoke: D.castSmoke,
    sacrifice: D.sacrifice,
    darkPalm: D.darkPalm,
    lifeThread,
    darkPulse,
    darkSmoke,
    smokePool,
    drips,
    droplet,
    burst,
    gazeBeam: D.gazeBeam,
  };
};
