// The Earth Magic enchantments for the signature studies (#5273, slice 13,
// #5327): the nine onBody marks at a given scale, built on the Earth
// vocabulary (earth-study-vocab.mjs: #5310's stone and dust, the obsidian
// shard, the iron filings). It is its own file so the wards slice (#5320)
// and this one can land in either order.
//
// An armour enchantment is worn 5 to 30 s on a body in a fight. Four of the
// nine mean "you are tougher", so each gets its own material and nothing
// else tells them apart: rough ochre earth plates (Armor of Earth), black
// volcanic glass with a sliding white glint (Obsidian Flesh), a faint ochre
// force shell with grit on it (Kinetic Armor), iron filings in two crossing
// loops at the waist (Magnetic Aura), sharp granite slivers on the shoulders
// (Sliver Armor), a low grey iron-dust haze on the legs (Iron Mist), smooth
// granite plates on forearms and shins (Stone Sheath), a matte stone skin
// with fine cracks (Stoneflesh Aura) and ochre dust round the hands (Stone
// Striker). Every mark stays inside r+6 u, under the health bar and the name
// (body-rings.ts, cast-badge.ts). Nothing is red or blue.
//
// Every mark returns { under, over }: strings drawn under the body (ground)
// and over it, as the water statuses study did (#5305), so a body can wear
// several at once and the stacking can be judged.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { earthVocab } from "./earth-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */

export const earthStatusVocab = (/** @type {number} */ S) => {
  const V = earthVocab(S);
  const {
    u,
    BODY,
    TAU,
    EARTH,
    stoneChunks,
    dustPuff,
    obsidianShard,
    chipSpray,
    feetAt,
    feet,
    rot,
  } = V;
  const R = u(BODY);

  // The enchantments' own tones, next to EARTH's. `plate` is Armor of Earth's
  // crusted earth, a shade deeper than the dust ochre so it reads as a lump,
  // not a puff. `glint` is the one white in the family, Obsidian Flesh's
  // edge light, strokes only. `haze` is Iron Mist's grey, darker than any
  // water mist. `skin` is Stoneflesh's matte grey-ochre. `sheathLit` is the
  // single pale line a smooth plate carries.
  const TONE = {
    plate: "#b67a34",
    plateLit: "#dba86a",
    plateDark: "#6e4a22",
    glint: "#f4f1fa",
    haze: "#767c84",
    hazeLit: "#aab2bc",
    skin: "#7e7667",
    skinLit: "#9a9284",
    sheathLit: "#bdb6a8",
    shell: "#d9b27a",
  };

  const over = (/** @type {string} */ s) => /** @type {Mark} */ ({ under: "", over: s });
  const both = (/** @type {string} */ un, /** @type {string} */ ov) =>
    /** @type {Mark} */ ({ under: un, over: ov });

  /** A point on the body at angle `ang` (screen sense), `k` radii out. @param {Pt} b */
  const at = (b, /** @type {number} */ ang, /** @type {number} */ k) =>
    /** @type {Pt} */ ([b[0] + Math.cos(ang) * R * k, b[1] + Math.sin(ang) * R * k]);

  /** A stroked circle. @param {Pt} c */
  const ring = (
    c,
    /** @type {number} */ r,
    /** @type {string} */ col,
    /** @type {number} */ w,
    a = 1,
  ) =>
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-opacity="${f(a)}"/>`;

  /** A short dash centred on `p` along `ang`, `len` long. @param {Pt} p */
  const dash = (
    p,
    /** @type {number} */ ang,
    /** @type {number} */ len,
    /** @type {string} */ col,
    /** @type {number} */ w,
    a = 1,
  ) => line([rot(p, -len / 2, 0, ang), rot(p, len / 2, 0, ang)], col, w, a);

  /** Grit: `n` small ochre specks within `r` of `p`, `drop` px lower each (a trickle). @param {Pt} p @param {Rnd} rnd */
  const grit = (p, /** @type {number} */ n, /** @type {number} */ r, rnd, a = 0.9, drop = 0) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = rnd() * TAU,
        d = rnd() * r;
      s += disc(
        p[0] + Math.cos(ang) * d,
        p[1] + Math.sin(ang) * d * 0.6 + drop * rnd(),
        u(0.7 + rnd() * 0.5),
        i % 3 ? EARTH.ochre : EARTH.dust,
        a,
      );
    }
    return s;
  };

  // ---- Armor of Earth: rough ochre earth plates -------------------------------------

  /**
   * One crusted earth plate at `p`, `r` across: a seven-sided lump with a
   * rough outline, the dark edge all round, ochre face, the south-east
   * facet in `plateDark`, a lit north-west rim and two grit flecks. Rough
   * is the point: Stone Sheath's plates are smooth.
   * @param {Pt} p @param {number} r @param {number} ang @param {Rnd} rnd
   */
  const roughPlate = (p, r, ang, rnd, a = 1) => {
    const ks = [1, 0.78, 0.95, 0.72, 1, 0.8, 0.9];
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 7; i++) {
      const aa = ang + (i / 7) * TAU + (rnd() - 0.5) * 0.25;
      const kk = (ks[i] ?? 1) * (0.92 + rnd() * 0.16);
      pts.push([p[0] + Math.cos(aa) * r * kk, p[1] + Math.sin(aa) * r * kk * 0.9]);
    }
    const inner = pts.map(
      ([x, y]) => /** @type {Pt} */ ([p[0] + (x - p[0]) * 0.8, p[1] + (y - p[1]) * 0.8]),
    );
    let s = poly(pts, EARTH.edge, 0.92 * a);
    s += poly(inner, TONE.plate, 0.98 * a);
    const se = [...inner].sort((m, n) => n[0] + n[1] - (m[0] + m[1]));
    s += poly([se[0] ?? p, se[1] ?? p, se[2] ?? p, p], TONE.plateDark, 0.6 * a);
    const nw = [...se].reverse();
    s += line([nw[0] ?? p, nw[1] ?? p, nw[2] ?? p], TONE.plateLit, u(0.7), 0.85 * a);
    s += disc(p[0] - r * 0.2, p[1] - r * 0.1, u(0.6), EARTH.dust, 0.8 * a);
    s += disc(p[0] + r * 0.25, p[1] + r * 0.2, u(0.5), EARTH.ochrePale, 0.7 * a);
    return s;
  };

  /**
   * Armor of Earth: four earth plates crusted on the shoulders (0.6 r at
   * 0.62 and 0.88 TAU), the chest (0.42 r south) and the nape (0.3 r north).
   * `k` is the cast's gathering (plates grow). While `moving` (±1, the
   * direction's sign) grit trickles from the plates' undersides and a low
   * puff follows the feet: the slowness. `rimmed` puts the dark-floor rim
   * on that puff.
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, k?: number, moving?: number, rimmed?: boolean }} [o]
   */
  const earthPlates = (b, rnd, o = {}) => {
    const a = o.a ?? 1,
      k = o.k ?? 1;
    const spots = /** @type {Array<[number, number, number]>} */ ([
      [TAU * 0.62, 0.6, u(5.8)],
      [TAU * 0.88, 0.6, u(5.8)],
      [TAU * 0.25, 0.42, u(4.8)],
      [TAU * 0.75, 0.3, u(3.6)],
    ]);
    let s = "";
    spots.forEach(([ang, kr, r], i) => {
      s += roughPlate(at(b, ang, kr), r * k, ang + i * 0.9, rnd, a);
    });
    let un = "";
    if (o.moving) {
      for (const [ang, kr] of spots) {
        const p = at(b, ang, kr);
        s += grit([p[0] - o.moving * u(2), p[1] + u(4)], 5, u(2.5), rnd, 0.95 * a, u(8));
      }
      un = dustPuff(
        [b[0] - o.moving * R * 0.9, b[1] + R * 0.8],
        u(6),
        0.55 * a,
        rnd,
        o.rimmed,
        0.6,
      );
    }
    if (k < 1) s += grit(b, 10, R * 0.9, rnd, 0.9 * a);
    return both(un, s);
  };

  /**
   * Armor of Earth's end beat: the plates shrink and go, and their earth
   * drops as small chunks round the feet under a settling puff. `t` 0..1.
   * @param {Pt} b @param {Rnd} rnd @param {number} t
   */
  const earthPlatesEnd = (b, rnd, t, rimmed = false) => {
    const m = earthPlates(b, rnd, { a: 1 - t * 0.7, k: 1 - t * 0.6 });
    const fp = feet(b);
    const un =
      stoneChunks(fp, 6, u(9), rnd, Math.min(1, t * 1.4), 0.9) +
      dustPuff(fp, u(7), 0.8, rnd, rimmed, 0.3 + t * 0.6);
    return both(un + m.under, m.over);
  };

  // ---- Obsidian Flesh (elite): black volcanic glass ----------------------------------

  /**
   * Obsidian Flesh: the whole body glazed in black glass, 0.92 r, with three
   * `glass` facets, a dark rim and a sharp white edge glint, a 0.14 TAU arc
   * near the rim that slides round with `phase` (0..1, one turn per 4 s).
   * `k` is the glaze climbing at the cast (alpha and a few shards forming at
   * the feet). `cracked` (0..1) is the end: pale crack lines and flakes of
   * glass flying off, with the glint gone.
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, k?: number, phase?: number, cracked?: number }} [o]
   */
  const obsidianGlaze = (b, rnd, o = {}) => {
    const a = o.a ?? 1,
      k = o.k ?? 1,
      ph = o.phase ?? 0,
      cr = o.cracked ?? 0;
    const r = R * 0.92;
    let s = disc(b[0], b[1], r, EARTH.obsidian, 0.88 * a * k);
    const facets = /** @type {Array<[number, number, number]>} */ ([
      [TAU * 0.6, 0.5, 0.62],
      [TAU * 0.12, 0.42, 0.55],
      [TAU * 0.86, 0.3, 0.5],
    ]);
    for (const [ang, kr, len] of facets) {
      const c = at(b, ang, kr * 0.9);
      const pts = /** @type {Pt[]} */ ([
        rot(c, -r * len * 0.5, 0, ang + 0.4),
        rot(c, 0, -r * 0.16, ang + 0.4),
        rot(c, r * len * 0.5, 0, ang + 0.4),
        rot(c, 0, r * 0.16, ang + 0.4),
      ]);
      s += poly(pts, EARTH.glass, 0.6 * a * k);
    }
    s += ring(b, r, EARTH.glass, u(0.9), 0.8 * a * k);
    if (cr === 0 && k >= 1) {
      // the glint: north-west at phase 0, sliding clockwise
      const g0 = TAU * 0.62 + ph * TAU;
      const pts = /** @type {Pt[]} */ ([]);
      for (let i = 0; i <= 8; i++) pts.push(at(b, g0 + (i / 8) * TAU * 0.14, 0.8));
      s += line(pts, TONE.glint, u(1.2), 0.95 * a);
      const tip = pts[8] ?? b;
      s += disc(tip[0], tip[1], u(1.1), TONE.glint, 0.95 * a);
      s += line([pts[0] ?? b, pts[3] ?? b], TONE.glint, u(0.5), 0.5 * a);
    }
    if (k < 1) {
      for (let i = 0; i < 5; i++) {
        const p = feetAt(b, TAU * (0.1 + i * 0.08), 0.9);
        s += obsidianShard([p[0], p[1] - u(3) * k], u(4), u(2), -TAU / 4 + (rnd() - 0.5) * 0.4, a);
      }
    }
    if (cr > 0) {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * TAU + 0.3;
        const p0 = at(b, ang, 0.15),
          p1 = at(b, ang + 0.25, 0.5 * cr + 0.2),
          p2 = at(b, ang - 0.1, 0.9);
        s += line([p0, p1, p2], EARTH.violetGlint, u(0.7), 0.85 * a);
      }
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * TAU + 0.5 + rnd() * 0.2;
        const p = at(b, ang, 1.05 + cr * 0.4);
        s += obsidianShard(p, u(3.5), u(1.8), ang + (rnd() - 0.5) * 0.5, a * (1 - cr * 0.4));
      }
    }
    return over(s);
  };

  // ---- Kinetic Armor: a force shell ---------------------------------------------------

  /**
   * Kinetic Armor: a faint ochre force shell close on the body, a 1.8 u
   * stroke at 0.9 r (inside the team ring) over a thin fill, with seven grit specks
   * sitting on its surface. `pulse` (0..1) is one renewal: the shell
   * brightens and a ring swells off it from r+1 to r+5.5 and fades, 300 ms.
   * `k` is the cast.
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, k?: number, pulse?: number }} [o]
   */
  const kineticShell = (b, rnd, o = {}) => {
    const a = o.a ?? 1,
      k = o.k ?? 1;
    const r = R * 0.9 * k;
    const bright = o.pulse === undefined ? 0 : 1 - o.pulse;
    let s = disc(b[0], b[1], r, EARTH.ochre, (0.2 + 0.1 * bright) * a);
    s += ring(b, r, TONE.shell, u(1.8), (0.6 + 0.4 * bright) * a);
    s += ring(b, r - u(1.4), EARTH.ochre, u(0.6), 0.4 * a);
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * TAU + rnd() * 0.5;
      const p = at(b, ang, 0.9 * k);
      s += disc(p[0], p[1], u(1.15), EARTH.ochre, 0.95 * a);
      s += disc(p[0] - u(0.35), p[1] - u(0.35), u(0.5), TONE.shell, 0.95 * a);
    }
    if (o.pulse !== undefined) {
      const pr = R + u(1 + 4.5 * o.pulse);
      s += ring(b, pr, TONE.shell, u(1.8), 0.95 * (1 - o.pulse) * a);
      s += ring(b, pr, EARTH.ochre, u(0.6), 0.6 * (1 - o.pulse) * a);
    }
    return over(s);
  };

  // ---- Magnetic Aura: two loops of filings at the waist ------------------------------

  /** A point on a tilted ellipse round `c`. @param {Pt} c */
  const onLoop = (
    c,
    /** @type {number} */ rx,
    /** @type {number} */ ry,
    /** @type {number} */ tilt,
    /** @type {number} */ ang,
  ) => rot(c, Math.cos(ang) * rx, Math.sin(ang) * ry, tilt);

  /**
   * Magnetic Aura: iron filings orbiting the waist in two crossing loops,
   * 32 u across (Magnetic Surge's chest loop, #5310, is 20 u and one), each
   * loop a lit line with a dark iron sheen beside it and five filings
   * on it. The loops sit 3 u below the centre and tilt ±18°, so they cross
   * at the front and back. `k` turns the filings (0..1 a lap). `dropped`
   * (0..1) is the end: the filings fall to the feet and the loops fade.
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, k?: number, dropped?: number, rimmed?: boolean }} [o]
   */
  const filingLoops = (b, rnd, o = {}) => {
    const a = o.a ?? 1,
      k = o.k ?? 0,
      dr = o.dropped ?? 0;
    const c = /** @type {Pt} */ ([b[0], b[1] + u(3)]);
    const rx = u(16),
      ry = u(5.5);
    let s = "";
    let un = "";
    for (const tilt of [TAU * 0.05, -TAU * 0.05]) {
      const pts = /** @type {Pt[]} */ ([]);
      for (let i = 0; i <= 24; i++) pts.push(onLoop(c, rx, ry, tilt, (i / 24) * TAU));
      s += line(
        pts.map(([x, y]) => /** @type {Pt} */ ([x, y + u(0.7)])),
        EARTH.iron,
        u(2),
        0.6 * a * (1 - dr),
      );
      s += line(pts, EARTH.ironLit, u(1.1), 0.85 * a * (1 - dr));
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * TAU + k * TAU + tilt * 2 + rnd() * 0.15;
        const q = onLoop(c, rx, ry, tilt, ang);
        if (dr > 0) {
          const g = feetAt(b, ang + tilt, 1 + dr * 0.3);
          const p = /** @type {Pt} */ ([q[0] + (g[0] - q[0]) * dr, q[1] + (g[1] - q[1]) * dr]);
          const d = dash(p, (ang + TAU / 4) * (1 - dr), u(2.2), EARTH.iron, u(1.6), 0.95 * a);
          if (dr > 0.6) un += d;
          else s += d;
        } else {
          const ang2 = Math.atan2(Math.cos(ang) * ry, -Math.sin(ang) * rx) + tilt;
          s += dash(q, ang2, u(3.6), EARTH.iron, u(2.8), 0.95 * a);
          s += dash(rot(q, 0, -u(0.7), ang2), ang2, u(3.4), EARTH.ironLit, u(1), 0.95 * a);
        }
      }
    }
    if (dr > 0.6) un += dustPuff(feet(b), u(5), 0.4 * a, rnd, o.rimmed, 0.6);
    return both(un, s);
  };

  // ---- Sliver Armor: a spiny ridge ----------------------------------------------------

  /**
   * One stone sliver standing out from `p` along `ang`, `len` long and `w`
   * wide at the base: a dark-edged granite needle with a `facet` half and
   * a pale tip.
   * @param {Pt} p @param {number} ang @param {number} len @param {number} w
   */
  const sliver = (p, ang, len, w, a = 1) => {
    const tip = rot(p, len, 0, ang);
    const l = rot(p, 0, -w / 2, ang),
      r = rot(p, 0, w / 2, ang);
    const base = rot(p, -u(0.8), 0, ang);
    let s = poly(
      [
        rot(p, -u(1.2), -w / 2 - u(0.5), ang),
        rot(p, len + u(0.9), 0, ang),
        rot(p, -u(1.2), w / 2 + u(0.5), ang),
      ],
      EARTH.edge,
      0.9 * a,
    );
    s += poly([l, tip, r, base], EARTH.granite, 0.98 * a);
    s += poly([rot(p, 0, 0, ang), tip, r, base], EARTH.facet, 0.7 * a);
    s += line([l, tip], EARTH.crystal, u(0.45), 0.8 * a);
    return s;
  };

  /**
   * Sliver Armor: nine sharp slivers on the shoulders and back, the north
   * half of the rim from 0.55 to 0.95 TAU, 5 to 8 u long from 0.85 r and
   * pointing out (the longest tip at r+6),
   * with two shorter ones at the sides. `quiver` (±1) leans them all a
   * little one way: the ridge trembles. `k` is the cast (they grow out).
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, k?: number, quiver?: number }} [o]
   */
  const sliverRidge = (b, rnd, o = {}) => {
    const a = o.a ?? 1,
      k = o.k ?? 1,
      q = (o.quiver ?? 0) * 0.09;
    let s = "";
    for (let i = 0; i < 9; i++) {
      const ang = TAU * (0.55 + (i / 8) * 0.4);
      const len = u(5 + (i % 3) * 1.5) * k;
      s += sliver(at(b, ang, 0.85), ang + q + (rnd() - 0.5) * 0.12, len, u(3.2), a);
    }
    s += sliver(at(b, TAU * 0.49, 0.9), TAU * 0.49 + q, u(5) * k, u(2.6), a);
    s += sliver(at(b, TAU * 0.01, 0.9), TAU * 0.01 + q, u(5) * k, u(2.6), a);
    if (k < 1) s += chipSpray(b, 8, R * 1.3, rnd, 0.8 * a);
    return over(s);
  };

  // ---- Iron Mist: a low grey iron-dust haze -------------------------------------------

  /**
   * Iron Mist: a low grey iron-dust haze clinging to the legs and the lower
   * torso: fourteen heavy `haze` discs across the south half of the body,
   * spilling to 1.2 r past the feet, grainy with dark iron specks and eight
   * metallic flecks catching light. It is darker and grainier than Armor
   * of Mist's white water mist (#5305). `rimmed` adds the lit rim on each
   * disc (dark floors). While `moving` (±1) the haze trails a little.
   * `k` is the cast (it gathers from the feet).
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, k?: number, moving?: number, rimmed?: boolean }} [o]
   */
  const ironHaze = (b, rnd, o = {}) => {
    const a = o.a ?? 1,
      k = o.k ?? 1,
      mv = o.moving ?? 0;
    let s = "";
    for (let i = 0; i < 14; i++) {
      const row = Math.floor(i / 7),
        col = i % 7;
      const x =
        b[0] + ((col / 6 - 0.5) * (row ? 2.3 : 1.7) + (rnd() - 0.5) * 0.2) * R - mv * rnd() * u(6);
      const y = b[1] + R * ((row ? 0.95 : 0.4) + (rnd() - 0.5) * 0.2) * k + (1 - k) * R * 0.9;
      const rr = u((row ? 3.2 : 2.6) + rnd() * 1.4);
      s += disc(x, y, rr, TONE.haze, 0.55 * a);
      s += disc(x, y + rr * 0.3, rr * 0.7, TONE.haze, 0.55 * a);
      if (o.rimmed) s += ring([x, y], rr, TONE.hazeLit, u(0.5), 0.45 * a);
    }
    for (let i = 0; i < 10; i++) {
      const x = b[0] + (rnd() - 0.5) * 1.7 * R,
        y = b[1] + R * (0.15 + rnd() * 0.75);
      s += disc(x, y, u(0.6), EARTH.iron, 0.9 * a);
    }
    for (let i = 0; i < 8; i++) {
      const x = b[0] + (rnd() - 0.5) * 1.6 * R,
        y = b[1] + R * (0.1 + rnd() * 0.8);
      s += dash([x, y], rnd() * TAU, u(1.8), EARTH.ironLit, u(0.8), 0.95 * a);
    }
    return over(s);
  };

  // ---- Stone Sheath: smooth granite plates ---------------------------------------------

  /**
   * One smooth granite plate: a rounded bar centred on `p` along `ang`,
   * `len` by `w`, with the dark edge, a `facet` strip on the south-east
   * side and one pale line along the lit edge. No jitter: smooth is what
   * tells it from Armor of Earth.
   * @param {Pt} p @param {number} ang @param {number} len @param {number} w
   */
  const smoothPlate = (p, ang, len, w, a = 1) => {
    const d = (/** @type {number} */ ax, /** @type {number} */ ay) => rot(p, ax, ay, ang);
    const n = 6;
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      const t = -TAU / 4 + (i / n) * TAU * 0.5;
      pts.push(d(len / 2 - w / 2 + Math.cos(t) * (w / 2), Math.sin(t) * (w / 2)));
    }
    for (let i = 0; i <= n; i++) {
      const t = TAU / 4 + (i / n) * TAU * 0.5;
      pts.push(d(-len / 2 + w / 2 + Math.cos(t) * (w / 2), Math.sin(t) * (w / 2)));
    }
    const grow = (/** @type {number} */ g) =>
      pts.map(([x, y]) => /** @type {Pt} */ ([p[0] + (x - p[0]) * g, p[1] + (y - p[1]) * g]));
    let s = poly(grow(1.18), EARTH.edge, 0.9 * a);
    s += poly(pts, EARTH.granite, 0.98 * a);
    const seSide = pts.filter(([x, y]) => x + y > p[0] + p[1]);
    if (seSide.length > 2) s += poly([...seSide, p], EARTH.facet, 0.55 * a);
    s += line(
      [d(-len / 2 + w / 2, -w / 2), d(len / 2 - w / 2, -w / 2)],
      TONE.sheathLit,
      u(0.6),
      0.9 * a,
    );
    return s;
  };

  /**
   * Stone Sheath on a body: thin smooth granite plates fitted along the
   * forearms (the east and west rim at mid height, 9 by 3.2 u, upright)
   * and the shins (the south rim at 0.18 and 0.32 TAU, 7 by 3 u). `k` is
   * the cast (they slide on from the rim).
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, k?: number }} [o]
   */
  const sheathPlates = (b, rnd, o = {}) => {
    const a = o.a ?? 1,
      k = o.k ?? 1;
    let s = "";
    s += smoothPlate(at(b, 0, 0.98), TAU / 4, u(9) * k, u(3.2), a);
    s += smoothPlate(at(b, TAU / 2, 0.98), TAU / 4, u(9) * k, u(3.2), a);
    s += smoothPlate(at(b, TAU * 0.19, 0.88), TAU * 0.19 + TAU / 4, u(7) * k, u(3), a);
    s += smoothPlate(at(b, TAU * 0.31, 0.88), TAU * 0.31 + TAU / 4, u(7) * k, u(3), a);
    if (k < 1) s += grit(b, 6, R, rnd, 0.8 * a);
    return over(s);
  };

  /**
   * Stone Sheath's impact at one centre (the caster, and again the ally):
   * stone shards bursting out to 26 u with a dust puff, `k` the flight
   * (0 flung, 1 landed).
   * @param {Pt} p @param {Rnd} rnd @param {number} k
   */
  const sheathBurst = (p, rnd, k, rimmed = false) =>
    dustPuff(p, u(10), 0.75, rnd, rimmed, 0.3 + k * 0.5) +
    stoneChunks(p, 7, u(22), rnd, k, 0.95) +
    chipSpray(p, 10, u(26), rnd, 0.9);

  // ---- Stoneflesh Aura: a stone skin ---------------------------------------------------

  /**
   * Stoneflesh Aura: the skin turned to matte grey-ochre stone, a 0.9 r
   * disc of `skin` with a stipple of granite and facet specks and five fine
   * crack lines. No highlight, no plates: a texture. `k` is the cast (it
   * spreads from the centre). `flaking` (0..1) is the end: thin flakes
   * lift off and fall round the feet in dust.
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, k?: number, flaking?: number, rimmed?: boolean }} [o]
   */
  const stoneSkin = (b, rnd, o = {}) => {
    const a = o.a ?? 1,
      k = o.k ?? 1,
      fl = o.flaking ?? 0;
    const r = R * 0.9 * k;
    let s = disc(b[0], b[1], r, TONE.skin, 0.78 * a * (1 - fl * 0.6));
    s += ring(b, r, EARTH.facet, u(0.7), 0.6 * a * (1 - fl));
    for (let i = 0; i < 16; i++) {
      const ang = rnd() * TAU,
        d = Math.sqrt(rnd()) * r * 0.92;
      s += disc(
        b[0] + Math.cos(ang) * d,
        b[1] + Math.sin(ang) * d,
        u(0.7 + rnd() * 0.5),
        i % 2 ? TONE.skinLit : EARTH.facet,
        0.75 * a * (1 - fl * 0.6),
      );
    }
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * TAU + 0.7 + rnd() * 0.3;
      const p0 = at(b, ang, 0.2 + rnd() * 0.2),
        p1 = at(b, ang + 0.3, 0.5),
        p2 = at(b, ang + 0.1, 0.75 + fl * 0.1);
      s += line([p0, p1, p2], EARTH.crack, u(0.6), 0.8 * a);
    }
    let un = "";
    if (fl > 0) {
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * TAU + 0.4 + rnd() * 0.3;
        const p = at(b, ang, 0.95 + fl * 0.5);
        const q = /** @type {Pt} */ ([p[0], p[1] + fl * u(6)]);
        s += poly(
          [
            rot(q, -u(2), 0, ang),
            rot(q, 0, -u(1.2), ang),
            rot(q, u(2), 0, ang),
            rot(q, 0, u(1), ang),
          ],
          TONE.skin,
          0.9 * a,
        );
        s += line([rot(q, -u(2), 0, ang), rot(q, 0, -u(1.2), ang)], TONE.skinLit, u(0.5), 0.9 * a);
      }
      un = dustPuff(feet(b), u(7), 0.6 * a, rnd, o.rimmed, 0.3 + fl * 0.5);
    }
    return both(un, s);
  };

  // ---- Stone Striker: dust round the hands ---------------------------------------------

  /**
   * Stone Striker: small ochre dust swirls round both hands (the east and
   * west rim, a touch high): three arcs of dust spiralling round each hand,
   * turned by `phase`, two low dust discs and four grit specks drifting off.
   * `rimmed` puts the lit rim on the discs. `k` is the cast.
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, k?: number, phase?: number, rimmed?: boolean }} [o]
   */
  const dustHands = (b, rnd, o = {}) => {
    const a = o.a ?? 1,
      k = o.k ?? 1,
      ph = o.phase ?? 0;
    let s = "";
    for (const side of [1, -1]) {
      const h = /** @type {Pt} */ ([b[0] + side * R * 1.02, b[1] - u(1.5)]);
      for (let j = 0; j < 3; j++) {
        const rr = u(2.6 + j * 1.3) * k;
        const a0 = ph * TAU * side + j * 2.1;
        const pts = /** @type {Pt[]} */ ([]);
        for (let i = 0; i <= 6; i++) {
          const ang = a0 + (i / 6) * TAU * 0.42;
          pts.push([h[0] + Math.cos(ang) * rr, h[1] + Math.sin(ang) * rr * 0.75]);
        }
        s += line(pts, j % 2 ? EARTH.ochre : EARTH.dust, u(1.3), 0.85 * a);
      }
      for (let j = 0; j < 2; j++) {
        const p = /** @type {Pt} */ ([h[0] + (rnd() - 0.5) * u(4), h[1] + u(2) + rnd() * u(3)]);
        s += disc(p[0], p[1], u(2.2) * k, EARTH.dust, 0.6 * a);
        if (o.rimmed) s += ring(p, u(2.2) * k, EARTH.rim, u(0.5), 0.45 * a);
      }
      s += grit([h[0] + side * u(3), h[1] - u(2)], 5, u(4.5), rnd, 0.95 * a);
    }
    return over(s);
  };

  return {
    ...V,
    TONE,
    R,
    at,
    ring,
    dash,
    grit,
    over,
    both,
    roughPlate,
    earthPlates,
    earthPlatesEnd,
    obsidianGlaze,
    kineticShell,
    filingLoops,
    sliverRidge,
    ironHaze,
    smoothPlate,
    sheathPlates,
    sheathBurst,
    stoneSkin,
    dustHands,
  };
};
