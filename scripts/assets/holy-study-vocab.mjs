// The Holy vocabulary for the signature studies (#5273): the shapes the
// first Monk slice (Smiting Prayers strikes, shot and areas, #5331) draws,
// at a given scale, so the later Holy boards (Smiting hexes and enchantments,
// Healing, Protection, Divine Favor) draw the same light.
//
// Holy is judgement from above: light that strikes down onto a point, never
// up from the ground like Fire or Earth. It is clean and bright: no soot, no
// debris, no dust. Smiting is the Monk's damage, so it is harder and sharper
// than a heal glow: narrow shafts, hard edges, crisp flash rings. Every shape
// is a flat fill, a polyline or a stepped-alpha disc, which is all the
// renderer's SignaturePainter has.
//
// Colour: a white core (#fffaf0) inside a warm gold shaft (#ffe9b0, #e8c060)
// with a darker warm outline (#a87a2a) on every shaft, ring and symbol, which
// is what carries it on pale stone and snow. Motes are #ffd978. Stonesoul's
// jade (#b9e3c4) is a tint in one burst. Holy never draws under the caster
// (that is the #5274 elite sigil's place, gold #d4a72c with diamonds); a Holy
// ground symbol lies at the target's spot and is a square and a cross, not a
// ring. Nothing is red or blue.

import { C, body, disc, f, line, poly } from "./skill-signature-study-lib.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

export const holyVocab = (/** @type {number} */ S) => {
  const u = (/** @type {number} */ n) => n * S;
  const BODY = 14;
  const HEAD = u(18);
  const TAU = Math.PI * 2;

  // The Holy palette. `core` is the white heart of every shaft and flash,
  // `light` the shaft body, `gold` its outer step, `edge` the warm dark line
  // every shaft, ring and symbol keeps so it reads on pale floors. `mote` is
  // the drifting mote. `glow` is the ground under a column. `jade` is
  // Stonesoul Strike's tint. `eliteGold` is #5274's sigil, drawn here only
  // to prove the Holy symbols read apart from it.
  const HOLY = {
    core: "#fffaf0",
    light: "#ffe9b0",
    gold: "#e8c060",
    edge: "#a87a2a",
    mote: "#ffd978",
    glow: "#f0d890",
    jade: "#b9e3c4",
    jadeDeep: "#6fae86",
    eliteGold: "#d4a72c",
  };

  // The two darkest shipped floors (#5287 board) and the three palest: the
  // snow ground (arena-palette snow.ground), the coast's wet sand (library
  // WET_SAND) and the heavenly act tone (ACT_TONES.heavenly.ground), the
  // palest thing a Holy ray can land on. White-gold on pale stone is this
  // family's risk.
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

  /** The normal of a direction (left-hand). @param {Pt} d */
  const perp = (d) => /** @type {Pt} */ ([-d[1], d[0]]);

  /** The caster's hand: on the body rim toward the target, a touch high. @param {Pt} c @param {Pt} t */
  const hand = (c, t) => {
    const d = dir(c, t);
    return /** @type {Pt} */ ([c[0] + d[0] * u(13), c[1] + d[1] * u(13) - u(3)]);
  };

  /** The head point of a body. @param {Pt} b */
  const head = (b) => /** @type {Pt} */ ([b[0], b[1] - HEAD]);

  /** The chest: a touch above the body centre. @param {Pt} b */
  const chest = (b) => /** @type {Pt} */ ([b[0], b[1] - u(4)]);

  /** The feet: the south rim of the body, where a ray lands and a flash ring lies. @param {Pt} b */
  const feet = (b) => /** @type {Pt} */ ([b[0], b[1] + u(BODY) * 0.85]);

  /** @param {Pt} c @param {number} rx @param {number} ry @param {string} fill @param {number} a */
  const ellipse = (c, rx, ry, fill, a) =>
    `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" fill-opacity="${f(a)}"/>`;

  /** A ground ellipse outline (the ground is seen at a slant: ry is half rx). @param {Pt} c @param {number} r @param {string} col @param {number} w @param {number} a */
  const groundRing = (c, r, col, w, a) =>
    `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(r)}" ry="${f(r * 0.5)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-opacity="${f(a)}"/>`;

  // ---- the ray -------------------------------------------------------------------

  /**
   * A shaft of light falling from above onto `p` (a feet point): `w` units
   * wide at the bottom, `h` units tall, widening a touch toward the top and
   * fading there in three steps. The warm edge is the outermost step; the
   * core is the innermost. `k` is the beat: 0 the first thin line, 1 full,
   * and above 1 the shaft dims (the fade-out). Bright at the bottom: a flash
   * and a short flare on the ground.
   * @param {Pt} p @param {number} w @param {number} h @param {number} [k] @param {number} [a]
   */
  const holyRay = (p, w, h, k = 1, a = 1) => {
    const on = Math.min(k, 1);
    const dim = k > 1 ? Math.max(0, 1 - (k - 1)) : 1;
    const W = u(w) * (0.25 + 0.75 * on);
    const H = u(h);
    const steps = [
      [1.0, HOLY.edge, 0.55],
      [0.78, HOLY.gold, 0.8],
      [0.5, HOLY.light, 0.9],
      [0.22, HOLY.core, 1],
    ];
    let s = "";
    for (const [sw, col, al] of /** @type {Array<[number, string, number]>} */ (steps)) {
      const hw = (W * sw) / 2;
      // three vertical segments, the top ones fainter: the shaft fades upward
      const seg = [
        [0, 0.45, 1],
        [0.45, 0.75, 0.6],
        [0.75, 1, 0.28],
      ];
      for (const [y0, y1, sa] of /** @type {Array<[number, number, number]>} */ (seg)) {
        const top = p[1] - H * y1,
          bot = p[1] - H * y0;
        const spread = 1 + 0.25 * y1;
        s += poly(
          [
            [p[0] - hw * (1 + 0.25 * y0), bot],
            [p[0] + hw * (1 + 0.25 * y0), bot],
            [p[0] + hw * spread, top],
            [p[0] - hw * spread, top],
          ],
          col,
          al * sa * a * dim,
        );
      }
    }
    // the landing: a flash on the ground and a short flare up the shaft
    s += ellipse(p, W * 1.1, W * 0.45, HOLY.edge, 0.5 * on * a * dim);
    s += ellipse(p, W * 0.8, W * 0.32, HOLY.core, 0.95 * on * a * dim);
    s += ellipse([p[0], p[1] - W * 0.3], W * 0.45, W * 0.6, HOLY.core, 0.7 * on * a * dim);
    return s;
  };

  /**
   * The crisp flash ring at a landing: a ground ellipse, warm edge outside
   * and white inside, `r` units, fading with `a`.
   * @param {Pt} p @param {number} r @param {number} [a]
   */
  const flashRing = (p, r, a = 1) =>
    groundRing(p, u(r), HOLY.edge, u(2.2), 0.6 * a) +
    groundRing(p, u(r), HOLY.light, u(1.3), 0.9 * a) +
    groundRing(p, u(r) * 0.92, HOLY.core, u(0.6), 0.9 * a);

  /**
   * Small gold motes drifting up from `p` and fading: `n` of them inside a
   * `R`-unit column, `k` the beat (0 just born at the ground, 1 high and
   * faint). Each mote is a 1-unit disc with a warm half-step edge.
   * @param {Pt} p @param {number} n @param {number} R @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const holyMotes = (p, n, R, rnd, k = 1, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const x = p[0] + (rnd() - 0.5) * u(R) * 2;
      const rise = (0.2 + rnd() * 0.8) * k;
      const y = p[1] - rise * u(R) * 2.2 - rnd() * u(3);
      const al = a * (1 - rise * 0.7);
      const r = u(1.1 + rnd() * 0.6);
      s += disc(x, y, r * 1.6, HOLY.edge, 0.35 * al) + disc(x, y, r, HOLY.mote, 0.95 * al);
    }
    return s;
  };

  /**
   * A thread of motes flying from `a` to `b` (target to caster, the energy
   * return): `n` motes strung along a shallow arc, denser toward `b`.
   * @param {Pt} a @param {Pt} b @param {number} n @param {Rnd} rnd @param {number} [k]
   */
  const moteThread = (a, b, n, rnd, k = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const t0 = (i + rnd() * 0.6) / n;
      const t = Math.min(1, t0 * k * 1.2);
      const p = along(a, b, t, Math.sin(t * Math.PI) * u(14));
      const r = u(1 + (1 - t) * 0.6);
      s += disc(p[0], p[1], r * 1.6, HOLY.edge, 0.35) + disc(p[0], p[1], r, HOLY.mote, 0.95);
    }
    return s;
  };

  /**
   * An outward shock ring from a body, `r` units, white-gold on a warm edge,
   * seen at the body's height (round, not squashed): the push of Banish and
   * the blow of Bane Signet.
   * @param {Pt} b @param {number} r @param {number} [a]
   */
  const shockRing = (b, r, a = 1) =>
    `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(u(r))}" fill="none" stroke="${HOLY.edge}" stroke-width="${f(u(2.6))}" stroke-opacity="${f(0.55 * a)}"/>` +
    `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(u(r))}" fill="none" stroke="${HOLY.light}" stroke-width="${f(u(1.5))}" stroke-opacity="${f(0.9 * a)}"/>` +
    `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(u(r) - u(1.2))}" fill="none" stroke="${HOLY.core}" stroke-width="${f(u(0.6))}" stroke-opacity="${f(0.8 * a)}"/>`;

  /**
   * The flash that pins a knocked body: a white burst over the fallen
   * ellipse with four short rays out of it.
   * @param {Pt} d the fallen body's centre @param {number} [a]
   */
  const pinFlash = (d, a = 1) => {
    const c = /** @type {Pt} */ ([d[0], d[1] + u(4)]);
    let s =
      disc(c[0], c[1], u(7), HOLY.edge, 0.45 * a) +
      disc(c[0], c[1], u(5), HOLY.light, 0.9 * a) +
      disc(c[0], c[1], u(2.6), HOLY.core, a);
    for (let i = 0; i < 4; i++) {
      const an = (i / 4) * TAU + TAU / 8;
      const tip = /** @type {Pt} */ ([c[0] + Math.cos(an) * u(13), c[1] + Math.sin(an) * u(7)]);
      s += line([c, tip], HOLY.edge, u(2.2), 0.5 * a) + line([c, tip], HOLY.core, u(1), 0.9 * a);
    }
    return s;
  };

  // ---- the spear -----------------------------------------------------------------

  /**
   * Spear of Light in flight: a slim spear of light `len` units long heading
   * along `d` with its tip at `p`, a short bright tail and motes shed behind.
   * @param {Pt} p @param {Pt} d @param {number} len @param {Rnd} rnd
   */
  const spear = (p, d, len, rnd) => {
    const n = perp(d);
    const L = u(len);
    const tail = step(p, d, -L);
    const mid = step(p, d, -L * 0.3);
    const w = u(2.2);
    let s = "";
    // the shaft: edge, gold, core
    s += poly(
      [
        p,
        step(mid, n, w * 1.3),
        step(tail, n, w * 0.5),
        step(tail, n, -w * 0.5),
        step(mid, n, -w * 1.3),
      ],
      HOLY.edge,
      0.6,
    );
    s += poly(
      [
        p,
        step(mid, n, w * 0.9),
        step(tail, n, w * 0.3),
        step(tail, n, -w * 0.3),
        step(mid, n, -w * 0.9),
      ],
      HOLY.light,
      0.95,
    );
    s += poly(
      [
        p,
        step(mid, n, w * 0.4),
        step(tail, n, w * 0.1),
        step(tail, n, -w * 0.1),
        step(mid, n, -w * 0.4),
      ],
      HOLY.core,
      1,
    );
    // the tail: a fading streak and shed motes
    const t2 = step(tail, d, -L * 0.6);
    s +=
      line([tail, t2], HOLY.gold, u(1.4), 0.5) +
      line([tail, step(tail, d, -L * 0.3)], HOLY.light, u(1), 0.7);
    for (let i = 0; i < 6; i++) {
      const q = step(step(tail, d, -rnd() * L * 0.8), n, (rnd() - 0.5) * u(7));
      s += disc(q[0], q[1], u(1.2), HOLY.mote, 0.9 - rnd() * 0.4);
    }
    return s;
  };

  /**
   * The light splinters a spear shatters into on a chest: `n` slivers flung
   * out to `R` units, each a thin tapered polygon with the warm edge.
   * @param {Pt} p @param {number} n @param {number} R @param {Rnd} rnd @param {number} [a]
   */
  const splinters = (p, n, R, rnd, a = 1) => {
    let s = disc(p[0], p[1], u(6), HOLY.light, 0.8 * a) + disc(p[0], p[1], u(3), HOLY.core, a);
    for (let i = 0; i < n; i++) {
      const an = (i / n) * TAU + (rnd() - 0.5) * 0.5;
      const d = /** @type {Pt} */ ([Math.cos(an), Math.sin(an) * 0.8]);
      const r0 = u(R) * (0.25 + rnd() * 0.3),
        r1 = u(R) * (0.7 + rnd() * 0.3);
      const nn = perp(d);
      const base = step(p, d, r0),
        tip = step(p, d, r1);
      const w = u(1.1 + rnd() * 0.8);
      s += poly([tip, step(base, nn, w * 1.5), step(base, nn, -w * 1.5)], HOLY.edge, 0.55 * a);
      s += poly([tip, step(base, nn, w), step(base, nn, -w)], HOLY.core, 0.95 * a);
    }
    return s;
  };

  // ---- marks ---------------------------------------------------------------------

  /**
   * Word of Censure's rune line: a short straight bar stamped over the head,
   * `len` units, with two end ticks, gold on a warm edge, fading with `a`.
   * @param {Pt} b @param {number} [len] @param {number} [a]
   */
  const runeLine = (b, len = 16, a = 1) => {
    const h = head(b);
    const y = h[1] - u(7);
    const L = u(len) / 2;
    const pts = /** @type {Pt[]} */ ([
      [b[0] - L, y],
      [b[0] + L, y],
    ]);
    let s =
      line(pts, HOLY.edge, u(3.4), 0.55 * a) +
      line(pts, HOLY.light, u(2), 0.95 * a) +
      line(pts, HOLY.core, u(0.8), 0.9 * a);
    for (const x of [b[0] - L, b[0] + L]) {
      const tick = /** @type {Pt[]} */ ([
        [x, y - u(3)],
        [x, y + u(3)],
      ]);
      s += line(tick, HOLY.edge, u(2.6), 0.55 * a) + line(tick, HOLY.core, u(1.2), 0.9 * a);
    }
    return s;
  };

  /**
   * A palm flash at the chest with `n` short rays bursting sideways (Holy
   * Strike): the burst can carry a tint (Stonesoul's jade).
   * @param {Pt} b @param {number} n @param {number} R @param {Rnd} rnd @param {number} [k] @param {string} [tint]
   */
  const palmFlash = (b, n, R, rnd, k = 1, tint = "") => {
    const c = chest(b);
    const burst = tint || HOLY.light;
    const burstEdge = tint ? HOLY.jadeDeep : HOLY.edge;
    let s =
      disc(c[0], c[1], u(7) * k, HOLY.edge, 0.5) +
      disc(c[0], c[1], u(5.2) * k, burst, 0.9) +
      disc(c[0], c[1], u(2.6) * k, HOLY.core, 1);
    for (let i = 0; i < n; i++) {
      const an = (i / n) * TAU + (rnd() - 0.5) * 0.3;
      const d = /** @type {Pt} */ ([Math.cos(an), Math.sin(an) * 0.55]);
      const base = step(c, d, u(5)),
        tip = step(c, d, u(R) * (0.7 + rnd() * 0.3) * k);
      s +=
        line([base, tip], burstEdge, u(2.4), 0.55) +
        line([base, tip], burst, u(1.3), 0.95) +
        line([base, step(c, d, u(R) * 0.5 * k)], HOLY.core, u(0.6), 0.9);
    }
    return s;
  };

  // ---- the areas -----------------------------------------------------------------

  /**
   * Symbol of Wrath: a square and a cross etched in light on the ground at
   * `c`, `r` units to the square's corner, seen at a slant (ry half rx). The
   * cross bars run through the centre and past the square. `flare` is the
   * pulse (0 resting, 1 flaring), `a` the fade.
   * @param {Pt} c @param {number} r @param {number} [flare] @param {number} [a]
   */
  const symbol = (c, r, flare = 0, a = 1) => {
    const R = u(r);
    const sq = /** @type {Pt[]} */ ([
      [c[0] - R, c[1] - R * 0.5],
      [c[0] + R, c[1] - R * 0.5],
      [c[0] + R, c[1] + R * 0.5],
      [c[0] - R, c[1] + R * 0.5],
      [c[0] - R, c[1] - R * 0.5],
    ]);
    const X = R * 1.35;
    const h = /** @type {Pt[]} */ ([
      [c[0] - X, c[1]],
      [c[0] + X, c[1]],
    ]);
    const v = /** @type {Pt[]} */ ([
      [c[0], c[1] - X * 0.5],
      [c[0], c[1] + X * 0.5],
    ]);
    const w = u(1.5 + flare * 0.8);
    let s = "";
    if (flare > 0) s += ellipse(c, R * 1.4, R * 0.7, HOLY.glow, 0.3 * flare * a);
    for (const pts of [sq, h, v]) {
      s +=
        line(pts, HOLY.edge, w * 2, 0.6 * a) +
        line(pts, HOLY.gold, w, 0.95 * a) +
        line(pts, HOLY.core, w * 0.45, (0.6 + 0.4 * flare) * a);
    }
    return s;
  };

  /**
   * A broad steady column of light onto `c` (Ray of Judgment, Signet of
   * Judgment's pillar): `w` units wide and `h` tall, with the ground under it
   * glowing out to `glowR`. `throb` (0..1) brightens the column and adds
   * white sparks at the base.
   * @param {Pt} c @param {number} w @param {number} h @param {number} glowR @param {Rnd} rnd @param {number} [throb] @param {number} [a]
   */
  const pillar = (c, w, h, glowR, rnd, throb = 0, a = 1) => {
    let s =
      ellipse(c, u(glowR), u(glowR) * 0.5, HOLY.edge, 0.3 * a) +
      ellipse(c, u(glowR) * 0.85, u(glowR) * 0.42, HOLY.glow, (0.5 + 0.3 * throb) * a);
    s += holyRay(c, w, h, 1, a);
    if (throb > 0) {
      s += holyRay(c, w * 0.55, h, 1, 0.5 * throb * a);
      for (let i = 0; i < 8; i++) {
        const an = rnd() * TAU;
        const d = u(w) * (0.5 + rnd() * 0.6);
        const q = /** @type {Pt} */ ([
          c[0] + Math.cos(an) * d,
          c[1] + Math.sin(an) * d * 0.5 - rnd() * u(6),
        ]);
        s += disc(q[0], q[1], u(1.2), HOLY.core, 0.95 * throb * a);
      }
    }
    return s;
  };

  /**
   * Kirin's Wrath: a fence of `n` short light spikes shooting up from the
   * ground ring of `R` units around `c`. `sweep` is the lit spike's angle
   * (radians, screen sense) this pulse; spikes near it are bright, the rest
   * stand dim. Set `sweep` to -1 for all lit (reduced motion).
   * @param {Pt} c @param {number} R @param {number} n @param {number} sweep @param {number} [a]
   */
  const spikeFence = (c, R, n, sweep, a = 1) => {
    let s =
      groundRing(c, u(R), HOLY.edge, u(1.6), 0.45 * a) +
      groundRing(c, u(R), HOLY.gold, u(0.8), 0.7 * a);
    const spikes = [];
    for (let i = 0; i < n; i++) {
      const an = (i / n) * TAU;
      const base = /** @type {Pt} */ ([
        c[0] + Math.cos(an) * u(R),
        c[1] + Math.sin(an) * u(R) * 0.5,
      ]);
      let lit = 1;
      if (sweep >= 0) {
        let d = Math.abs(((an - sweep + Math.PI) % TAU) - Math.PI);
        if (d < 0) d += TAU;
        lit = Math.max(0.25, 1 - d / 1.2);
      }
      spikes.push({ base, lit, back: Math.sin(an) < 0 });
    }
    // back spikes first so the near ones overlap them
    spikes.sort((p, q) => Number(q.back) - Number(p.back));
    for (const { base, lit } of spikes) {
      const H = u(10 + 8 * lit);
      const w = u(1.4 + lit);
      s += poly(
        [
          [base[0] - w * 1.5, base[1]],
          [base[0] + w * 1.5, base[1]],
          [base[0], base[1] - H],
        ],
        HOLY.edge,
        0.55 * a,
      );
      s += poly(
        [
          [base[0] - w, base[1]],
          [base[0] + w, base[1]],
          [base[0], base[1] - H],
        ],
        lit > 0.6 ? HOLY.light : HOLY.gold,
        (0.5 + 0.5 * lit) * a,
      );
      if (lit > 0.6)
        s += poly(
          [
            [base[0] - w * 0.4, base[1]],
            [base[0] + w * 0.4, base[1]],
            [base[0], base[1] - H * 0.85],
          ],
          HOLY.core,
          lit * a,
        );
    }
    return s;
  };

  /**
   * The #5274 elite sigil as the renderer draws it at its full reach: a
   * doubled gold ring at 1.5 radii round the caster with a diamond at each
   * quarter. Drawn here only beside the Holy symbols to prove they read apart.
   * @param {Pt} b
   */
  const eliteSigil = (b) => {
    const r = u(BODY) * 1.5;
    let s = `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(r)}" fill="none" stroke="${HOLY.eliteGold}" stroke-width="${f(1.5)}" stroke-opacity="0.9"/>`;
    s += `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(r * 0.86)}" fill="none" stroke="${HOLY.eliteGold}" stroke-width="${f(0.9)}" stroke-opacity="0.54"/>`;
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
        HOLY.eliteGold,
        0.9,
      );
    }
    return s;
  };

  // ---- shared --------------------------------------------------------------------

  /** A knocked-down body: the fallen ellipse in its team ring. @param {Pt} d @param {string} team */
  const fallen = (d, team) =>
    `<ellipse cx="${f(d[0])}" cy="${f(d[1] + u(6))}" rx="${f(u(BODY) * 1.25)}" ry="${f(u(BODY) * 0.55)}" fill="${C.body}" fill-opacity="0.95" stroke="${team}" stroke-width="${f(u(2))}"/>`;

  /** The cast: gold motes gathering above the caster's raised hand, and a faint light on the hand. @param {Pt} c @param {Pt} t @param {Rnd} rnd */
  const castGlow = (c, t, rnd) => {
    const h = hand(c, t);
    return (
      disc(h[0], h[1], u(4), HOLY.edge, 0.4) +
      disc(h[0], h[1], u(2.8), HOLY.light, 0.8) +
      disc(h[0], h[1], u(1.2), HOLY.core, 1) +
      holyMotes([h[0], h[1] - u(2)], 5, 4, rnd, 0.6)
    );
  };

  /** The sky mark the instant before a ray lands: a faint bright point high over the target, and the first thin line. @param {Pt} t @param {number} h */
  const gather = (t, h) => {
    const p = feet(t);
    return (
      holyRay(p, 3, h, 0.15, 0.8) +
      disc(p[0], p[1] - u(h) * 0.9, u(3), HOLY.light, 0.6) +
      disc(p[0], p[1] - u(h) * 0.9, u(1.4), HOLY.core, 0.9)
    );
  };

  /**
   * One panel's scene: ground art, the caster (friend) at `casterAt`, allies,
   * foes, fallen bodies, then air art.
   * @param {{ ground?: string, air?: string, casterAt: Pt, foes: Pt[], allies?: Pt[], seed: number, down?: Pt[] }} o
   */
  const scene = (o) => {
    let s = o.ground ?? "";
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
    TAU,
    HOLY,
    TRAIN,
    HALL,
    SNOW,
    WET_SAND,
    HEAVENLY,
    along,
    dir,
    step,
    perp,
    hand,
    head,
    chest,
    feet,
    ellipse,
    groundRing,
    holyRay,
    flashRing,
    holyMotes,
    moteThread,
    shockRing,
    pinFlash,
    spear,
    splinters,
    runeLine,
    palmFlash,
    symbol,
    pillar,
    spikeFence,
    eliteSigil,
    fallen,
    castGlow,
    gather,
    scene,
  };
};
