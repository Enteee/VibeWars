// The Arcane vocabulary for the signature studies (#5273): the shapes the
// first Mesmer slice (Domination Magic strikes and shatters) draws, at a
// given scale, so the later Arcane boards (Domination interrupts and hexes,
// Illusion, Inspiration, Fast Casting) draw the same glass.
//
// Arcane is the mind under attack. Everything happens at the target's head,
// at head height, in the instant: a Mesmer spell has no projectile and no
// travel, so the beat that is "travel" elsewhere is a straight thread of
// thought from the caster's hand to the target's head, and the impact is a
// pane of glass that forms round the head and shatters. Nothing is drawn on
// the ground but the dust a shatter leaves for a moment. Energy is motes:
// small glass squares that leave the head and burn into pink sparks. Damage
// that spreads to nearby foes is a mirrored echo: open rings that ripple from
// the struck body to its neighbours.
//
// Colour: prismatic violet-pink glass. A white-lilac highlight (#f7ecff) in
// a lilac pane (#d9a9ff) stepped to violet (#b35fe0) and a pink prism edge
// (#ff8fd4), all inside a dark plum outline (#4e2466), which is what carries
// it on pale stone and snow. The pink is strokes and sparks only, never a
// fill, because the foe red is forty degrees away. Nothing is blue.
//
// What it is kept apart from, on the board: the #3191 hex halo (#a77bff, a
// broken hexagon), the Dark family's smoke (#4a3660), Water's ice shards
// (#eef7f8 / #3f8a94) and Air's jagged fork. Every shape is a flat fill, a
// polyline or a stepped-alpha disc, which is all SignaturePainter has.

import { C, body, disc, f, line, poly } from "./skill-signature-study-lib.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

export const arcaneVocab = (/** @type {number} */ S) => {
  const u = (/** @type {number} */ n) => n * S;
  const BODY = 14;
  const HEAD = u(18);
  const TAU = Math.PI * 2;

  // The Arcane palette. `glass` is the highlight of every pane and shard,
  // `pane` the sheet, `violet` its inner step and the glyph ring's line,
  // `pink` the prism edge and the spark a burning mote leaves, `plum` the
  // dark outline every pane, shard, ring and thread keeps so it reads on pale
  // floors. `mote` is an energy mote, `dust` the settled shard dust. The rest
  // are other languages, drawn here only to prove Arcane reads apart.
  const ARCANE = {
    glass: "#f7ecff",
    pane: "#d9a9ff",
    violet: "#b35fe0",
    pink: "#ff8fd4",
    plum: "#4e2466",
    mote: "#e6c8ff",
    dust: "#b9a4cc",
    weary: "#a99ab8",
    hexHalo: "#a77bff",
    brass: "#e8c27a",
    castGlow: "#e8e2d0",
    eliteGold: "#d4a72c",
    darkSmoke: "#4a3660",
    darkRim: "#8d74a8",
    ice: "#eef7f8",
    iceTeal: "#3f8a94",
    airFork: "#e9e3ff",
  };

  // The two darkest shipped floors (#5287 board) and the three palest: the
  // snow ground, the coast's wet sand and the heavenly act tone. Lilac glass
  // on pale stone is this family's risk; the plum edge is the answer.
  const TRAIN = { fill: "#353926", dark: "#2b3020", light: "#444c35" };
  const HALL = { fill: "#3a3834", dark: "#33312d", light: "#403e39" };
  const SNOW = { fill: "#7d8a8e", dark: "#6f7b7f", light: "#8a979b" };
  const WET_SAND = { fill: "#878472", dark: "#787564", light: "#959281" };
  const HEAVENLY = { fill: "#e8dfc8", dark: "#d8ceb4", light: "#f2ead6" };

  // ---- geometry ------------------------------------------------------------------

  /** @param {Pt} a @param {Pt} b @param {number} t @param {number} [lift] */
  const along = (a, b, t, lift = 0) =>
    /** @type {Pt} */ ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - lift]);

  /** Unit direction a → b. @param {Pt} a @param {Pt} b */
  const dir = (a, b) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    return /** @type {Pt} */ ([dx / l, dy / l]);
  };

  /** @param {Pt} p @param {Pt} d @param {number} k */
  const step = (p, d, k) => /** @type {Pt} */ ([p[0] + d[0] * k, p[1] + d[1] * k]);

  /** The caster's hand: on the body rim toward the target, a touch high. @param {Pt} c @param {Pt} t */
  const hand = (c, t) => {
    const d = dir(c, t);
    return /** @type {Pt} */ ([c[0] + d[0] * u(13), c[1] + d[1] * u(13) - u(3)]);
  };

  /** The head point of a body: where every Arcane strike lands. @param {Pt} b */
  const head = (b) => /** @type {Pt} */ ([b[0], b[1] - HEAD]);

  /** The chest: where a signet's seal sits. @param {Pt} b */
  const chest = (b) => /** @type {Pt} */ ([b[0], b[1] - u(5)]);

  /** The feet: the south rim of the body, where an enchantment ring lies and dust settles. @param {Pt} b */
  const feet = (b) => /** @type {Pt} */ ([b[0], b[1] + u(BODY) * 0.85]);

  /** @param {Pt} c @param {number} rx @param {number} ry @param {string} fill @param {number} a */
  const ellipse = (c, rx, ry, fill, a) =>
    `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" fill-opacity="${f(a)}"/>`;

  /** An ellipse outline. @param {Pt} c @param {number} rx @param {number} ry @param {string} col @param {number} w @param {number} a @param {string} [extra] */
  const ering = (c, rx, ry, col, w, a, extra = "") =>
    `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-opacity="${f(a)}"${extra}/>`;

  /** A ground ellipse outline (the ground is seen at a slant: ry is half rx). @param {Pt} c @param {number} r @param {string} col @param {number} w @param {number} a @param {string} [extra] */
  const groundRing = (c, r, col, w, a, extra = "") => ering(c, r, r * 0.5, col, w, a, extra);

  /** Points of a parallelogram sheet centred on `p`: `w` wide, `h` tall, leaning by `tilt` (a fraction of h), scaled by `s`. @param {Pt} p @param {number} w @param {number} h @param {number} tilt @param {number} s */
  const sheet = (p, w, h, tilt, s) => {
    const hw = (w * s) / 2,
      hh = (h * s) / 2,
      sk = tilt * hh;
    return /** @type {Pt[]} */ ([
      [p[0] - hw, p[1] - hh + sk],
      [p[0] + hw, p[1] - hh - sk],
      [p[0] + hw, p[1] + hh - sk],
      [p[0] - hw, p[1] + hh + sk],
    ]);
  };

  // ---- the pane ------------------------------------------------------------------

  /**
   * A pane of glass round a head point `p`: `w` × `h` units, leaning by
   * `tilt`. Four steps from the outside in: plum edge, pink prism step,
   * violet step, lilac pane, with a white-lilac highlight bar across the top
   * left. `k` is the beat: 0 the first sliver, 1 whole, and above 1 cracked
   * (crack lines run from the centre to the edge, more of them as k grows).
   * @param {Pt} p @param {number} w @param {number} h @param {number} [k] @param {number} [a] @param {number} [tilt] @param {Rnd} [rnd]
   */
  const pane = (p, w, h, k = 1, a = 1, tilt = 0.22, rnd = () => 0.5) => {
    const on = Math.min(k, 1);
    const sc = 0.3 + 0.7 * on;
    const W = u(w),
      H = u(h);
    // glass is see-through: one translucent lilac fill, then the steps as
    // frames round it, plum outside, pink, violet inside
    let s = poly(sheet(p, W, H, tilt, sc), ARCANE.pane, 0.38 * a);
    const frames = [
      [1.0, ARCANE.plum, u(2.2), 0.9],
      [0.9, ARCANE.pink, u(1.1), 0.9],
      [0.78, ARCANE.violet, u(0.9), 0.7],
    ];
    for (const [sw, col, wd, al] of /** @type {Array<[number, string, number, number]>} */ (frames))
      s += poly(
        sheet(p, W, H, tilt, sc * sw),
        "none",
        0,
        ` stroke="${col}" stroke-width="${f(wd)}" stroke-opacity="${f(al * a)}" stroke-linejoin="round"`,
      );
    // the highlight: a thin bar along the upper left, glass white
    const q = sheet(p, W, H, tilt, sc * 0.5);
    s += line(
      [along(q[0], q[1], 0.08, -u(0.5)), along(q[0], q[1], 0.55, -u(0.5))],
      ARCANE.glass,
      u(1.8),
      0.9 * a,
    );
    if (k > 1) {
      const n = Math.min(6, 2 + Math.floor((k - 1) * 8));
      s += cracks(p, W * sc * 0.5, H * sc * 0.5, n, rnd, a);
    }
    return s;
  };

  /**
   * Crack lines from `p` to the edge of a `rx` × `ry` sheet: each a thin
   * white hairline over a plum one, kinked once. @param {Pt} p @param {number} rx @param {number} ry @param {number} n @param {Rnd} rnd @param {number} [a]
   */
  const cracks = (p, rx, ry, n, rnd, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const th = (i / n) * TAU + rnd() * 0.6;
      const end = /** @type {Pt} */ ([p[0] + Math.cos(th) * rx, p[1] + Math.sin(th) * ry]);
      const mid = along(p, end, 0.45 + rnd() * 0.2);
      const kink = /** @type {Pt} */ ([
        mid[0] - Math.sin(th) * u(1.5),
        mid[1] + Math.cos(th) * u(1.5),
      ]);
      s += line([p, kink, end], ARCANE.plum, u(1.1), 0.8 * a);
      s += line([p, kink, end], ARCANE.glass, u(0.5), 0.95 * a);
    }
    return s;
  };

  /**
   * The shatter: `n` glass shards flying out of `p`, `r` units at k = 1,
   * falling as k grows. Each is a thin triangle pointed outward, lilac with a
   * plum edge and a pink glint on one side; one in three carries a four-point
   * glass sparkle. `a` fades the lot.
   * @param {Pt} p @param {number} r @param {number} n @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const shards = (p, r, n, rnd, k = 1, a = 1) => {
    let s = k <= 1.1 ? flash(p, r * 0.55, a * (1.1 - k) * 4) : "";
    for (let i = 0; i < n; i++) {
      const th = (i / n) * TAU + (rnd() - 0.5) * 0.5;
      const d = u(r) * (0.7 + rnd() * 0.5) * k;
      const fall = u(r) * 0.6 * Math.max(0, k - 0.6) ** 2;
      const c = /** @type {Pt} */ ([p[0] + Math.cos(th) * d, p[1] + Math.sin(th) * d * 0.7 + fall]);
      const len = u(4 + rnd() * 5) * (1.1 - 0.3 * Math.min(k, 1.5)),
        wid = len * 0.45;
      const spin = th + (rnd() - 0.5) * 1.2 + k * 0.4;
      const ax = Math.cos(spin),
        ay = Math.sin(spin);
      const tip = /** @type {Pt} */ ([c[0] + ax * len, c[1] + ay * len]);
      const l = /** @type {Pt} */ ([c[0] - ay * wid, c[1] + ax * wid]);
      const rr = /** @type {Pt} */ ([c[0] + ay * wid, c[1] - ax * wid]);
      s += poly(
        [tip, l, rr],
        ARCANE.plum,
        0.85 * a,
        ` stroke="${ARCANE.plum}" stroke-width="${f(u(0.9))}" stroke-opacity="${f(0.85 * a)}"`,
      );
      s += poly([tip, l, rr], ARCANE.pane, 0.85 * a);
      s += line([tip, rr], ARCANE.pink, u(1), 0.9 * a);
      if (i % 3 === 0) s += sparkle(along(c, tip, 0.5), 2.2, 0.9 * a);
    }
    return s;
  };

  /** The flash at a shatter's centre: a stepped glass-white disc inside a thin pink ring. @param {Pt} p @param {number} r @param {number} [a] */
  const flash = (p, r, a = 1) => {
    const al = Math.max(0, Math.min(1, a));
    return (
      disc(p[0], p[1], u(r), ARCANE.pane, 0.25 * al) +
      disc(p[0], p[1], u(r) * 0.62, ARCANE.glass, 0.55 * al) +
      disc(p[0], p[1], u(r) * 0.3, ARCANE.glass, 0.95 * al) +
      ering(p, u(r), u(r), ARCANE.pink, u(0.9), 0.8 * al)
    );
  };

  /** A four-point glass sparkle. @param {Pt} p @param {number} r @param {number} [a] */
  const sparkle = (p, r, a = 1) => {
    const R = u(r),
      w = R * 0.28;
    return poly(
      [
        [p[0], p[1] - R],
        [p[0] + w, p[1] - w],
        [p[0] + R, p[1]],
        [p[0] + w, p[1] + w],
        [p[0], p[1] + R],
        [p[0] - w, p[1] + w],
        [p[0] - R, p[1]],
        [p[0] - w, p[1] - w],
      ],
      ARCANE.glass,
      a,
    );
  };

  /** A pink spark where a mote burns: a four-point star, pink round a glass core. @param {Pt} p @param {number} r @param {number} [a] */
  const spark = (p, r, a = 1) => {
    const R = u(r) * 1.5,
      w = R * 0.3;
    const star = (/** @type {number} */ rr, /** @type {string} */ col, /** @type {number} */ al) =>
      poly(
        [
          [p[0], p[1] - rr],
          [p[0] + rr * 0.3, p[1] - rr * 0.3],
          [p[0] + rr, p[1]],
          [p[0] + rr * 0.3, p[1] + rr * 0.3],
          [p[0], p[1] + rr],
          [p[0] - rr * 0.3, p[1] + rr * 0.3],
          [p[0] - rr, p[1]],
          [p[0] - rr * 0.3, p[1] - rr * 0.3],
        ],
        col,
        al,
      );
    return (
      star(R * 1.15, ARCANE.plum, 0.5 * a) +
      star(R, ARCANE.pink, 0.95 * a) +
      disc(p[0], p[1], w, ARCANE.glass, a)
    );
  };

  /** The dust a shatter leaves at the feet: a faint lilac ellipse of specks. @param {Pt} ft @param {number} r @param {Rnd} rnd @param {number} [a] */
  const dust = (ft, r, rnd, a = 1) => {
    let s = ellipse(ft, u(r), u(r) * 0.4, ARCANE.dust, 0.14 * a);
    for (let i = 0; i < 9; i++) {
      const th = rnd() * TAU,
        d = Math.sqrt(rnd()) * u(r);
      s += disc(
        ft[0] + Math.cos(th) * d,
        ft[1] + Math.sin(th) * d * 0.4,
        u(0.7),
        ARCANE.dust,
        0.6 * a,
      );
    }
    return s;
  };

  // ---- the glyph ring ------------------------------------------------------------

  /**
   * A glyph ring floating round a head point `p`: a flat ellipse `r` units
   * wide (a third as tall), violet over plum, with `ticks` small glyph marks
   * on it, turned by `phase`. `k` scales it in from the centre. It is the
   * mark of a mind being targeted; the #3191 hex halo is a broken hexagon
   * above the head, this is a whole ring round it.
   * @param {Pt} p @param {number} r @param {number} [k] @param {number} [a] @param {number} [ticks] @param {number} [phase]
   */
  const glyphRing = (p, r, k = 1, a = 1, ticks = 5, phase = 0) => {
    const R = u(r) * (0.4 + 0.6 * Math.min(k, 1));
    const ry = R * 0.42;
    let s =
      ering(p, R, ry, ARCANE.plum, u(3), 0.75 * a) +
      ering(p, R, ry, ARCANE.violet, u(1.5), 0.95 * a);
    for (let i = 0; i < ticks; i++) {
      const th = (i / ticks) * TAU + phase;
      const c = /** @type {Pt} */ ([p[0] + Math.cos(th) * R, p[1] + Math.sin(th) * ry]);
      const front = Math.sin(th) > -0.2;
      const t = u(2.1);
      s += poly(
        [
          [c[0], c[1] - t * 1.6],
          [c[0] + t, c[1]],
          [c[0], c[1] + t * 1.6],
          [c[0] - t, c[1]],
        ],
        front ? ARCANE.glass : ARCANE.pane,
        (front ? 0.95 : 0.6) * a,
      );
    }
    return s;
  };

  /** The cast: a small glyph ring standing at the caster's hand, facing the target, and two motes above it. @param {Pt} c @param {Pt} t @param {Rnd} rnd @param {number} [a] */
  const handRing = (c, t, rnd, a = 1) => {
    const h = hand(c, t);
    return (
      ering(h, u(4.6), u(6.2), ARCANE.plum, u(2.2), 0.75 * a) +
      ering(h, u(4.6), u(6.2), ARCANE.violet, u(1.2), 0.95 * a) +
      disc(h[0], h[1], u(1.9), ARCANE.glass, 0.95 * a) +
      motes([h[0], h[1] - u(6)], 2, rnd, 0.35, 1, 0.8 * a)
    );
  };

  /**
   * A signet's cast: a square glass seal at the caster's chest, plum edged,
   * with a diamond glyph, and no ring at the hand: a signet costs no energy.
   * `grey` draws it spent (the caster's other skills disabled).
   * @param {Pt} b @param {number} [a] @param {boolean} [grey]
   */
  const seal = (b, a = 1, grey = false) => {
    const c = chest(b);
    const r = u(5.6);
    const col = grey ? ARCANE.weary : ARCANE.pane;
    const edge = grey ? "#4a4650" : ARCANE.plum;
    let s = poly(sheet(c, r * 2, r * 2, 0, 1), edge, 0.9 * a);
    s += poly(sheet(c, r * 2, r * 2, 0, 0.8), col, 0.9 * a);
    s += poly(
      [
        [c[0], c[1] - r * 0.5],
        [c[0] + r * 0.5, c[1]],
        [c[0], c[1] + r * 0.5],
        [c[0] - r * 0.5, c[1]],
      ],
      grey ? "#5a5660" : ARCANE.violet,
      0.95 * a,
    );
    if (!grey) s += disc(c[0] - r * 0.35, c[1] - r * 0.35, u(0.8), ARCANE.glass, 0.95 * a);
    return s;
  };

  /**
   * The thread of thought: a dead straight double hairline from `from` (a
   * hand or a seal) to the target's head, plum under glass, with three tiny
   * violet squares along it. Straight on purpose: Air's fork is jagged.
   * @param {Pt} from @param {Pt} hd @param {number} [a]
   */
  const thread = (from, hd, a = 1) => {
    const d = dir(from, hd),
      n = /** @type {Pt} */ ([-d[1], d[0]]);
    const a0 = step(from, d, u(2)),
      a1 = step(hd, d, -u(3));
    let s = line([a0, a1], ARCANE.plum, u(1.6), 0.75 * a);
    s += line([step(a0, n, u(0.5)), step(a1, n, u(0.5))], ARCANE.glass, u(0.45), 0.95 * a);
    s += line([step(a0, n, -u(0.5)), step(a1, n, -u(0.5))], ARCANE.glass, u(0.45), 0.95 * a);
    for (const t of [0.3, 0.55, 0.8]) {
      const p = along(a0, a1, t);
      s += poly(sheet(p, u(1.6), u(1.6), 0, 1), ARCANE.violet, 0.95 * a);
    }
    return s;
  };

  // ---- energy ----------------------------------------------------------------

  /**
   * Energy motes: `n` small glass squares leaving a head point `p`, lifted
   * `k` of the way up a 14-unit column (`dirn` 1 rises, -1 falls into the
   * head from above), spreading a touch as they go.
   * @param {Pt} p @param {number} n @param {Rnd} rnd @param {number} [k] @param {number} [dirn] @param {number} [a]
   */
  const motes = (p, n, rnd, k = 1, dirn = 1, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const lift = (i / Math.max(1, n - 1)) * u(24) * k + rnd() * u(2);
      const sway = (rnd() - 0.5) * u(6) * (0.4 + k);
      const y = dirn > 0 ? p[1] - u(4) - lift : p[1] - u(28) + lift;
      const c = /** @type {Pt} */ ([p[0] + sway, y]);
      s += poly(sheet(c, u(2.8), u(2.8), 0, 1), ARCANE.plum, 0.7 * a);
      s += poly(sheet(c, u(2.8), u(2.8), 0, 0.7), ARCANE.mote, 0.95 * a);
      s += disc(c[0] - u(0.5), c[1] - u(0.5), u(0.5), ARCANE.glass, 0.95 * a);
    }
    return s;
  };

  /**
   * The burn: `n` motes above `p` have become pink sparks, in the same
   * column, the highest the smallest. @param {Pt} p @param {number} n @param {Rnd} rnd @param {number} [a]
   */
  const burn = (p, n, rnd, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const lift = (i / Math.max(1, n - 1)) * u(24) + rnd() * u(2);
      const sway = (rnd() - 0.5) * u(9);
      s += spark([p[0] + sway, p[1] - u(4) - lift], 3.8 - (i / n) * 1.4, a);
    }
    return s;
  };

  /** Weariness: motes that never burn, sagging back down as grey-lilac drops round the head. @param {Pt} p @param {number} n @param {Rnd} rnd @param {number} [a] */
  const sag = (p, n, rnd, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const th = (i / n) * TAU + rnd() * 0.5;
      const c = /** @type {Pt} */ ([
        p[0] + Math.cos(th) * u(10),
        p[1] + u(2) + Math.abs(Math.sin(th)) * u(8) + rnd() * u(4),
      ]);
      s += poly(
        [
          [c[0], c[1] - u(2.6)],
          [c[0] + u(1.6), c[1] + u(1)],
          [c[0], c[1] + u(3)],
          [c[0] - u(1.6), c[1] + u(1)],
        ],
        ARCANE.weary,
        0.9 * a,
        ` stroke="${ARCANE.plum}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(0.8 * a)}"`,
      );
    }
    return s;
  };

  // ---- echoes --------------------------------------------------------------------

  /**
   * The mirrored echo: three ghosts of the struck body `b` stepping toward
   * each neighbour in `to`, `k` of the way, each fainter than the last. This
   * is how damage reaches nearby foes: the strike echoes to them.
   * @param {Pt} b @param {Pt[]} to @param {number} [k] @param {number} [a]
   */
  const echo = (b, to, k = 1, a = 1) => {
    let s = "";
    const steps = to.length > 1 ? 2 : 3; // a crowd of neighbours gets two ghosts each, or it clutters
    for (const n of to) {
      for (let i = 0; i < steps; i++) {
        const t = (0.25 + i * 0.25) * Math.min(k, 1.2);
        if (t > 0.95) continue;
        const c = along(b, n, t, u(4));
        const al = (0.75 - i * 0.18) * a * (1 - 0.5 * Math.max(0, k - 1));
        const R = u(BODY) * (0.95 - i * 0.08);
        s += ering(c, R, R, ARCANE.plum, u(2.4), al * 0.6);
        s += ering(c, R, R, ARCANE.pane, u(1.2), al);
        s += disc(c[0], c[1] - HEAD * 0.85, u(4.5), ARCANE.pane, al * 0.6);
      }
    }
    return s;
  };

  /** A ghost of a body: its outline mirrored `dx`,`dy` away, violet, faint. @param {Pt} b @param {number} dx @param {number} dy @param {number} [a] */
  const ghost = (b, dx, dy, a = 1) => {
    const c = /** @type {Pt} */ ([b[0] + u(dx), b[1] + u(dy)]);
    return (
      ering(c, u(BODY), u(BODY), ARCANE.plum, u(2), 0.35 * a) +
      ering(c, u(BODY), u(BODY), ARCANE.pane, u(1), 0.55 * a) +
      disc(c[0], c[1] - HEAD * 0.9, u(4), ARCANE.pane, 0.3 * a)
    );
  };

  /**
   * The shout at head height: `n` small panes on a ring `r` units from `p`
   * at k = 1, each leaning away from the centre, fading as the ring grows.
   * Cry of Frustration's instant. @param {Pt} p @param {number} r @param {number} n @param {number} [k] @param {number} [a]
   */
  const shoutPanes = (p, r, n, k = 1, a = 1) => {
    const R = u(r) * k;
    let s =
      ering(p, R, R * 0.4, ARCANE.plum, u(1.4), 0.5 * a) +
      ering(p, R, R * 0.4, ARCANE.pink, u(0.7), 0.8 * a);
    for (let i = 0; i < n; i++) {
      const th = (i / n) * TAU + 0.3;
      const c = /** @type {Pt} */ ([p[0] + Math.cos(th) * R, p[1] + Math.sin(th) * R * 0.4]);
      const tilt = Math.cos(th) * 0.5;
      s += poly(sheet(c, u(5), u(7), tilt, 1), ARCANE.plum, 0.85 * a);
      s += poly(sheet(c, u(5), u(7), tilt, 0.7), ARCANE.pane, 0.9 * a);
    }
    return s;
  };

  // ---- what a strike meets ---------------------------------------------------------

  /** A foe mid-cast, the #3191 way: a warm-white glow at the hand toward `toward` and a progress arc over it. @param {Pt} b @param {Pt} toward @param {number} [a] */
  const casting = (b, toward, a = 1) => {
    const h = hand(b, toward);
    return (
      disc(h[0], h[1], u(3.4), ARCANE.castGlow, 0.35 * a) +
      disc(h[0], h[1], u(1.6), ARCANE.castGlow, 0.95 * a) +
      `<path d="M ${f(h[0] - u(4.5))} ${f(h[1])} A ${f(u(4.5))} ${f(u(4.5))} 0 0 1 ${f(h[0] + u(3.2))} ${f(h[1] - u(3.2))}" fill="none" stroke="${ARCANE.castGlow}" stroke-width="${f(u(0.9))}" stroke-opacity="${f(0.9 * a)}"/>`
    );
  };

  /** The snap: the interrupt mark, two crossing glass hairlines over the hand's cast glow, pink over plum, and the glow gone grey. @param {Pt} b @param {Pt} toward @param {number} [a] */
  const snap = (b, toward, a = 1) => {
    const h = hand(b, toward);
    const r = u(4.5);
    let s = disc(h[0], h[1], u(3.2), ARCANE.weary, 0.35 * a);
    for (const [sx, sy] of [
      [1, 1],
      [1, -1],
    ]) {
      const p0 = /** @type {Pt} */ ([h[0] - r * sx, h[1] - r * sy]),
        p1 = /** @type {Pt} */ ([h[0] + r * sx, h[1] + r * sy]);
      s += line([p0, p1], ARCANE.plum, u(1.8), 0.8 * a);
      s += line([p0, p1], ARCANE.pink, u(0.7), 0.95 * a);
    }
    return s;
  };

  /** The #3191 enchantment ring: solid brass at the feet. `k` above 1 lifts and cracks it. @param {Pt} b @param {number} [a] @param {number} [k] @param {Rnd} [rnd] */
  const enchRing = (b, a = 1, k = 1, rnd = () => 0.5) => {
    const ft = feet(b);
    const lift = k > 1 ? u(6) * (k - 1) : 0;
    const c = /** @type {Pt} */ ([ft[0], ft[1] - lift]);
    let s = groundRing(c, u(BODY) * 1.3, ARCANE.brass, u(2), 0.9 * a);
    if (k > 1) s += cracks(c, u(BODY) * 1.3, u(BODY) * 0.65, 5, rnd, a);
    return s;
  };

  /** The #3191 hex halo: a broken violet hexagon above the head. `k` above 1 cracks it. @param {Pt} b @param {number} [a] @param {number} [k] @param {Rnd} [rnd] */
  const hexHalo = (b, a = 1, k = 1, rnd = () => 0.5) => {
    const c = /** @type {Pt} */ ([b[0], b[1] - HEAD - u(7)]);
    const r = u(9);
    let s = "";
    for (let i = 0; i < 6; i++) {
      if (i === 1 || i === 4) continue; // broken: two sides missing
      const t0 = (i / 6) * TAU - Math.PI / 6,
        t1 = ((i + 1) / 6) * TAU - Math.PI / 6;
      s += line(
        [
          [c[0] + Math.cos(t0) * r, c[1] + Math.sin(t0) * r * 0.5],
          [c[0] + Math.cos(t1) * r, c[1] + Math.sin(t1) * r * 0.5],
        ],
        ARCANE.hexHalo,
        u(2),
        0.9 * a,
      );
    }
    if (k > 1) s += cracks(c, r, r * 0.5, 4, rnd, a);
    return s;
  };

  /** A summoned spirit: a small grey-green body with the #3191 ritual tint, so Spiritual Pain has something to hit. @param {Pt} p */
  const spirit = (p) =>
    disc(p[0], p[1], u(9), "#1c2a1e", 0.9) +
    ering(p, u(9), u(9), "#76c96f", u(1.6), 0.9) +
    disc(p[0], p[1] - u(10), u(3), "#9fd89a", 0.7);

  /** #5274's elite sigil under the caster, drawn to prove the Arcane rings, which float at head height, never meet it. @param {Pt} b */
  const eliteSigil = (b) => {
    const r = u(BODY) * 1.5;
    let s = `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(r)}" fill="none" stroke="${ARCANE.eliteGold}" stroke-width="${f(1.5)}" stroke-opacity="0.9"/>`;
    s += `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(r * 0.86)}" fill="none" stroke="${ARCANE.eliteGold}" stroke-width="${f(0.9)}" stroke-opacity="0.54"/>`;
    const out = r * 0.12,
      size = r * 0.16;
    for (const [ux, uy] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ]) {
      const cx = b[0] + ux * (r + out),
        cy = b[1] + uy * (r + out);
      s += poly(
        [
          [cx + ux * size, cy + uy * size],
          [cx - uy * size * 0.6, cy + ux * size * 0.6],
          [cx - ux * size, cy - uy * size],
          [cx + uy * size * 0.6, cy - ux * size * 0.6],
        ],
        ARCANE.eliteGold,
        0.9,
      );
    }
    return s;
  };

  // ---- other languages, for the "apart from" row ----------------------------------

  /** Dark's strike: smoke curling down a body with a maroon-less rim, as the Blood board draws it, roughly. @param {Pt} b @param {Rnd} rnd */
  const darkSmoke = (b, rnd) => {
    let s = "";
    for (let i = 0; i < 7; i++) {
      const th = rnd() * TAU,
        d = u(6 + rnd() * 10);
      const c = /** @type {Pt} */ ([
        b[0] + Math.cos(th) * d,
        b[1] - u(8) + Math.sin(th) * d * 0.6 + i * u(1.5),
      ]);
      s += disc(c[0], c[1], u(3.5 + rnd() * 2), ARCANE.darkSmoke, 0.55);
      s += disc(c[0] - u(1), c[1] - u(1), u(1.4), ARCANE.darkRim, 0.5);
    }
    return s;
  };

  /** Water's ice shards: cold white-teal slivers falling onto a body, as the Water boards draw them, roughly. @param {Pt} b @param {Rnd} rnd */
  const iceShards = (b, rnd) => {
    let s = "";
    for (let i = 0; i < 7; i++) {
      const c = /** @type {Pt} */ ([b[0] + (rnd() - 0.5) * u(24), b[1] - u(10) - rnd() * u(18)]);
      const len = u(4 + rnd() * 4);
      s += poly(
        [
          [c[0], c[1] - len],
          [c[0] + u(1.4), c[1] + len * 0.3],
          [c[0] - u(1.4), c[1] + len * 0.3],
        ],
        ARCANE.iceTeal,
        0.9,
      );
      s += poly(
        [
          [c[0], c[1] - len * 0.9],
          [c[0] + u(0.7), c[1] + len * 0.2],
          [c[0] - u(0.7), c[1] + len * 0.2],
        ],
        ARCANE.ice,
        0.95,
      );
    }
    return s;
  };

  /** Air's fork: a jagged pale bolt from hand to head, as the Air boards draw it, roughly. @param {Pt} c @param {Pt} t @param {Rnd} rnd */
  const airFork = (c, t, rnd) => {
    const h = hand(c, t),
      hd = head(t);
    const pts = /** @type {Pt[]} */ ([h]);
    for (let i = 1; i < 5; i++) pts.push(along(h, hd, i / 5, (rnd() - 0.5) * u(10)));
    pts.push(hd);
    return line(pts, "#7a63b8", u(2.4), 0.6) + line(pts, ARCANE.airFork, u(1), 0.95);
  };

  // ---- scene -----------------------------------------------------------------------

  /** A fallen body: the foe knocked down, seen as a flat ellipse. @param {Pt} d @param {string} team */
  const fallen = (d, team) =>
    `<ellipse cx="${f(d[0])}" cy="${f(d[1] + u(6))}" rx="${f(u(BODY) * 1.25)}" ry="${f(u(BODY) * 0.55)}" fill="${C.body}" fill-opacity="0.95" stroke="${team}" stroke-width="${f(u(2))}"/>`;

  /**
   * One beat: ground art, then bodies (caster, allies, foes, fallen), then
   * what is in the air. @param {{ casterAt: Pt, foes: Pt[], allies?: Pt[], down?: Pt[], ground?: string, air?: string, extra?: string }} o
   */
  const scene = (o) => {
    let s = o.ground ?? "";
    s += o.extra ?? "";
    s += body(o.casterAt[0], o.casterAt[1], S, C.friend, BODY);
    for (const al of o.allies ?? []) s += body(al[0], al[1], S, C.friend, BODY);
    for (const t of o.foes) s += body(t[0], t[1], S, C.foe, BODY);
    for (const d of o.down ?? []) s += fallen(d, C.foe);
    s += o.air ?? "";
    return s;
  };

  return {
    u,
    BODY,
    HEAD,
    ARCANE,
    TRAIN,
    HALL,
    SNOW,
    WET_SAND,
    HEAVENLY,
    along,
    dir,
    step,
    hand,
    head,
    chest,
    feet,
    sheet,
    ering,
    groundRing,
    pane,
    cracks,
    shards,
    sparkle,
    spark,
    dust,
    glyphRing,
    handRing,
    seal,
    thread,
    motes,
    burn,
    sag,
    echo,
    ghost,
    shoutPanes,
    casting,
    snap,
    enchRing,
    hexHalo,
    spirit,
    eliteSigil,
    darkSmoke,
    iceShards,
    airFork,
    fallen,
    scene,
  };
};
