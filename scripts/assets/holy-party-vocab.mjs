// The Holy marks a heal shared: the Healing Prayers party heals, ring
// heals, signet and resurrections of Monk slice 3, board C of #5273,
// built on the enchantments' vocabulary (`holy-worn-vocab.mjs`: the lamp,
// the answer, the banked hand), the direct heals' (`holy-mend-vocab.mjs`:
// the pour, the bloom, the settle, the pool, the touch, the word) and
// under them the statuses board's places and beats.
//
// A direct heal is a POUR from the sky onto one chest. A shared heal has
// one pour, or none, and the light RUNS: the SPILL is the pour's light
// running out along the floor as a soft wave to the reach (40 u adjacent,
// 81 u nearby, 350 u earshot), and every body the wave crosses BLOOMS,
// sized by what it was healed, with the settle but with no pour of its
// own: nothing came from the sky onto that body. Soft, no edge, no ring:
// the Smiting burst is edged and carries rays, the spill carries none.
//
// A party heal is the RAIN: every party member poured on at once, thin,
// no spill, because the party is not a place. Light of Deliverance's rain
// comes from one SOURCE above the Monk, fanned to each chest.
//
// Infuse Health has no sky: the INFUSE is the Monk's own light, a band
// from the Monk's chest straight across to the ally's, leaving a HOLLOW
// where it left, the banked hand's dark disc and thin gold rim at the
// Monk's heart, with the health bar halved beside it.
//
// A signet has no energy: the SIGN is a soft circle the hand draws in
// the air over the cast, closed when the cast ends.
//
// A resurrection is the VIGIL, then the RISE: through the long cast the
// motes fall onto the corpse and a pool gathers under it; at the land a
// soft white column stands on the corpse and the body stands up inside
// it, the fallen ellipse fading as the body appears, the biggest bloom on
// the board on its chest. Nothing edged, nothing red, nothing blue: the
// energy restored is the bar's.

import { disc, f, line, poly, body as drawBody } from "./skill-signature-study-lib.mjs";
import { holyWornVocab } from "./holy-worn-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

export const holyPartyVocab = (/** @type {number} */ S) => {
  const K = holyWornVocab(S);
  const { u, BODY, TAU, HOLY, chest, feet, ellipse, pour, bloom, pool, settle, hand } = K;

  /** The bloom a shared heal opens: 4 u and a unit per 18 health, as the answer's, capped at the ladder's top, 14 u. */
  const bloomFor = (/** @type {number} */ hp) => Math.min(14, 4 + hp / 18);

  /** A slanted ground ring at `c`, `r` px, drawn as a soft stroke band. */
  const band = (
    /** @type {Pt} */ c,
    /** @type {number} */ r,
    /** @type {number} */ w,
    /** @type {string} */ col,
    /** @type {number} */ a,
  ) =>
    r <= 0 || a <= 0
      ? ""
      : `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(r)}" ry="${f(r * 0.5)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-opacity="${f(a)}"/>`;

  /**
   * The spill: the heal's light running out along the floor from the
   * feet of `b` to `r` units, a soft wave with a brighter leading third
   * and a faint sheet of light left inside it. `k` 0..1 is how far it
   * has run, past 1 it fades. No edge, no rays.
   * @param {Pt} b @param {number} r @param {number} [k] @param {number} [a]
   */
  const spill = (b, r, k = 1, a = 1) => {
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const c = feet(b);
    const rr = u(r) * on;
    const w = u(8) * (0.6 + 0.4 * on);
    return (
      ellipse(c, rr, rr * 0.5, HOLY.glow, 0.13 * a * dim) +
      band(c, rr - w * 0.3, w * 1.6, HOLY.glow, 0.22 * a * dim) +
      band(c, rr, w, HOLY.light, 0.48 * a * dim) +
      band(c, rr + w * 0.15, w * 0.35, HOLY.core, 0.75 * a * dim)
    );
  };

  /**
   * A body the spill crossed: the bloom sized by the heal, the settle,
   * and a small pool, no pour. `k` 0..2 its life.
   * @param {Pt} b @param {number} hp @param {number} k @param {Rnd} rnd
   */
  const shared = (b, hp, k, rnd) => {
    const r = bloomFor(hp);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1) * 1.2) : 1;
    return /** @type {Mark} */ ({
      under: pool(b, r * 0.6, 0.6 * dim),
      over:
        bloom(b, Math.min(1.99, k), 1, r) +
        (k > 0.3 ? settle(b, 3 + Math.round(r / 2), rnd, Math.min(1, (k - 0.3) * 1.4), dim) : ""),
    });
  };

  /**
   * The ring: Healing Ring's light comes down as a hollow tube round
   * the Monk, two thin columns at ±22 u and a ground ring between them,
   * nothing on the Monk in the eye. `k` 0..1 grows it, past 1 fades.
   * @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const ring = (b, k = 1, a = 1) => {
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const c = feet(b);
    const rr = u(22);
    let s = ellipse(c, rr * 1.15, rr * 0.58, HOLY.glow, 0.12 * a * dim);
    s += band(c, rr, u(5) * (0.5 + 0.5 * on), HOLY.light, 0.4 * a * dim);
    s += band(c, rr, u(1.6), HOLY.core, 0.55 * a * dim);
    const l = /** @type {Pt} */ ([b[0] - rr, b[1] + u(2)]);
    const r = /** @type {Pt} */ ([b[0] + rr, b[1] + u(2)]);
    s += pour(l, 5, k, 0.8 * a, 40) + pour(r, 5, k, 0.8 * a, 40);
    return s;
  };

  /**
   * The circle: Karei's Healing Circle is drawn first, a soft line
   * running clockwise round the Monk at `r` units, closed when `k`
   * reaches 1, with a bright head while it runs. Past 1 it fades.
   * @param {Pt} b @param {number} r @param {number} [k] @param {number} [a]
   */
  const circle = (b, r, k = 1, a = 1) => {
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const c = feet(b);
    const rr = u(r);
    const n = Math.max(2, Math.round(40 * on));
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      const ang = -TAU / 4 + (i / 40) * TAU;
      pts.push([c[0] + Math.cos(ang) * rr, c[1] + Math.sin(ang) * rr * 0.5]);
    }
    let s =
      line(pts, HOLY.light, u(3.2), 0.45 * a * dim) + line(pts, HOLY.core, u(1.1), 0.6 * a * dim);
    const headPt = pts[pts.length - 1] ?? c;
    if (on < 1) s += disc(headPt[0], headPt[1], u(2.4), HOLY.core, 0.9 * a);
    return s;
  };

  /**
   * The fan: Light of Deliverance's rain from one source, a bright point
   * `h` units over the Monk's head and a tapered soft band from it to
   * each body's chest. `k` 0..1 runs the bands out, past 1 fades.
   * @param {Pt} caster @param {Pt[]} bodies @param {number} [k] @param {number} [a] @param {number} [h]
   */
  const fan = (caster, bodies, k = 1, a = 1, h = 46) => {
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const src = /** @type {Pt} */ ([caster[0], caster[1] - u(h)]);
    let s = "";
    for (const b of bodies) {
      const c = chest(b);
      const e = /** @type {Pt} */ ([src[0] + (c[0] - src[0]) * on, src[1] + (c[1] - src[1]) * on]);
      const d = /** @type {Pt} */ ([e[0] - src[0], e[1] - src[1]]);
      const len = Math.hypot(d[0], d[1]) || 1;
      const p = /** @type {Pt} */ ([-d[1] / len, d[0] / len]);
      const steps = /** @type {Array<[number, string, number]>} */ ([
        [3.5, HOLY.light, 0.22],
        [2, HOLY.light, 0.32],
        [0.9, HOLY.core, 0.6],
      ]);
      for (const [w, col, al] of steps) {
        const w0 = u(w) * 0.35,
          w1 = u(w);
        s += poly(
          [
            [src[0] - p[0] * w0, src[1] - p[1] * w0],
            [src[0] + p[0] * w0, src[1] + p[1] * w0],
            [e[0] + p[0] * w1, e[1] + p[1] * w1],
            [e[0] - p[0] * w1, e[1] - p[1] * w1],
          ],
          col,
          al * a * dim,
        );
      }
    }
    s += disc(src[0], src[1], u(7), HOLY.light, 0.25 * a * dim);
    s += disc(src[0], src[1], u(4), HOLY.light, 0.5 * a * dim);
    s += disc(src[0], src[1], u(2), HOLY.core, 0.95 * a * dim);
    return s;
  };

  /**
   * The ribbon: Healing Ribbon's light tied from the target's chest to a
   * nearby ally's, a soft band lifting through an arc, white-hearted,
   * with a bright head while it runs. `k` 0..1 runs it, past 1 fades.
   * @param {Pt} from @param {Pt} to @param {number} [k] @param {number} [a]
   */
  const ribbon = (from, to, k = 1, a = 1) => {
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const c0 = chest(from),
      c1 = chest(to);
    const n = Math.max(2, Math.round(16 * on));
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      const t = i / 16;
      pts.push([
        c0[0] + (c1[0] - c0[0]) * t,
        c0[1] + (c1[1] - c0[1]) * t - u(14) * Math.sin(t * Math.PI),
      ]);
    }
    let s =
      line(pts, HOLY.light, u(4.5), 0.3 * a * dim) + line(pts, HOLY.light, u(2.6), 0.5 * a * dim);
    s += line(pts, HOLY.core, u(1), 0.8 * a * dim);
    const headPt = pts[pts.length - 1] ?? c1;
    if (on < 1) s += disc(headPt[0], headPt[1], u(2.2), HOLY.core, 0.9 * a);
    return s;
  };

  /**
   * The infuse: the Monk's own light as a band from the Monk's chest to
   * the ally's, `w` units wide (the ladder's), its head running across
   * with `k` 0..1, past 1 fading. Three steps like the pour's, the
   * brightest a third of the width.
   * @param {Pt} caster @param {Pt} ally @param {number} w @param {number} [k] @param {number} [a]
   */
  const infuse = (caster, ally, w, k = 1, a = 1) => {
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const c0 = chest(caster),
      c1 = chest(ally);
    const e = /** @type {Pt} */ ([c0[0] + (c1[0] - c0[0]) * on, c0[1] + (c1[1] - c0[1]) * on]);
    const d = /** @type {Pt} */ ([c1[0] - c0[0], c1[1] - c0[1]]);
    const len = Math.hypot(d[0], d[1]) || 1;
    const p = /** @type {Pt} */ ([-d[1] / len, d[0] / len]);
    const steps = /** @type {Array<[number, string, number]>} */ ([
      [1, HOLY.light, 0.25],
      [0.6, HOLY.light, 0.35],
      [0.3, HOLY.core, 0.7],
    ]);
    let s = "";
    for (const [sw, col, al] of steps) {
      const hw = (u(w) * sw) / 2;
      s += poly(
        [
          [c0[0] - p[0] * hw * 0.6, c0[1] - p[1] * hw * 0.6],
          [c0[0] + p[0] * hw * 0.6, c0[1] + p[1] * hw * 0.6],
          [e[0] + p[0] * hw, e[1] + p[1] * hw],
          [e[0] - p[0] * hw, e[1] - p[1] * hw],
        ],
        col,
        al * a * dim,
      );
    }
    if (on < 1) s += disc(e[0], e[1], u(w) * 0.5, HOLY.core, 0.9 * a);
    return s;
  };

  /**
   * The hollow: where the Monk's light left, the banked hand's dark disc
   * and thin gold rim at the Monk's heart, `left` 0..1 of its second.
   * @param {Pt} b @param {number} [left]
   */
  const hollow = (b, left = 1) => {
    const c = chest(b);
    const rr = u(4.2);
    return /** @type {Mark} */ ({
      under: "",
      over:
        disc(c[0], c[1], rr, "#2b2924", 0.5 + 0.4 * left) +
        `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(rr)}" fill="none" stroke="${HOLY.gold}" stroke-width="${f(u(0.5 + 0.9 * left))}" stroke-opacity="${f(0.35 + 0.55 * left)}"/>`,
    });
  };

  /**
   * The sign: a signet's cast, a soft circle the hand draws in the air
   * over the weapon hand, closed when `k` reaches 1, white-hearted.
   * @param {Pt} caster @param {Pt} target @param {number} [k] @param {number} [a]
   */
  const sign = (caster, target, k = 1, a = 1) => {
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const h = hand(caster, target);
    const c = /** @type {Pt} */ ([h[0], h[1] - u(7)]);
    const rr = u(4);
    const n = Math.max(2, Math.round(24 * on));
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      const ang = -TAU / 4 + (i / 24) * TAU;
      pts.push([c[0] + Math.cos(ang) * rr, c[1] + Math.sin(ang) * rr]);
    }
    let s = disc(c[0], c[1], rr * 1.6, HOLY.light, 0.18 * a * dim);
    s += line(pts, HOLY.light, u(1.8), 0.7 * a * dim) + line(pts, HOLY.core, u(0.7), 0.8 * a * dim);
    s += disc(c[0], c[1], u(1.2), HOLY.core, (0.5 + 0.5 * on) * a * dim);
    return s;
  };

  /**
   * The second breath: the signet's doubled heal, the ladder's pour with
   * a taller white core inside it, the bloom one size up.
   * @param {Pt} b @param {number} w @param {number} [k] @param {number} [a]
   */
  const doubledPour = (b, w, k = 1, a = 1) => pour(b, w, k, a) + pour(b, w * 0.5, k, 0.9 * a, 54);

  /**
   * The vigil: a resurrection's long cast over the corpse at `d`: motes
   * falling onto it from `h` units up and a pool gathering under it, `k`
   * 0..1 how far the cast has gone. From a palm (`from`), the motes fall
   * from the hand instead of the sky.
   * @param {Pt} d @param {number} k @param {Rnd} rnd @param {Pt} [from] @param {number} [h]
   */
  const vigil = (d, k, rnd, from, h = 36) => {
    const c = /** @type {Pt} */ ([d[0], d[1] + u(6)]);
    let s = pool(c, 4 + 6 * k, 0.4 + 0.6 * k);
    const n = 4 + Math.round(8 * k);
    for (let i = 0; i < n; i++) {
      const t = rnd();
      const sx = from ? from[0] + (rnd() - 0.5) * u(4) : c[0] + (rnd() - 0.5) * u(BODY) * 2.2;
      const sy = from ? from[1] : c[1] - u(h);
      const x = sx + (c[0] + (rnd() - 0.5) * u(BODY) * 1.6 - sx) * t;
      const y = sy + (c[1] - u(2) - sy) * t;
      s += disc(x, y, u(0.9 + 0.5 * rnd()), HOLY.mote, 0.45 + 0.5 * t);
    }
    return s;
  };

  /**
   * The rise: the land of a resurrection. A soft white column stands on
   * the corpse at `d`, the fallen ellipse fades as the body appears
   * upright inside it, the biggest bloom on the board opens on its chest
   * and the settle runs the whole body. `k` 0..1 is the rise, past 1 the
   * column fades and the body stands. Returns the flat body drawing with
   * its marks, to go in an actor's `flat`.
   * @param {Pt} d @param {string} team @param {number} k @param {Rnd} rnd @param {number} [w]
   */
  const rise = (d, team, k, rnd, w = 14) => {
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const c = /** @type {Pt} */ ([d[0], d[1] + u(6)]);
    const up = /** @type {Pt} */ ([d[0], d[1] + u(6) * (1 - on)]);
    let s = pool(c, w, 0.9 * (0.5 + 0.5 * dim));
    if (on < 1) s += `<g opacity="${f(1 - on)}">${K.fallen(d, team)}</g>`;
    if (on > 0) s += `<g opacity="${f(on)}">${drawBody(up[0], up[1], S, team, BODY)}</g>`;
    if (dim > 0) s += pour(up, w, 1, 0.9 * dim, 62) + pour(up, w * 0.4, 1, 0.9 * dim, 72);
    if (on > 0.4) s += bloom(up, Math.min(1.99, (on - 0.4) * 1.6 + (k > 1 ? k - 1 : 0)), 1, 11);
    if (on > 0.5) s += settle(up, 12, rnd, Math.min(1, (on - 0.5) * 2), 0.5 + 0.5 * dim);
    if (on > 0.6) s += spill(up, 12, Math.min(1.9, (on - 0.6) * 2.5), 0.8);
    return s;
  };

  return {
    ...K,
    bloomFor,
    band,
    spill,
    shared,
    ring,
    circle,
    fan,
    ribbon,
    infuse,
    hollow,
    sign,
    doubledPour,
    vigil,
    rise,
  };
};
