// Ether, the Energy Storage family: the shapes the Elementalist's own
// reserve is drawn with on the signature study (5273-ether-storage-study.mjs).
// Silver-white with a faint gold hem; the one new silhouette is the ribbon.
// Worn, a ribbon is the sash across the chest; at the feet it is the glyph's
// rings; round the body it folds into the prism; thrown, it is Energy
// Blast's surge; between two bodies it is Energy Boon's thread. Energy is
// read the way the game already reads it in Arcane: motes falling into the
// head are Energy gained, motes rising out of it Energy paid, here as round
// silver beads and not glass squares. A gold hem is help and the family's
// own; a red hem, the renderer's damage red, is harm: the surge's burst on
// the foe and Ether Prodigy's price on its caster.
//
// The generic plumbing (units, floors, body points, the fallen ellipse)
// is the Holy base vocab's; nothing Holy-coloured is used from it.

import { C, disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { holyVocab } from "./holy-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */

export const etherVocab = (/** @type {number} */ S) => {
  const V = holyVocab(S);
  const { u, BODY, TAU, along, hand, head, chest, feet } = V;
  const R = u(BODY);
  const lim = R + u(6); // r+6: nothing a worn mark draws goes past this

  // The Ether palette. `core` is the white heart of every ribbon and bead,
  // `silver` the ribbon's body, `steel` its shaded step, `deep` the line it
  // keeps on pale floors. `hem` is the faint gold edge every helping shape
  // wears; `harm` is the renderer's damage red, the hem of what hurts.
  const ETHER = {
    core: "#ffffff",
    silver: "#dde5ee",
    steel: "#aab6c4",
    deep: "#56626f",
    hem: "#c9a24a",
    harm: "#ff7b72",
    puddle: "#98a4b2",
    fire: "#ff8a3d",
    air: "#a77bff",
    water: "#7fd0ff",
    earth: "#c8a26a",
    brass: "#e8c27a",
  };

  const ROUND = 'stroke-linecap="round" stroke-linejoin="round"';

  /**
   * A ribbon along `pts`, `w` units wide: the hem wide and faint under, the
   * silver body, a white core line on top. `hem` picks gold (help) or harm red.
   * @param {Pt[]} pts @param {number} w @param {number} [a] @param {string} [hem]
   */
  const ribbon = (pts, w, a = 1, hem = ETHER.hem) =>
    line(pts, hem, u(w) * 1.9, 0.42 * a, ROUND) +
    line(pts, ETHER.deep, u(w) * 1.25, 0.5 * a, ROUND) +
    line(pts, ETHER.silver, u(w), 0.95 * a, ROUND) +
    line(pts, ETHER.core, u(w) * 0.32, 0.9 * a, ROUND);

  /**
   * One silver bead at `p`, `r` units: a faint hem, the silver, a white heart
   * set up and left. @param {Pt} p @param {number} r @param {number} [a] @param {string} [hem]
   */
  const bead = (p, r, a = 1, hem = ETHER.hem) =>
    disc(p[0], p[1], u(r) * 1.6, hem, 0.3 * a) +
    disc(p[0], p[1], u(r), ETHER.silver, 0.95 * a) +
    disc(p[0] - u(r) * 0.3, p[1] - u(r) * 0.3, u(r) * 0.4, ETHER.core, 0.95 * a);

  /**
   * The sash's path: a gentle curve from the left shoulder to the right hip,
   * `n` points, mirrored with `flip`. @param {Pt} b @param {boolean} [flip]
   */
  const sashPts = (b, flip = false) => {
    const sx = flip ? -1 : 1;
    const P0 = /** @type {Pt} */ ([b[0] - sx * R * 0.82, b[1] - R * 0.56]);
    const P1 = /** @type {Pt} */ ([b[0] + sx * R * 0.12, b[1] - R * 0.02]);
    const P2 = /** @type {Pt} */ ([b[0] + sx * R * 0.82, b[1] + R * 0.5]);
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i <= 9; i++) {
      const t = i / 9;
      const x = (1 - t) * (1 - t) * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0];
      const y = (1 - t) * (1 - t) * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1];
      pts.push([x, y]);
    }
    return pts;
  };

  /**
   * The sash: the worn ribbon across the chest, Ether's enchantment mark.
   * `w` units wide (2.2; Energy Boon's broad sash 3.4), `beads` beads strung
   * along it (Ether Renewal: one per enchantment worn), `crossed` adds the
   * mirrored sash (Master of Magic), `lit` in 0..1 puts the travelling
   * highlight that far along it (Elemental Attunement's return, every sash's
   * beat), `flare` brightens the whole sash and lights the chest (the beat).
   * @param {Pt} b
   * @param {{ w?: number, beads?: number, crossed?: boolean, lit?: number, flare?: number, a?: number }} [o]
   */
  const sash = (b, o = {}) => {
    const w = o.w ?? 2.2;
    const a = (o.a ?? 1) * (1 + (o.flare ?? 0) * 0.3);
    const pts = sashPts(b);
    let s = "";
    if ((o.flare ?? 0) > 0) {
      const c = chest(b);
      s += disc(c[0], c[1], R * 0.75 * (o.flare ?? 0), ETHER.silver, 0.22);
    }
    if (o.crossed) s += ribbon(sashPts(b, true), w, a * 0.85);
    s += ribbon(pts, w, a);
    if (o.lit !== undefined) {
      const i0 = Math.max(0, Math.min(8, Math.floor(o.lit * 9) - 1));
      const seg = pts.slice(i0, i0 + 3);
      if (seg.length >= 2) s += line(seg, ETHER.core, u(w) * 1.05, 0.95, ROUND);
    }
    for (let i = 0; i < (o.beads ?? 0); i++) {
      const t = (i + 1) / ((o.beads ?? 0) + 1);
      const p = pts[Math.round(t * 9)] ?? pts[4] ?? b;
      s += bead(p, 1.7, a);
    }
    return s;
  };

  /**
   * Motes falling into the head: Energy gained. `n` beads in a 22-unit
   * column over the head, `k` how far down they have come (1 at the head).
   * @param {Pt} b @param {number} n @param {Rnd} rnd @param {number} [k] @param {number} [a] @param {string} [tint]
   */
  const inMotes = (b, n, rnd, k = 1, a = 1, tint = ETHER.silver) => {
    const h = head(b);
    let s = "";
    for (let i = 0; i < n; i++) {
      const lane = n === 1 ? 0.5 : i / (n - 1);
      const drop = Math.min(1, Math.max(0, k * 1.3 - lane * 0.3));
      const y = h[1] - u(26) + drop * u(22) + rnd() * u(1.5);
      const x = h[0] + (lane - 0.5) * u(7) * (1 - drop * 0.6) + (rnd() - 0.5) * u(1.5);
      const r = 1.1 + rnd() * 0.5;
      const al = a * (0.45 + drop * 0.55);
      s +=
        disc(x, y, u(r) * 1.6, ETHER.hem, 0.28 * al) +
        disc(x, y, u(r), tint, 0.95 * al) +
        disc(x - u(r) * 0.3, y - u(r) * 0.3, u(r) * 0.4, ETHER.core, 0.95 * al);
    }
    return s;
  };

  /**
   * Motes rising out of the head: Energy paid. `k` how far up they have gone.
   * @param {Pt} b @param {number} n @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const outMotes = (b, n, rnd, k = 1, a = 1) => {
    const h = head(b);
    let s = "";
    for (let i = 0; i < n; i++) {
      const lane = n === 1 ? 0.5 : i / (n - 1);
      const rise = Math.min(1, Math.max(0, k * 1.3 - lane * 0.3));
      const y = h[1] - u(4) - rise * u(22) - rnd() * u(1.5);
      const x = h[0] + (lane - 0.5) * u(5) * (1 + rise * 0.8) + (rnd() - 0.5) * u(1.5);
      const r = 1.2 - rise * 0.4;
      const al = a * (1 - rise * 0.6);
      s += disc(x, y, u(r) * 1.5, ETHER.deep, 0.3 * al) + disc(x, y, u(r), ETHER.silver, 0.9 * al);
    }
    return s;
  };

  /**
   * The silver bloom: a heal the reserve pays for, opening on the chest. Sized
   * by the Holy ladder, 4 u and a unit per 18 health, capped at 14 u; `k` the
   * beat (0 closed, 1 open, past 1 fading). No sky, no pour: the light is the
   * body's own. @param {Pt} b @param {number} hp @param {number} k
   */
  const bloom = (b, hp, k) => {
    const c = chest(b);
    const r = u(Math.min(14, 4 + hp / 18)) * Math.min(1, k);
    const a = k <= 1 ? 1 : Math.max(0, 1.6 - k * 0.6);
    return (
      disc(c[0], c[1], r * 1.08, ETHER.hem, 0.3 * a) +
      disc(c[0], c[1], r, ETHER.silver, 0.5 * a) +
      disc(c[0], c[1], r * 0.45, ETHER.core, 0.85 * a) +
      `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="none" stroke="${ETHER.hem}" stroke-width="${f(u(0.6))}" stroke-opacity="${f(0.6 * a)}"/>`
    );
  };

  /** The feet ellipse the renderer stands a body on: centre and radii. @param {Pt} b */
  const feetEllipse = (b) => {
    const p = feet(b);
    return { cx: p[0], cy: p[1], rx: R * 1.25, ry: R * 0.55 };
  };

  /** A point on an ellipse. @param {{cx:number,cy:number,rx:number,ry:number}} e @param {number} ang @param {number} [k] */
  const onEllipse = (e, ang, k = 1) =>
    /** @type {Pt} */ ([e.cx + Math.cos(ang) * e.rx * k, e.cy + Math.sin(ang) * e.ry * k]);

  /**
   * The glyph: two ribbon rings on the feet ellipse and six marks, the kind
   * telling the three Ether glyphs apart: `hollow` rings (Glyph of Lesser
   * Energy, the cost cut), full `bead`s (Glyph of Energy), inward `drop`s
   * (Glyph of Restoration, what the spell pours back). `spin` turns the
   * marks, `k` grows the whole thing in (the cast), `a` fades it (the end).
   * @param {Pt} b @param {"hollow" | "bead" | "drop"} kind @param {number} [spin] @param {number} [k] @param {number} [a]
   */
  const glyph = (b, kind, spin = 0, k = 1, a = 1) => {
    const e = feetEllipse(b);
    const kk = Math.min(1, k);
    const ring = (
      /** @type {number} */ sc,
      /** @type {string} */ col,
      /** @type {number} */ w,
      /** @type {number} */ al,
    ) =>
      `<ellipse cx="${f(e.cx)}" cy="${f(e.cy)}" rx="${f(e.rx * sc * kk)}" ry="${f(e.ry * sc * kk)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-opacity="${f(al)}"/>`;
    let s =
      ring(1.08, ETHER.hem, u(2.6), 0.35 * a) +
      ring(1.08, ETHER.deep, u(1.7), 0.5 * a) +
      ring(1.08, ETHER.silver, u(1.3), 0.95 * a) +
      ring(0.74, ETHER.hem, u(0.9), 0.55 * a) +
      ring(0.74, ETHER.silver, u(0.5), 0.8 * a);
    if (k < 0.3) return s; // the ring draws first, the marks come after
    for (let i = 0; i < 6; i++) {
      const ang = spin + (i / 6) * TAU;
      const p = onEllipse(e, ang, 1.08 * kk);
      if (kind === "hollow") {
        s += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(u(1.9))}" fill="${ETHER.deep}" fill-opacity="${f(0.35 * a)}" stroke="${ETHER.silver}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(0.95 * a)}"/>`;
      } else if (kind === "bead") {
        s += bead(p, 1.9, a);
      } else {
        const q = onEllipse(e, ang, 0.74 * kk); // the drop points in, to the body
        const d = /** @type {Pt} */ ([q[0] - p[0], q[1] - p[1]]);
        const L = Math.hypot(d[0], d[1]) || 1;
        const n = /** @type {Pt} */ ([(-d[1] / L) * u(1.6), (d[0] / L) * u(1.6)]);
        const tip = /** @type {Pt} */ ([p[0] + (d[0] / L) * u(4.2), p[1] + (d[1] / L) * u(4.2)]);
        /** @type {Pt[]} */
        const tri = [[p[0] + n[0], p[1] + n[1]], [p[0] - n[0], p[1] - n[1]], tip];
        s +=
          poly(tri, ETHER.hem, 0.4 * a) +
          poly(
            tri.map((v, j) => (j === 2 ? v : [v[0] * 0.3 + p[0] * 0.7, v[1] * 0.3 + p[1] * 0.7])),
            ETHER.silver,
            0.95 * a,
          );
        s += disc(p[0], p[1], u(0.7), ETHER.core, 0.9 * a);
      }
    }
    return s;
  };

  /**
   * The prism: the ribbon folded into six facets round the body at r+3.5,
   * inside the worn limit; `k` grows it, `hit` lights one facet (a blow
   * taken, three quarters of it refused). @param {Pt} b @param {number} [k] @param {number} [a] @param {number} [hit]
   */
  const prism = (b, k = 1, a = 1, hit = -1) => {
    const rr = (R + u(3.5)) * Math.min(1, k);
    /** @type {Pt[]} */
    const corners = [];
    for (let i = 0; i <= 6; i++) {
      const ang = -TAU / 4 + (i / 6) * TAU;
      corners.push([b[0] + Math.cos(ang) * rr, b[1] + Math.sin(ang) * rr * 0.92]);
    }
    let s = poly(corners.slice(0, 6), ETHER.silver, 0.1 * a);
    for (let i = 0; i < 6; i++) {
      const seg = /** @type {Pt[]} */ ([corners[i] ?? b, corners[i + 1] ?? b]);
      const lit = i === hit;
      s += ribbon(seg, lit ? 2.6 : 1.7, a * (lit ? 1.1 : 0.9));
      if (lit) {
        const m = along(seg[0] ?? b, seg[1] ?? b, 0.5);
        s += disc(m[0], m[1], u(4), ETHER.core, 0.5) + disc(m[0], m[1], u(1.6), ETHER.core, 1);
      }
    }
    for (let i = 0; i < 6; i++) {
      const c = corners[i] ?? b;
      s += disc(c[0], c[1], u(1), ETHER.core, 0.9 * a);
    }
    return s;
  };

  /**
   * The prism breaking: the six facets lift and shrink toward the head and
   * become in-motes, the Energy it gives back as it ends. `k` 0..1.
   * @param {Pt} b @param {number} k @param {Rnd} rnd
   */
  const prismBreak = (b, k, rnd) => {
    const h = head(b);
    const rr = R + u(3.5);
    let s = "";
    for (let i = 0; i < 6; i++) {
      const a0 = -TAU / 4 + (i / 6) * TAU,
        a1 = -TAU / 4 + ((i + 1) / 6) * TAU;
      const p0 = /** @type {Pt} */ ([b[0] + Math.cos(a0) * rr, b[1] + Math.sin(a0) * rr * 0.92]);
      const p1 = /** @type {Pt} */ ([b[0] + Math.cos(a1) * rr, b[1] + Math.sin(a1) * rr * 0.92]);
      const m = along(p0, p1, 0.5);
      const to = /** @type {Pt} */ ([h[0], h[1] - u(10)]);
      const c = along(m, to, k * 0.8);
      const sc = 1 - k * 0.7;
      const d = /** @type {Pt} */ ([(p1[0] - p0[0]) * sc * 0.5, (p1[1] - p0[1]) * sc * 0.5]);
      s += ribbon(
        [
          [c[0] - d[0], c[1] - d[1]],
          [c[0] + d[0], c[1] + d[1]],
        ],
        1.5 * sc + 0.3,
        1 - k * 0.5,
      );
    }
    s += inMotes(b, 6, rnd, 0.3 + k * 0.7, Math.min(1, k * 1.5));
    return s;
  };

  /**
   * The surge: the ribbon thrown, Energy Blast in flight from the caster's
   * chest to the foe's. `w` units wide (the reserve: 2 u and a unit per 14
   * Energy, capped at 7), `k` how far its head has flown; the tail follows
   * 0.55 of the way behind, undulating. @param {Pt} a @param {Pt} b @param {number} w @param {number} k
   */
  const surge = (a, b, w, k) => {
    const A = chest(a),
      B = chest(b);
    const d = /** @type {Pt} */ ([B[0] - A[0], B[1] - A[1]]);
    const L = Math.hypot(d[0], d[1]) || 1;
    const n = /** @type {Pt} */ ([-d[1] / L, d[0] / L]);
    const t0 = Math.max(0, k - 0.55),
      t1 = Math.min(1, k);
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i <= 22; i++) {
      const t = t0 + (t1 - t0) * (i / 22);
      const sw = Math.sin(t * TAU * 2.4) * u(3.2) * (1 - t) * Math.min(1, (t1 - t) * 6);
      pts.push([A[0] + d[0] * t + n[0] * sw, A[1] + d[1] * t + n[1] * sw]);
    }
    let s = ribbon(pts, w, 1);
    const hd = pts[pts.length - 1] ?? B;
    s += disc(hd[0], hd[1], u(w) * 0.9, ETHER.core, 0.95);
    return s;
  };

  /**
   * The surge landing on the foe: a silver burst with a red hem at the chest
   * and six slivers out, `w` the ribbon's width, `k` the beat (0..1 opening,
   * past 1 fading). @param {Pt} b @param {number} w @param {number} k
   */
  const surgeHit = (b, w, k) => {
    const c = chest(b);
    const r = u(5 + w * 1.4) * Math.min(1, k);
    const a = k <= 1 ? 1 : Math.max(0, 1.8 - k * 0.8);
    let s =
      disc(c[0], c[1], r * 1.15, ETHER.harm, 0.45 * a) +
      disc(c[0], c[1], r, ETHER.silver, 0.6 * a) +
      disc(c[0], c[1], r * 0.4, ETHER.core, 0.95 * a);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU + 0.4;
      const p0 = /** @type {Pt} */ ([
        c[0] + Math.cos(ang) * r * 0.8,
        c[1] + Math.sin(ang) * r * 0.8,
      ]);
      const p1 = /** @type {Pt} */ ([
        c[0] + Math.cos(ang) * r * 1.7,
        c[1] + Math.sin(ang) * r * 1.7,
      ]);
      s += ribbon([p0, p1], 1.1, 0.8 * a, ETHER.harm);
    }
    return s;
  };

  /**
   * The thread: a thin ribbon from the caster's hand to an ally's chest
   * along a shallow arc, head at `k`; Energy Boon's gift on its way.
   * @param {Pt} a @param {Pt} b @param {number} k @param {number} [al]
   */
  const thread = (a, b, k, al = 1) => {
    const A = hand(a, b),
      B = chest(b);
    /** @type {Pt[]} */
    const pts = [];
    const t0 = Math.max(0, k - 0.7);
    for (let i = 0; i <= 16; i++) {
      const t = t0 + (Math.min(1, k) - t0) * (i / 16);
      pts.push(along(A, B, t, Math.sin(t * Math.PI) * u(9)));
    }
    let s = ribbon(pts, 1.2, al);
    const hd = pts[pts.length - 1] ?? B;
    s += disc(hd[0], hd[1], u(1.6), ETHER.core, 0.95 * al);
    return s;
  };

  /**
   * Ether Prodigy's cast eating the enchantments: the brass ring in six arcs
   * shrinking into the chest and dimming, `k` 0..1, a few in-motes at the
   * chest for what it took. @param {Pt} b @param {number} k @param {Rnd} rnd
   */
  const eatRing = (b, k, rnd) => {
    const c = chest(b);
    let s = "";
    for (let i = 0; i < 6; i++) {
      /** @type {Pt[]} */
      const arc = [];
      for (let j = 0; j <= 4; j++) {
        const ang = ((i + j / 4 + 0.08) / 6) * TAU;
        const rr = (R + u(3.25)) * (1 - k * 0.85);
        arc.push([c[0] + Math.cos(ang) * rr, c[1] + Math.sin(ang) * rr + (b[1] - c[1]) * (1 - k)]);
      }
      s += line(arc, ETHER.brass, u(1.5) * (1 - k * 0.5), 0.9 * (1 - k * 0.8), ROUND);
    }
    for (let i = 0; i < 4; i++) {
      const ang = rnd() * TAU,
        rr = R * 0.7 * (1 - k);
      s += bead([c[0] + Math.cos(ang) * rr, c[1] + Math.sin(ang) * rr], 1.2, 0.5 + k * 0.5);
    }
    return s;
  };

  /**
   * Ether Prodigy's price: the sash undone, its two halves falling red-hemmed
   * from the chest to the feet, a silver puddle spreading there. `k` 0..1.
   * @param {Pt} b @param {number} k @param {Rnd} rnd
   */
  const spill = (b, k, rnd) => {
    const pts = sashPts(b);
    const fe = feetEllipse(b);
    const dropY = u(14) * k;
    const left = pts
      .slice(0, 5)
      .map(
        (p, i) =>
          /** @type {Pt} */ ([p[0] - u(2) * k * (1 - i / 5), p[1] + dropY * (0.6 + i / 10)]),
      );
    const right = pts
      .slice(5)
      .map(
        (p, i) =>
          /** @type {Pt} */ ([p[0] + u(2) * k * (i / 5), p[1] + dropY * (0.6 + (4 - i) / 10)]),
      );
    let s = ribbon(left, 2, 1 - k * 0.4, ETHER.harm) + ribbon(right, 2, 1 - k * 0.4, ETHER.harm);
    s += `<ellipse cx="${f(fe.cx)}" cy="${f(fe.cy)}" rx="${f(fe.rx * 0.9 * k)}" ry="${f(fe.ry * 0.9 * k)}" fill="${ETHER.puddle}" fill-opacity="${f(0.55)}"/>`;
    s += `<ellipse cx="${f(fe.cx)}" cy="${f(fe.cy)}" rx="${f(fe.rx * 0.55 * k)}" ry="${f(fe.ry * 0.55 * k)}" fill="${ETHER.silver}" fill-opacity="${f(0.5)}"/>`;
    for (let i = 0; i < 5; i++) {
      const x = fe.cx + (rnd() - 0.5) * fe.rx * 1.4 * k,
        y = fe.cy + (rnd() - 0.5) * fe.ry * 1.2;
      s += disc(x, y, u(0.9), ETHER.silver, 0.8);
    }
    return s;
  };

  /**
   * The cast: a silver light on the raised hand and three beads falling into
   * it, the reserve gathering. @param {Pt} c @param {Pt} t @param {Rnd} rnd
   */
  const castGlow = (c, t, rnd) => {
    const h = hand(c, t);
    return (
      disc(h[0], h[1], u(4), ETHER.hem, 0.35) +
      disc(h[0], h[1], u(2.6), ETHER.silver, 0.85) +
      disc(h[0], h[1], u(1.1), ETHER.core, 1) +
      inMotes([h[0], h[1] + u(18)], 3, rnd, 0.75, 0.9)
    );
  };

  /**
   * One mote tinted by the element whose skill paid it back, falling into the
   * head: Master of Magic's and Elemental Attunement's return, the one time
   * Ether borrows a family's colour and only for a bead.
   * @param {Pt} b @param {"fire" | "air" | "water" | "earth"} el @param {number} k @param {Rnd} rnd @param {number} [a]
   */
  const elementMote = (b, el, k, rnd, a = 1) => inMotes(b, 2, rnd, k, a, ETHER[el]);

  /**
   * A ring out from the chest, silver on a hem, `r` units: the glyph's cast
   * flash and the prism's snap. @param {Pt} b @param {number} r @param {number} [a] @param {string} [hem]
   */
  const ringOut = (b, r, a = 1, hem = ETHER.hem) =>
    `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(u(r))}" fill="none" stroke="${hem}" stroke-width="${f(u(2.4))}" stroke-opacity="${f(0.45 * a)}"/>` +
    `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(u(r))}" fill="none" stroke="${ETHER.silver}" stroke-width="${f(u(1.3))}" stroke-opacity="${f(0.9 * a)}"/>` +
    `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(u(r) - u(1))}" fill="none" stroke="${ETHER.core}" stroke-width="${f(u(0.5))}" stroke-opacity="${f(0.85 * a)}"/>`;

  /**
   * The chest glow under a sash's beat: a soft silver disc and a thin ring
   * leaving it, `k` 0..1. @param {Pt} b @param {number} k
   */
  const pulse = (b, k) => {
    const c = chest(b);
    return (
      disc(c[0], c[1], R * 0.6 * (0.5 + k * 0.5), ETHER.silver, 0.25 * (1 - k * 0.5)) +
      `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(R * (0.4 + k * 0.7))}" fill="none" stroke="${ETHER.core}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(0.8 * (1 - k))}"/>`
    );
  };

  /** The width of Energy Blast's surge for `energy` in the reserve: 2 u and a unit per 14, capped at 7. @param {number} energy */
  const surgeWidth = (energy) => Math.min(7, 2 + energy / 14);

  return {
    ...V,
    ETHER,
    R,
    lim,
    ribbon,
    bead,
    sash,
    sashPts,
    inMotes,
    outMotes,
    bloom,
    glyph,
    prism,
    prismBreak,
    surge,
    surgeHit,
    surgeWidth,
    thread,
    eatRing,
    spill,
    castGlow,
    elementMote,
    ringOut,
    pulse,
    feetEllipse,
    friend: C.friend,
  };
};
