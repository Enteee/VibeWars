// Holy, the Protection Prayers vocabulary for the #5273 studies (Monk
// slice 4): what a worn protection looks like, on top of the Healing
// Prayers' worn vocabulary (holy-worn-vocab.mjs: the lamp, the hands, the
// cradle, the breath, the answer).
//
// A Protection Prayers enchantment is a **guard**: a soft gold-white arc
// standing on the body's top rim, between the body's edge and the brass
// ring, white-hearted and edgeless like every Holy help. Its arc length
// is its block chance: 50% is a crescent of ±45°, 75% ±67.5°, and the
// veil (Aegis) closes the ring. The per-hit cap is a **lintel**, a short
// bar lying across the top of the head. Stability is a **stake ring** on
// the ground. Shielding Hands is two **palms**, short guards at the
// shoulders outside the body where Healing Hands' lamps sit inside it.
// Nothing past r+6, no ray, no red, no blue, no edge.
//
// All helpers take a body centre `b` in px at this vocabulary's scale and
// return a Mark { under, over } like holy-worn-vocab's.

import { disc, line, poly } from "./skill-signature-study-lib.mjs";
import { holyWornVocab } from "./holy-worn-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */

/** @param {number} S px per unit */
export const holyGuardVocab = (S) => {
  const K = holyWornVocab(S);
  const { u, TAU, HOLY, TONE, R, heartSide, lampAt, feet } = K;

  const UP = -TAU / 4;

  /**
   * Points along a circle round `b` at radius `r`, from `a0` to `a1`.
   * @param {Pt} b @param {number} r @param {number} a0 @param {number} a1
   */
  const arcPts = (b, r, a0, a1) => {
    const n = Math.max(2, Math.ceil(((a1 - a0) / TAU) * 60));
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      pts.push([b[0] + Math.cos(a) * r, b[1] + Math.sin(a) * r]);
    }
    return pts;
  };

  /**
   * A soft arc: a faint wide halo, the light body, a white core. The
   * Holy help stroke, with no edge.
   * @param {Pt[]} pts @param {number} w px @param {number} k 0..1 how lit @param {number} flare 0..1
   */
  const softArc = (pts, w, k = 1, flare = 0) =>
    (flare > 0 ? line(pts, HOLY.core, w * (2.6 + flare * 1.5), 0.22 * flare) : "") +
    line(pts, HOLY.light, w * 2.2, 0.22 * k) +
    line(pts, HOLY.light, w, 0.85 * k) +
    line(pts, flare > 0 ? HOLY.core : HOLY.core, w * 0.36, (0.9 + 0.1 * flare) * k);

  const GUARD_R = () => R + u(1); // between the body's edge (R) and the brass ring (R + 2.5 u)
  const GUARD_W = u(2);

  /**
   * The guard: a crescent on the top rim whose span is the block chance.
   * `span` 0..1 of a half-turn (0.5 is ±45°, 0.75 ±67.5°), `closed`
   * draws the whole ring (the veil). `armor` adds the deeper gold band
   * just inside the rim (Deflection, Regeneration); `w` the stroke in
   * units (Absorption grows it); `flare` the block's brightening; `bare`
   * draws the armor band alone (Regeneration, which does not block).
   * @param {Pt} b @param {number} span @param {{ k?: number, flare?: number, closed?: boolean, armor?: boolean, w?: number, bare?: boolean }} [o]
   */
  const guard = (b, span, o = {}) => {
    const k = o.k ?? 1;
    const flare = o.flare ?? 0;
    const w = u(o.w ?? 2);
    const half = o.closed ? Math.PI : (span * Math.PI) / 2;
    const pts = arcPts(b, GUARD_R(), UP - half, UP + half);
    let s = "";
    if (o.armor) s += line(arcPts(b, R - u(1.3), UP - half, UP + half), HOLY.gold, u(1.3), 0.7 * k);
    if (!o.bare) s += softArc(pts, w, k, flare);
    if (o.closed) {
      // the sheen: the glass over the body, a faint fill and one gloss
      s += disc(b[0], b[1], R * 0.98, HOLY.light, 0.1 * k);
      s += line(arcPts(b, R * 0.78, UP - TAU * 0.17, UP - TAU * 0.06), HOLY.core, u(1.4), 0.4 * k);
    }
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  /**
   * Pensive Guardian: the 50% guard with three brass beads on it, the
   * enchanted attackers' brass. @param {Pt} b @param {number} [k] @param {number} [flare]
   */
  const pensive = (b, k = 1, flare = 0) => {
    const g = guard(b, 0.5, { k, flare });
    let s = g.over;
    for (const a of [UP - TAU / 12, UP, UP + TAU / 12]) {
      const c = /** @type {Pt} */ ([
        b[0] + Math.cos(a) * GUARD_R(),
        b[1] + Math.sin(a) * GUARD_R(),
      ]);
      s += disc(c[0], c[1], u(0.9), TONE.brass, 0.95 * k);
    }
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  /**
   * The block (intent: the renderer has no block event): the guard
   * flares whole and a white point with two short rays sits where the
   * blow met it, the arc point nearest the attacker `t`, clamped to the
   * crescent. @param {Pt} b @param {Pt} t @param {number} span @param {number} [k]
   */
  const block = (b, t, span, k = 1) => {
    const half = (span * Math.PI) / 2;
    let a = Math.atan2(t[1] - b[1], t[0] - b[0]);
    let d = a - UP;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    d = Math.max(-half, Math.min(half, d));
    a = UP + d;
    const c = /** @type {Pt} */ ([b[0] + Math.cos(a) * GUARD_R(), b[1] + Math.sin(a) * GUARD_R()]);
    let s =
      disc(c[0], c[1], u(2.4), HOLY.core, 0.35 * k) + disc(c[0], c[1], u(1.4), HOLY.core, 0.95 * k);
    for (const da of [-0.35, 0.35]) {
      const ra = a + da;
      s += line(
        [
          [c[0] + Math.cos(ra) * u(1.5), c[1] + Math.sin(ra) * u(1.5)],
          [c[0] + Math.cos(ra) * u(4.5), c[1] + Math.sin(ra) * u(4.5)],
        ],
        HOLY.core,
        u(0.8),
        0.8 * k,
      );
    }
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  /**
   * The lintel: the per-hit cap, a short bar lying across the top of the
   * head with a tick down at each end. Protective Spirit 1.8 u, the
   * Bond `thin` 1.2 u. @param {Pt} b @param {{ k?: number, flare?: number, thin?: boolean }} [o]
   */
  const lintel = (b, o = {}) => {
    const k = o.k ?? 1;
    const flare = o.flare ?? 0;
    const w = u(o.thin ? 1.2 : 1.8);
    const y = b[1] - R - u(0.5);
    const hx = R * 0.42;
    const bar = /** @type {Pt[]} */ ([
      [b[0] - hx, y],
      [b[0] + hx, y],
    ]);
    let s = softArc(bar, w, k, flare);
    for (const sx of [-1, 1]) {
      s += line(
        [
          [b[0] + sx * hx, y],
          [b[0] + sx * hx, y + u(1.6)],
        ],
        HOLY.light,
        w * 0.8,
        0.85 * k,
      );
    }
    if (flare > 0) {
      // the blow that was capped: a white tick dropping onto the bar
      s += line(
        [
          [b[0], y - u(5) * (1 - flare * 0.4)],
          [b[0], y - u(1.2)],
        ],
        HOLY.core,
        u(1),
        0.9 * flare,
      );
    }
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  /**
   * The stake ring: Aura of Stability, a full thin ring on the ground
   * round the feet ellipse with four pegs out, the body staked. Under
   * the body. @param {Pt} b @param {number} [k]
   */
  const stakeRing = (b, k = 1) => {
    const c = feet(b);
    const rx = R * 1.2;
    const ry = R * 0.5;
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 48; i++) {
      const a = (TAU * i) / 48;
      pts.push([c[0] + Math.cos(a) * rx, c[1] + Math.sin(a) * ry]);
    }
    let s =
      line(pts, HOLY.light, u(3.2), 0.2 * k) +
      line(pts, HOLY.light, u(1.5), 0.8 * k) +
      line(pts, HOLY.core, u(0.5), 0.85 * k);
    for (let i = 0; i < 4; i++) {
      const a = (TAU * i) / 4;
      const p0 = /** @type {Pt} */ ([c[0] + Math.cos(a) * rx, c[1] + Math.sin(a) * ry]);
      const p1 = /** @type {Pt} */ ([
        c[0] + Math.cos(a) * (rx + u(2.2)),
        c[1] + Math.sin(a) * (ry + u(2.2)),
      ]);
      s += line([p0, p1], HOLY.light, u(1.4), 0.9 * k);
    }
    return /** @type {Mark} */ ({ under: s, over: "" });
  };

  /**
   * The palms: Shielding Hands, two short guards (±14°) at the
   * shoulders, outside the body at the guard's radius, a white heart in
   * each. @param {Pt} b @param {number} [k] @param {number} [flare]
   */
  const palms = (b, k = 1, flare = 0) => {
    let s = "";
    for (const sx of [-1, 1]) {
      const a = UP + sx * (TAU * 0.15);
      s += softArc(arcPts(b, GUARD_R(), a - TAU * 0.04, a + TAU * 0.04), GUARD_W, k, flare);
      s += disc(
        b[0] + Math.cos(a) * GUARD_R(),
        b[1] + Math.sin(a) * GUARD_R(),
        u(0.9),
        HOLY.core,
        0.95 * k,
      );
    }
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  /**
   * Aura of Faith: the 60% guard doubled, a mote-gold inner arc for the
   * healing it raises, and the heart-side lamp flared. Three seconds.
   * @param {Pt} b @param {number} [k]
   */
  const faith = (b, k = 1) => {
    const g = guard(b, 0.6, { k });
    const inner = arcPts(b, R - u(1.8), UP - TAU * 0.15, UP + TAU * 0.15);
    const s =
      g.over + line(inner, HOLY.mote, u(1.1), 0.8 * k) + lampAt(heartSide(b), R * 0.22, k, 0.6);
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  /**
   * Shield of Absorption: the 50% guard thickening with the hits it has
   * taken, 1.5 u and 0.8 u more per hit. @param {Pt} b @param {number} hits @param {number} [k] @param {number} [flare]
   */
  const absorb = (b, hits, k = 1, flare = 0) => guard(b, 0.5, { k, flare, w: 1.5 + 0.8 * hits });

  /**
   * The guard going: the last 400 ms, thin and fading. @param {Pt} b @param {number} span @param {number} t 0..1
   */
  const fading = (b, span, t) => guard(b, span, { k: 1 - t * 0.7, w: 2 - t });

  /**
   * The cast's mark on the ally before the guard is whole: the arc
   * drawing itself from the top outward, `t` 0..1. @param {Pt} b @param {number} span @param {number} t
   */
  const forming = (b, span, t) => guard(b, span * t, { k: 0.6 + 0.4 * t });

  /**
   * A small white number over the head, the renderer's damage or heal
   * figure drawn for scale. @param {Pt} b @param {string} s @param {string} [fill]
   */
  const figureText = (b, s, fill = "#ffffff") =>
    `<text x="${String(b[0] + R * 0.9)}" y="${String(b[1] - R * 1.05)}" font-family="DejaVu Sans, sans-serif" font-size="${String(u(6))}" font-weight="700" fill="${fill}" fill-opacity="0.92">${s}</text>`;

  /**
   * A triangle marker for the study only: where the attacker's blow comes
   * from, so a block panel reads at a glance. @param {Pt} from @param {Pt} to
   */
  const blowLine = (from, to) => {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const d = Math.hypot(dx, dy);
    const ux = dx / d;
    const uy = dy / d;
    const a = /** @type {Pt} */ ([from[0] + ux * (R + u(3)), from[1] + uy * (R + u(3))]);
    const e = /** @type {Pt} */ ([to[0] - ux * (R + u(4)), to[1] - uy * (R + u(4))]);
    return (
      line([a, e], "#ffffff", u(1.2), 0.55) +
      poly(
        [
          e,
          [e[0] - ux * u(3) + uy * u(1.8), e[1] - uy * u(3) - ux * u(1.8)],
          [e[0] - ux * u(3) - uy * u(1.8), e[1] - uy * u(3) + ux * u(1.8)],
        ],
        "#ffffff",
        0.7,
      )
    );
  };

  return {
    ...K,
    UP,
    arcPts,
    softArc,
    guard,
    pensive,
    block,
    lintel,
    stakeRing,
    palms,
    faith,
    absorb,
    fading,
    forming,
    figureText,
    blowLine,
  };
};
