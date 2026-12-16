// Water vocabulary shared by the Water Magic signature studies (#5273): the
// shard (one angular ice crystal with a white face, a teal shadow facet and
// a thin blue glint), shatters, mist with a lit rim, frost creep at the
// feet, splashes and ripples, spikes, the ice block, rime, prisms and
// beams, the vapour arc, snowflakes, the slick sheen, and the panel scene,
// all flat fills, polylines and stepped alpha discs, as SignaturePainter
// paints them. It starts with 5273-water-strikes-study.mjs (#5296) so the
// areas and wards board (#5299) draws the same ice as the strikes.
//
// The colour rule (#5296): Water is white ice with a teal shadow. Saturated
// blue (hue 210–250, saturation over 0.6) marks foes in this game, so it
// appears only as `hi`, a glint stroke under a unit wide, never a fill.
import { C, body, disc, f, line, poly } from "./skill-signature-study-lib.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

/** The vocabulary at `S` px per unit: `u` converts units to px. */
export const waterVocab = (/** @type {number} */ S) => {
  const u = (/** @type {number} */ n) => n * S;
  const BODY = 14;
  const HEAD = u(18);
  const TAU = Math.PI * 2;

  // The Water palette. `ice` is the family's own tone, a white with the
  // faintest cool cast; `pale` is a teal-white for mist cores and motes;
  // `teal` is the shadow facet of every crystal and the edge that keeps ice
  // visible on pale stone; `deep` is what a crack and a wet mark are made of.
  // `hi` is the one saturated blue, a glint stroke only. `rim` is the lit
  // edge every mist and wet mark gets on a dark floor (the #5289 rule).
  const WATER = {
    core: "#ffffff",
    ice: "#eef7f8",
    pale: "#c4e3e6",
    teal: "#3f8a94",
    deep: "#1e4a53",
    hi: "#5a8dff",
    mist: "#dbe6e8",
    wet: "#17282c",
    rim: "#9fd6d8",
    steam: "#f4f7f7",
  };

  // The two darkest shipped floors (#5287 board) and the two palest: the
  // snow biome's river ice (arena-palette snow.ground) and the coast's wet
  // sand (library WET_SAND). White ice on these is this family's risk.
  const TRAIN = { fill: "#353926", dark: "#2b3020", light: "#444c35" };
  const HALL = { fill: "#3a3834", dark: "#33312d", light: "#403e39" };
  const RIVER_ICE = { fill: "#7d8a8e", dark: "#6f7c80", light: "#8b989c" };
  const WET_SAND = { fill: "#878472", dark: "#787564", light: "#959281" };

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

  /** The head point of a body: where rime and the prism sit. @param {Pt} b */
  const head = (b) => /** @type {Pt} */ ([b[0], b[1] - HEAD]);

  /** The feet: the south rim of the body, where frost creeps. @param {Pt} b */
  const feet = (b) => /** @type {Pt} */ ([b[0], b[1] + u(BODY) * 0.85]);

  /**
   * A point on the feet ellipse at angle `a`, screen sense: rx 1.15 r, ry
   * 0.9 r, centred 0.4 r south of the body, so its south half lies just
   * outside the body disc and nothing drawn on it hides under the body.
   * @param {Pt} b @param {number} a @param {number} [k]
   */
  const feetAt = (b, a, k = 1) => {
    const r = u(BODY);
    return /** @type {Pt} */ ([
      b[0] + Math.cos(a) * r * 1.15 * k,
      b[1] + r * 0.4 + Math.sin(a) * r * 0.9 * k,
    ]);
  };

  // ---- the shard -------------------------------------------------------------------

  /**
   * One ice crystal: a kite of `len` along `ang` (radians) and `w` across,
   * white face, the facet away from the light in teal, a glint stroke along
   * the lit edge in `hi`. This is what the renderer's `iceShards` scatters.
   * @param {Pt} p the back of the shard @param {number} len @param {number} w @param {number} ang @param {number} [a] @param {boolean} [glint]
   */
  const shard = (p, len, w, ang, a = 1, glint = true) => {
    const d = /** @type {Pt} */ ([Math.cos(ang), Math.sin(ang)]);
    const n = perp(d);
    const tip = step(p, d, len);
    const waist = step(p, d, len * 0.38);
    const l = step(waist, n, w / 2);
    const r = step(waist, n, -w / 2);
    // Light comes from the north-west: the facet that faces south-east is the shadow.
    const shadowLeft = n[0] + n[1] > 0;
    const lit = shadowLeft ? r : l;
    const dark = shadowLeft ? l : r;
    return (
      poly([p, lit, tip], WATER.ice, a) +
      poly([p, dark, tip], WATER.teal, a) +
      (glint ? line([lit, tip], WATER.hi, Math.min(u(0.5), w * 0.2), 0.75 * a) : "") +
      line([p, lit, tip], WATER.core, Math.min(u(0.35), w * 0.12), 0.9 * a)
    );
  };

  /**
   * A shatter: `n` shards flung from `p`, their backs between `rIn` and
   * `rOut` out, pointing away, sizes from `len`. At `a` < 1 they fade.
   * @param {Pt} p @param {number} n @param {number} rIn @param {number} rOut @param {number} len @param {Rnd} rnd @param {number} [a]
   */
  const shatter = (p, n, rIn, rOut, len, rnd, a = 1) => {
    // The cold flash behind the shards: a pale disc and a white core, so the
    // burst reads at game zoom before the shards do.
    let s =
      disc(p[0], p[1], rOut * 0.5, WATER.pale, a * 0.35) +
      disc(p[0], p[1], Math.min(rIn, len * 0.7), WATER.core, a * 0.55);
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + (rnd() - 0.5) * (TAU / n);
      const r = rIn + rnd() * (rOut - rIn);
      const back = /** @type {Pt} */ ([p[0] + Math.cos(ang) * r, p[1] + Math.sin(ang) * r * 0.75]);
      const l = len * (0.6 + rnd() * 0.8);
      s += shard(back, l, l * 0.55, ang + (rnd() - 0.5) * 0.6, a, i % 2 === 0);
    }
    return s;
  };

  /**
   * Small glitter: the specks a shatter leaves, white dots that fade.
   * @param {Pt} p @param {number} n @param {number} r @param {Rnd} rnd @param {number} [a]
   */
  const glitter = (p, n, r, rnd, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = rnd() * TAU,
        k = Math.sqrt(rnd()) * r;
      s += disc(
        p[0] + Math.cos(ang) * k,
        p[1] + Math.sin(ang) * k * 0.75,
        u(0.7 + rnd() * 0.8),
        WATER.core,
        a * (0.7 + rnd() * 0.3),
      );
    }
    return s;
  };

  /** A four-point glint star at `p`: a spinning shard catching the light. @param {Pt} p @param {number} r @param {number} [a] */
  const glint = (p, r, a = 1) =>
    line(
      [
        [p[0] - r, p[1]],
        [p[0] + r, p[1]],
      ],
      WATER.core,
      u(0.8),
      a,
    ) +
    line(
      [
        [p[0], p[1] - r],
        [p[0], p[1] + r],
      ],
      WATER.core,
      u(0.8),
      a,
    ) +
    disc(p[0], p[1], r * 0.3, WATER.core, a);

  // ---- mist ---------------------------------------------------------------------------

  /**
   * A cold mist puff: stepped-alpha discs of `mist`, a paler core, and on a
   * dark floor a thin lit rim (`rimmed`) so the puff does not sink into it.
   * @param {Pt} p @param {number} r @param {number} a @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const mist = (p, r, a, rnd, rimmed = false) => {
    let s = "";
    const n = 6;
    for (let i = 0; i < n; i++) {
      const ang = rnd() * TAU,
        k = rnd() * r * 0.55;
      const cx = p[0] + Math.cos(ang) * k,
        cy = p[1] + Math.sin(ang) * k * 0.7;
      const rr = r * (0.45 + rnd() * 0.35);
      s += disc(cx, cy, rr, WATER.mist, a * 0.42);
      if (rimmed) {
        s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rr)}" fill="none" stroke="${WATER.rim}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(a * 0.5)}"/>`;
      }
    }
    s += disc(p[0], p[1], r * 0.5, WATER.pale, a * 0.45);
    s += disc(p[0] - r * 0.15, p[1] - r * 0.15, r * 0.25, WATER.core, a * 0.4);
    return s;
  };

  /**
   * Mist curling off something: three thin arcs that lean up and away, like
   * cold air leaving ice.
   * @param {Pt} p @param {number} h @param {number} a @param {Rnd} rnd @param {number} [lean] -1 left, 1 right
   */
  const curl = (p, h, a, rnd, lean = 1) => {
    let s = "";
    for (let i = 0; i < 3; i++) {
      const x0 = p[0] + (i - 1) * h * 0.5 + (rnd() - 0.5) * h * 0.3;
      const pts = /** @type {Pt[]} */ ([
        [x0, p[1]],
        [x0 + lean * h * 0.15, p[1] - h * 0.4],
        [x0 + lean * h * 0.45, p[1] - h * 0.7],
        [x0 + lean * h * 0.4, p[1] - h],
      ]);
      s += line(pts, WATER.mist, u(1.4), a * 0.7);
    }
    return s;
  };

  // ---- frost creep (the slow read) ------------------------------------------------

  /**
   * The teal shadow edge under every frost band: an arc on the feet ellipse
   * from `a0` to `a1`, so white crystals read on pale stone.
   * @param {Pt} b @param {number} a0 @param {number} a1 @param {number} [a]
   */
  const feetShadow = (b, a0, a1, a = 0.9) => {
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 12; i++) pts.push(feetAt(b, a0 + ((a1 - a0) * i) / 12, 1.04));
    return line(pts, WATER.deep, u(3.2), a * 0.75) + line(pts, WATER.teal, u(1.6), a);
  };

  /**
   * Frost creeping up the lower legs: a white-teal crystal band along the
   * south rim of the body, with faint mist. `kind` shapes the crystals so
   * the five slow hexes stay distinguishable (#5296):
   *  - jagged (Shard Storm): tall thin shards leaning outward
   *  - stubby (Ice Spikes): short fat spikes, a ring of them
   *  - flakes (Freezing Gust): a thin frost line and snowflakes drifting
   * `k` is how far the band has grown (0..1): the renderer grows it over the
   * first 300 ms of the hex.
   * @param {Pt} b @param {"jagged" | "stubby" | "flakes"} kind @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const frostBand = (b, kind, rnd, k = 1, a = 1) => {
    const r = u(BODY);
    // Along the south rim, from east to west through south (screen angles 0.15 TAU .. 0.35 TAU).
    const a0 = TAU * 0.08,
      a1 = TAU * 0.42;
    let s = feetShadow(b, a0, a1, a);
    // The frost line itself: a pale band on the rim.
    const rim = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 14; i++) rim.push(feetAt(b, a0 + ((a1 - a0) * i) / 14, 0.98));
    s += line(rim, WATER.ice, u(2.2) * (0.6 + 0.4 * k), a * 0.95);
    if (kind === "jagged") {
      const n = 7;
      for (let i = 0; i < n; i++) {
        const ang = a0 + ((a1 - a0) * (i + 0.5)) / n;
        const base = feetAt(b, ang, 0.95);
        const out = ang + (rnd() - 0.5) * 0.3;
        const len = u(7 + rnd() * 5) * k;
        // Tall shards lean outward and up: pointing from the rim away from the body and north a little.
        s += shard(
          base,
          len,
          len * 0.42,
          Math.atan2(Math.sin(out) * 0.4 - 0.6, Math.cos(out)),
          a,
          i % 2 === 0,
        );
      }
    } else if (kind === "stubby") {
      const n = 9;
      for (let i = 0; i < n; i++) {
        const ang = a0 + ((a1 - a0) * (i + 0.5)) / n;
        const base = feetAt(b, ang, 0.9);
        const len = u(4.2 + rnd() * 2) * k;
        s += shard(
          base,
          len,
          len * 0.9,
          Math.atan2(Math.sin(ang) * 0.5 - 0.9, Math.cos(ang) * 0.6),
          a,
          false,
        );
      }
    } else {
      // flakes: thin frost, and snowflakes drifting around the legs.
      for (let i = 0; i < 6; i++) {
        const ang = a0 + (a1 - a0) * rnd();
        const p0 = feetAt(b, ang, 1.05 + rnd() * 0.35);
        s += flake([p0[0], p0[1] - u(1 + rnd() * 6) * k], u(1.8 + rnd() * 1.2), a * 0.95);
      }
    }
    // Mist curling off the band, north-east.
    s += curl([b[0] + r * 1.1, b[1] + r * 0.7], u(8) * k, a * 0.9, rnd, 1);
    s += curl([b[0] - r * 1.1, b[1] + r * 0.7], u(6) * k, a * 0.7, rnd, -1);
    return s;
  };

  /** A six-arm snowflake: three crossed strokes, white. @param {Pt} p @param {number} r @param {number} [a] */
  const flake = (p, r, a = 1) => {
    let s = "";
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI;
      s += line(
        [
          [p[0] - Math.cos(ang) * r, p[1] - Math.sin(ang) * r],
          [p[0] + Math.cos(ang) * r, p[1] + Math.sin(ang) * r],
        ],
        WATER.core,
        u(0.6),
        a,
      );
    }
    return s;
  };

  // ---- water: splashes, ripples, droplets ----------------------------------------

  /**
   * A ripple ring on the ground: a flattened ellipse in teal with a white crest.
   * @param {Pt} p @param {number} r @param {number} [a]
   */
  const ripple = (p, r, a = 1) =>
    `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(r)}" ry="${f(r * 0.45)}" fill="none" stroke="${WATER.teal}" stroke-width="${f(u(1.4))}" stroke-opacity="${f(a * 0.8)}"/>` +
    `<ellipse cx="${f(p[0])}" cy="${f(p[1] - u(0.5))}" rx="${f(r * 0.98)}" ry="${f(r * 0.44)}" fill="none" stroke="${WATER.ice}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(a * 0.9)}" stroke-dasharray="${f(r * 0.5)} ${f(r * 0.35)}"/>`;

  /**
   * Droplets thrown up: small discs along arcs out of `p`, pale with a white core.
   * @param {Pt} p @param {number} n @param {number} r @param {number} h @param {Rnd} rnd @param {number} [a]
   */
  const droplets = (p, n, r, h, rnd, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.5;
      const k = 0.5 + rnd() * 0.5;
      const x = p[0] + Math.cos(ang) * r * k,
        y = p[1] + Math.sin(ang) * r * 0.45 * k - h * (1 - Math.abs(k - 0.75) * 2);
      const rr = u(1 + rnd() * 1.1);
      s +=
        disc(x, y, rr, WATER.pale, a * 0.9) +
        disc(x - rr * 0.3, y - rr * 0.3, rr * 0.45, WATER.core, a);
    }
    return s;
  };

  /**
   * A water splash on a body: a wet ring at the feet, a crown of droplets, mist.
   * @param {Pt} b @param {number} r @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed]
   */
  const splash = (b, r, rnd, a = 1, rimmed = false) => {
    const fp = feet(b);
    let s = ripple(fp, r, a);
    s += droplets([b[0], b[1]], 11, r * 1.1, u(10), rnd, a);
    s += mist([b[0], fp[1] - u(2)], r * 0.6, a * 0.7, rnd, rimmed);
    return s;
  };

  /**
   * A wet mark where water hit the ground: a dark teal pool with a lit rim.
   * @param {Pt} p @param {number} r @param {number} a @param {Rnd} rnd
   */
  const wetMark = (p, r, a, rnd) => {
    let s = "";
    for (let i = 0; i < 4; i++) {
      const ang = rnd() * TAU,
        k = rnd() * r * 0.35;
      s += `<ellipse cx="${f(p[0] + Math.cos(ang) * k)}" cy="${f(p[1] + Math.sin(ang) * k * 0.5)}" rx="${f(r * (0.6 + rnd() * 0.3))}" ry="${f(r * (0.28 + rnd() * 0.12))}" fill="${WATER.wet}" fill-opacity="${f(a * 0.5)}"/>`;
    }
    s += `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(r)}" ry="${f(r * 0.45)}" fill="none" stroke="${WATER.rim}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(a * 0.55)}"/>`;
    return s;
  };

  /**
   * A wave crest that topples a body: a curved sheet of water rising on the
   * side it came from and breaking over, white foam on its lip.
   * @param {Pt} b @param {Pt} d the direction the wave travels @param {number} r @param {number} [a]
   */
  const waveCrest = (b, d, r, a = 1) => {
    // A crescent standing behind the body on the side the shot came from,
    // bowing over it: a teal sheet, a pale face, white foam on the lip.
    const ang0 = Math.atan2(d[1], d[0]);
    const c = step(b, d, -r * 0.2);
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 12; i++) {
      const ang = ang0 + Math.PI - 1.1 + (2.2 * i) / 12;
      pts.push([c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r * 0.8 - r * 0.25]);
    }
    const lip = pts.map(([x, y]) => /** @type {Pt} */ ([x, y - r * 0.18]));
    let s =
      line(pts, WATER.deep, u(7), a * 0.7) +
      line(pts, WATER.teal, u(5), a * 0.9) +
      line(lip, WATER.pale, u(2.6), a * 0.9) +
      line(lip, WATER.core, u(1.3), a);
    for (let i = 2; i < 11; i += 2) {
      const q = lip[i] ?? b;
      s += disc(q[0] + d[0] * u(3), q[1] - u(2.5), u(1.1), WATER.core, a * 0.9);
    }
    return s;
  };

  // ---- projectiles ---------------------------------------------------------------------

  /**
   * Shard Storm's shot: one spinning shard, `spin` radians, with a glint
   * where it catches the light and a few specks behind it.
   * @param {Pt} p @param {Pt} d @param {number} spin @param {Rnd} rnd @param {number} [len]
   */
  const spinningShard = (p, d, spin, rnd, len = u(13)) => {
    const ang = Math.atan2(d[1], d[0]) + spin;
    const back = step(p, [Math.cos(ang), Math.sin(ang)], -len / 2);
    let s = "";
    for (let i = 1; i <= 4; i++) {
      const q = step(p, d, -u(4) * i);
      s += disc(
        q[0] + (rnd() - 0.5) * u(2),
        q[1] + (rnd() - 0.5) * u(2),
        u(0.9 - i * 0.15),
        WATER.pale,
        0.8 - i * 0.15,
      );
    }
    s += shard(back, len, len * 0.45, ang, 1, true);
    s += glint(step(p, [Math.cos(ang), Math.sin(ang)], len * 0.15), u(3.2), 0.95);
    return s;
  };

  /**
   * Water Trident's shot: a short shaft and three prongs of hard water, the
   * middle one longest, with a spray of droplets trailing.
   * @param {Pt} p the prong tips' centre @param {Pt} d @param {Rnd} rnd
   */
  const trident = (p, d, rnd) => {
    const n = perp(d);
    const shaftBack = step(p, d, -u(20));
    const fork = step(p, d, -u(9));
    let s =
      line([shaftBack, fork], WATER.teal, u(3), 0.95) +
      line([shaftBack, fork], WATER.pale, u(1.4), 0.9);
    for (const k of [-1, 0, 1]) {
      const root = step(fork, n, k * u(4.2));
      const tip = step(step(p, n, k * u(4.2)), d, k === 0 ? u(3) : 0);
      const ang = Math.atan2(tip[1] - root[1], tip[0] - root[0]);
      s += shard(root, Math.hypot(tip[0] - root[0], tip[1] - root[1]), u(3.2), ang, 1, k !== 0);
    }
    // the spray trail
    for (let i = 0; i < 10; i++) {
      const q = step(step(shaftBack, d, -u(2 + rnd() * 12)), n, (rnd() - 0.5) * u(7));
      s += disc(q[0], q[1], u(0.6 + rnd() * 0.8), WATER.pale, 0.9 - i * 0.06);
    }
    return s;
  };

  /**
   * Ice Spear's shot: a long frosted spear, a teal shaft under white frost,
   * a shard head, and a mist wake behind it.
   * @param {Pt} p the tip @param {Pt} d @param {Rnd} rnd @param {number} [len]
   */
  const iceSpear = (p, d, rnd, len = u(22)) => {
    const back = step(p, d, -len);
    const headBack = step(p, d, -u(6));
    let s = "";
    // the wake
    for (let i = 0; i < 5; i++) {
      const q = step(back, d, -u(3) * i + u(1));
      s += mist([q[0], q[1]], u(3 + i * 0.6), 0.6 - i * 0.1, rnd);
    }
    s += line([back, headBack], WATER.teal, u(2.6), 0.95);
    s += line([back, headBack], WATER.ice, u(1.2), 0.95);
    // frost barbs along the shaft
    for (let i = 1; i < 4; i++) {
      const q = step(back, d, (len - u(6)) * (i / 4));
      const n = perp(d);
      s += shard(q, u(2.2), u(1.4), Math.atan2(n[1], n[0]) + 0.5, 0.9, false);
      s += shard(q, u(2.2), u(1.4), Math.atan2(-n[1], -n[0]) - 0.5, 0.9, false);
    }
    s += shard(headBack, u(6), u(3), Math.atan2(d[1], d[0]), 1, true);
    return s;
  };

  // ---- impacts ------------------------------------------------------------------------

  /**
   * Ice spikes erupting from the ground under a body: `n` tall spikes on
   * the feet ellipse pointing up, `broken` snaps their tops off.
   * @param {Pt} b @param {number} n @param {number} h @param {Rnd} rnd @param {boolean} [broken] @param {number} [a]
   */
  const groundSpikes = (b, n, h, rnd, broken = false, a = 1) => {
    let s = feetShadow(b, 0, TAU, a * 0.8);
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + 0.4 + (rnd() - 0.5) * 0.4;
      const base = feetAt(b, ang, 0.85 + rnd() * 0.3);
      const hh = h * (0.6 + rnd() * 0.6) * (broken ? 0.5 : 1);
      const lean = (rnd() - 0.5) * 0.5;
      s += shard(base, hh, hh * 0.45, -TAU / 4 + lean, a, !broken);
      if (broken) {
        // the snapped top, falling beside it
        const top = step(base, [Math.cos(-TAU / 4 + lean), Math.sin(-TAU / 4 + lean)], hh);
        s += shard(
          [top[0] + u(3), top[1] - u(1)],
          hh * 0.6,
          hh * 0.3,
          lean + 0.8 + TAU / 8,
          a * 0.9,
          false,
        );
      }
    }
    return s;
  };

  /**
   * Shatterstone's block: the body half encased in ice, a faceted block on
   * its south-west from the rim to past it, teal edges, a white face, a
   * glint, and `crack` (0..1) worth of dark cracks spreading from the middle.
   * @param {Pt} b @param {number} crack @param {Rnd} rnd @param {number} [a]
   */
  const iceBlock = (b, crack, rnd, a = 1) => {
    const r = u(BODY);
    const cx = b[0] - r * 0.25,
      cy = b[1] + r * 0.2;
    const R = r * 1.35;
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 7; i++) {
      const ang = TAU * 0.18 + (i / 6) * TAU * 0.62;
      const k = 0.85 + ((i * 7) % 3) * 0.08;
      pts.push([cx + Math.cos(ang) * R * k, cy + Math.sin(ang) * R * 0.8 * k]);
    }
    let s = poly(pts, WATER.deep, a * 0.9);
    const inner = pts.map(
      ([x, y]) => /** @type {Pt} */ ([cx + (x - cx) * 0.86, cy + (y - cy) * 0.86]),
    );
    s += poly(inner, WATER.ice, a * 0.9);
    // the facet away from the light
    s += poly([inner[3], inner[4], inner[5], [cx, cy]], WATER.pale, a * 0.9);
    s += poly([inner[4], inner[5], inner[6], [cx, cy + R * 0.2]], WATER.teal, a * 0.55);
    s += line([inner[0], inner[1], inner[2]], WATER.hi, u(0.7), a * 0.8);
    s += line([inner[1], inner[2]], WATER.core, u(1.2), a);
    // the cracks: from the middle out, more of them as `crack` grows
    const nCr = Math.round(crack * 7);
    for (let i = 0; i < nCr; i++) {
      const ang = (i / 7) * TAU + 0.5;
      const l = R * (0.45 + rnd() * 0.5) * Math.min(1, 0.4 + crack);
      const mid = /** @type {Pt} */ ([
        cx + Math.cos(ang) * l * 0.5 + (rnd() - 0.5) * u(2),
        cy + Math.sin(ang) * l * 0.4 + (rnd() - 0.5) * u(2),
      ]);
      const end = /** @type {Pt} */ ([cx + Math.cos(ang) * l, cy + Math.sin(ang) * l * 0.8]);
      s += line([[cx, cy], mid, end], WATER.deep, u(0.9) + crack * u(0.6), a * 0.9);
      if (crack > 0.6) s += line([mid, end], WATER.core, u(0.4), a * 0.5);
    }
    return s;
  };

  /**
   * Frost rime over the head and shoulders: pale arcs along the north rim
   * with small crystals growing off them; `heavy` thickens and adds a second arc.
   * @param {Pt} b @param {Rnd} rnd @param {boolean} [heavy] @param {number} [a]
   */
  const frostRime = (b, rnd, heavy = false, a = 1) => {
    const r = u(BODY);
    const a0 = TAU * 0.58,
      a1 = TAU * 0.92;
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 12; i++) {
      const ang = a0 + ((a1 - a0) * i) / 12;
      pts.push([b[0] + Math.cos(ang) * r * 1.02, b[1] + Math.sin(ang) * r * 1.02]);
    }
    let s =
      line(pts, WATER.teal, u(heavy ? 3.4 : 2.4), a * 0.8) +
      line(pts, WATER.ice, u(heavy ? 2 : 1.3), a * 0.95);
    const n = heavy ? 8 : 5;
    for (let i = 0; i < n; i++) {
      const ang = a0 + ((a1 - a0) * (i + 0.5)) / n;
      const base = /** @type {Pt} */ ([
        b[0] + Math.cos(ang) * r * 1.02,
        b[1] + Math.sin(ang) * r * 1.02,
      ]);
      const l = u(heavy ? 3 + rnd() * 2.5 : 2 + rnd() * 1.5);
      s += shard(base, l, l * 0.5, ang + (rnd() - 0.5) * 0.3, a, l > u(3));
    }
    if (heavy) {
      const pts2 = pts.map(
        ([x, y]) => /** @type {Pt} */ ([b[0] + (x - b[0]) * 0.7, b[1] + (y - b[1]) * 0.7]),
      );
      s += line(pts2, WATER.ice, u(1), a * 0.6);
    }
    return s;
  };

  /**
   * Mind Freeze's frozen crown: a flash of five spikes standing off the top
   * of the head, white, with a glint.
   * @param {Pt} b @param {number} [a]
   */
  const frozenCrown = (b, a = 1) => {
    const h = head(b);
    let s = disc(h[0], h[1] + u(3), u(7), WATER.pale, a * 0.35);
    for (let i = -2; i <= 2; i++) {
      const base = /** @type {Pt} */ ([h[0] + i * u(3.2), h[1] + u(3) - Math.abs(i) * u(0.6)]);
      const l = u(i === 0 ? 7 : 5 - Math.abs(i));
      s += shard(base, l, l * 0.45, -TAU / 4 + i * 0.18, a, Math.abs(i) < 2);
    }
    s += glint([h[0] + u(1), h[1] - u(4)], u(2.5), a);
    return s;
  };

  /**
   * Steam: a tall cloud of white puffs rising off the body, with hiss
   * streaks. Bigger and whiter than mist; this is fire meeting water.
   * @param {Pt} b @param {number} r @param {Rnd} rnd @param {number} [a]
   */
  const steamCloud = (b, r, rnd, a = 1) => {
    let s = "";
    for (let i = 0; i < 9; i++) {
      const t = i / 9;
      const cx = b[0] + (rnd() - 0.5) * r * (0.8 + t),
        cy = b[1] - t * r * 1.8 + (rnd() - 0.5) * r * 0.3;
      const rr = r * (0.35 + rnd() * 0.3) * (1 + t * 0.4);
      s += disc(cx, cy, rr, WATER.steam, a * (0.7 - t * 0.35));
      s += disc(cx - rr * 0.25, cy - rr * 0.25, rr * 0.55, WATER.core, a * (0.65 - t * 0.35));
    }
    // hiss streaks: thin lines leaving the body sideways
    for (let i = 0; i < 6; i++) {
      const ang = rnd() * TAU;
      const p0 = /** @type {Pt} */ ([
        b[0] + Math.cos(ang) * u(BODY) * 0.9,
        b[1] + Math.sin(ang) * u(BODY) * 0.9,
      ]);
      const p1 = /** @type {Pt} */ ([
        p0[0] + Math.cos(ang) * u(4 + rnd() * 5),
        p0[1] + Math.sin(ang) * u(4 + rnd() * 5) - u(2),
      ]);
      s += line([p0, p1], WATER.steam, u(0.8), a * 0.7);
    }
    return s;
  };

  /**
   * Icy Prism: a tall prism standing over the body, a double triangle of ice
   * with a teal facet and a glint, which the beams leave from.
   * @param {Pt} b @param {number} [a]
   */
  const prism = (b, a = 1) => {
    const h = head(b);
    const top = /** @type {Pt} */ ([h[0], h[1] - u(10)]);
    const l = /** @type {Pt} */ ([h[0] - u(5), h[1] + u(3)]);
    const r = /** @type {Pt} */ ([h[0] + u(5), h[1] + u(3)]);
    const bot = /** @type {Pt} */ ([h[0], h[1] + u(7)]);
    return (
      poly([top, l, bot], WATER.ice, a * 0.95) +
      poly([top, r, bot], WATER.teal, a * 0.85) +
      poly([top, [h[0] - u(1.5), h[1]], bot], WATER.pale, a * 0.7) +
      line([l, top, r], WATER.core, u(0.8), a) +
      line([top, r], WATER.hi, u(0.6), a * 0.8) +
      glint([h[0] - u(1.5), h[1] - u(3)], u(2), a)
    );
  };

  /**
   * A refracted beam: a thin white-teal line from `a` to `b` with a paler core.
   * @param {Pt} from @param {Pt} to @param {number} [a]
   */
  const beam = (from, to, a = 1) =>
    line([from, to], WATER.teal, u(2), a * 0.55) + line([from, to], WATER.ice, u(0.8), a * 0.95);

  /**
   * Glowing ice crystallising on a body: five crystals on the rim with an
   * inner light, a pale glow under them.
   * @param {Pt} b @param {Rnd} rnd @param {number} [a] @param {number} [k] growth 0..1
   */
  const glowingIce = (b, rnd, a = 1, k = 1) => {
    const r = u(BODY);
    let s = disc(b[0], b[1], r * 0.95, WATER.pale, a * 0.3 * k);
    for (let i = 0; i < 5; i++) {
      const ang = TAU * 0.55 + (i / 5) * TAU * 0.9 + (rnd() - 0.5) * 0.2;
      const base = /** @type {Pt} */ ([
        b[0] + Math.cos(ang) * r * 0.55,
        b[1] + Math.sin(ang) * r * 0.55,
      ]);
      const l = u(5 + rnd() * 3) * k;
      s += disc(base[0], base[1], l * 0.5, WATER.pale, a * 0.45);
      s += shard(base, l, l * 0.5, ang, a, true);
    }
    return s;
  };

  /** A pale energy mote: a small disc with a white core and a short tail toward `from`. @param {Pt} p @param {Pt} from @param {number} [a] */
  const mote = (p, from, a = 1) => {
    const d = dir(p, from);
    return (
      line([p, step(p, d, u(5))], WATER.pale, u(1.4), a * 0.5) +
      disc(p[0], p[1], u(2), WATER.pale, a * 0.9) +
      disc(p[0], p[1], u(1), WATER.core, a)
    );
  };

  /**
   * Motes rising off a body (Ice Spear's Overcast regeneration): small, teal-white.
   * @param {Pt} b @param {number} n @param {Rnd} rnd @param {number} [a]
   */
  const risingMotes = (b, n, rnd, a = 1) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const x = b[0] + (rnd() - 0.5) * u(BODY) * 1.6,
        y = b[1] - rnd() * u(BODY) * 1.6 - u(4);
      s += disc(x, y, u(1.1), WATER.pale, a * 0.8) + disc(x, y, u(0.5), WATER.core, a);
    }
    return s;
  };

  /**
   * Vapor Blade: a slicing arc of condensed vapour, a thick white-grey
   * crescent on a teal shadow, cutting along `d`, with spray. `broken`
   * halts the arc against the body and sprays back.
   * @param {Pt} b @param {Pt} d @param {number} r @param {Rnd} rnd @param {boolean} [broken] @param {number} [a]
   */
  const vaporArc = (b, d, r, rnd, broken = false, a = 1) => {
    const ang0 = Math.atan2(d[1], d[0]);
    const c = step(b, d, -r * 0.35);
    const pts = /** @type {Pt[]} */ ([]);
    const span = broken ? 0.55 : 0.9;
    for (let i = 0; i <= 10; i++) {
      const ang = ang0 - span + (span * 2 * i) / 10;
      pts.push([c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r * 0.9]);
    }
    let s =
      line(pts, WATER.teal, u(5), a * 0.55) +
      line(pts, WATER.mist, u(3.2), a * 0.9) +
      line(pts, WATER.core, u(1.2), a * 0.95);
    for (let i = 0; i < 8; i++) {
      const q = pts[Math.floor(rnd() * pts.length)];
      const k = broken ? -1 : 1;
      s += disc(
        q[0] + d[0] * k * u(2 + rnd() * 6),
        q[1] + d[1] * k * u(2 + rnd() * 6) - u(rnd() * 3),
        u(0.6 + rnd() * 0.7),
        WATER.pale,
        a * 0.8,
      );
    }
    if (broken) s += mist(step(b, d, -r * 0.4), r * 0.6, a * 0.8, rnd);
    return s;
  };

  /**
   * Freezing Gust: an icy gust of snowflakes streaming across the body along `d`.
   * @param {Pt} b @param {Pt} d @param {Rnd} rnd @param {number} [a]
   */
  const gustFlakes = (b, d, rnd, a = 1) => {
    const n = perp(d);
    let s = "";
    for (let i = 0; i < 4; i++) {
      const off = (i - 1.5) * u(7);
      const p0 = step(step(b, d, -u(22)), n, off);
      const p1 = step(step(b, d, u(18)), n, off * 0.8);
      s += line([p0, along(p0, p1, 0.5, u(2)), p1], WATER.mist, u(1), a * 0.5);
    }
    for (let i = 0; i < 11; i++) {
      const q = step(step(b, d, (rnd() - 0.5) * u(38)), n, (rnd() - 0.5) * u(24));
      s += flake(q, u(1 + rnd() * 1.2), a * (0.6 + rnd() * 0.4));
    }
    return s;
  };

  /**
   * Slippery Ground: a slick sheen of ice under the feet, a pale ellipse
   * with a teal edge and white glint streaks where the light catches it.
   * @param {Pt} b @param {number} k growth 0..1 @param {Rnd} rnd @param {number} [a]
   */
  const slickSheen = (b, k, rnd, a = 1) => {
    const fp = feet(b);
    const r = u(BODY) * 1.6 * k;
    let s = `<ellipse cx="${f(fp[0])}" cy="${f(fp[1] - u(2))}" rx="${f(r)}" ry="${f(r * 0.45)}" fill="${WATER.pale}" fill-opacity="${f(a * 0.35)}" stroke="${WATER.teal}" stroke-width="${f(u(1.2))}" stroke-opacity="${f(a * 0.85)}"/>`;
    for (let i = 0; i < 4; i++) {
      const x = fp[0] + (rnd() - 0.5) * r * 1.2,
        y = fp[1] - u(2) + (rnd() - 0.5) * r * 0.5;
      const l = u(3 + rnd() * 4) * k;
      s += line(
        [
          [x - l, y + l * 0.15],
          [x + l, y - l * 0.15],
        ],
        WATER.core,
        u(0.9),
        a * 0.9,
      );
    }
    s += line(
      [
        [fp[0] - r * 0.6, fp[1] - u(2) - r * 0.3],
        [fp[0] + r * 0.2, fp[1] - u(2) - r * 0.42],
      ],
      WATER.hi,
      u(0.6),
      a * 0.7,
    );
    return s;
  };

  /**
   * A flat pane of ice standing on the ground at `p`, `h` tall, `w` wide,
   * skewed a little: an ice face, a teal facet strip, a glint along the top.
   * @param {Pt} p @param {number} h @param {number} w @param {number} [a]
   */
  const pane = (p, h, w, a = 1) => {
    const sk = w * 0.18;
    const bl = /** @type {Pt} */ ([p[0] - w / 2, p[1]]);
    const br = /** @type {Pt} */ ([p[0] + w / 2, p[1]]);
    const tr = /** @type {Pt} */ ([p[0] + w / 2 + sk, p[1] - h]);
    const tl = /** @type {Pt} */ ([p[0] - w / 2 + sk, p[1] - h]);
    const fl = /** @type {Pt} */ ([p[0] + w * 0.18, p[1]]);
    const ft = /** @type {Pt} */ ([p[0] + w * 0.18 + sk, p[1] - h]);
    return (
      poly([bl, br, tr, tl], WATER.ice, 0.92 * a) +
      poly([fl, br, tr, ft], WATER.teal, 0.85 * a) +
      line([tl, tr], WATER.hi, u(0.5), 0.75 * a) +
      line([bl, tl, tr, br], WATER.core, u(0.4), 0.9 * a)
    );
  };

  // ---- the slow reads of #5299 (feet marks, after the body, as frostBand) -----------

  const BAND_A0 = TAU * 0.08;
  const BAND_A1 = TAU * 0.42;

  /** The band's underline: the feet shadow and the ice line on the rim, as frostBand draws them. @param {Pt} b @param {number} [a] @param {number} [w] */
  const bandLine = (b, a = 1, w = 2.2) => {
    const rim = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 14; i++)
      rim.push(feetAt(b, BAND_A0 + ((BAND_A1 - BAND_A0) * i) / 14, 0.98));
    return feetShadow(b, BAND_A0, BAND_A1, a) + line(rim, WATER.ice, u(w), a * 0.95);
  };

  /** Deep Freeze: thick rounded rime, lumps of ice along the shins over a wide band and a second arc. @param {Pt} b @param {Rnd} rnd @param {number} [a] */
  const roundedRime = (b, rnd, a = 1) => {
    const r = u(BODY);
    let s = bandLine(b, a, 4);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const ang = BAND_A0 + ((BAND_A1 - BAND_A0) * (i + 0.5)) / n;
      const p = feetAt(b, ang, 0.97);
      const rr = u(3 + rnd() * 1.6);
      s += disc(p[0] + rr * 0.3, p[1] + rr * 0.25, rr, WATER.teal, 0.9 * a);
      s += disc(p[0], p[1] - rr * 0.2, rr, WATER.ice, 0.95 * a);
      s += disc(p[0] - rr * 0.35, p[1] - rr * 0.5, rr * 0.4, WATER.core, 0.9 * a);
    }
    const inner = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 10; i++)
      inner.push(feetAt(b, BAND_A0 + 0.04 + ((BAND_A1 - BAND_A0 - 0.08) * i) / 10, 0.8));
    s += line(inner, WATER.ice, u(1.2), 0.6 * a);
    s += curl([b[0] + r * 1.1, b[1] + r * 0.7], u(8), a * 0.9, rnd, 1);
    s += curl([b[0] - r * 1.1, b[1] + r * 0.7], u(6), a * 0.7, rnd, -1);
    return s;
  };

  /** Frozen Burst: needle crystals, twelve thin shards 6 to 10 u straight up off the shins. @param {Pt} b @param {Rnd} rnd @param {number} [a] */
  const needles = (b, rnd, a = 1) => {
    const r = u(BODY);
    let s = bandLine(b, a);
    const n = 12;
    for (let i = 0; i < n; i++) {
      const ang = BAND_A0 + ((BAND_A1 - BAND_A0) * (i + 0.5)) / n;
      const base = feetAt(b, ang, 0.96);
      const len = u(6 + rnd() * 4);
      s += shard(base, len, u(1.3), -TAU / 4 + (rnd() - 0.5) * 0.16, a, i % 3 === 0);
    }
    s += curl([b[0] + r * 1.1, b[1] + r * 0.7], u(7), a * 0.8, rnd, 1);
    s += curl([b[0] - r * 1.1, b[1] + r * 0.7], u(5), a * 0.6, rnd, -1);
    return s;
  };

  /** Mirror of Ice: flat glassy panes, five, 7 to 9 u tall, leaning on the shins, each with its glint. @param {Pt} b @param {Rnd} rnd @param {number} [a] */
  const glassPanes = (b, rnd, a = 1) => {
    const r = u(BODY);
    let s = bandLine(b, a);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const ang = BAND_A0 + ((BAND_A1 - BAND_A0) * (i + 0.5)) / n;
      const p = feetAt(b, ang, 0.95);
      s += pane(p, u(7 + rnd() * 2), u(5 + rnd()), a);
    }
    s += curl([b[0] + r * 1.1, b[1] + r * 0.7], u(7), a * 0.8, rnd, 1);
    s += curl([b[0] - r * 1.1, b[1] + r * 0.7], u(5), a * 0.6, rnd, -1);
    return s;
  };

  /**
   * The knocked-down body: a flattened ring where it fell, as the renderer lays it.
   * @param {Pt} d @param {string} team
   */
  const fallen = (d, team) =>
    `<ellipse cx="${f(d[0])}" cy="${f(d[1] + u(6))}" rx="${f(u(BODY) * 1.25)}" ry="${f(u(BODY) * 0.55)}" fill="${C.body}" fill-opacity="0.95" stroke="${team}" stroke-width="${f(u(2))}"/>`;

  /**
   * The hex halo as the renderer draws it: a broken hexagon seen at a slant,
   * two sides missing, its lowest point at r+13.
   * @param {Pt} b
   */
  const hexHalo = (b) => {
    const r = u(BODY);
    const cy = b[1] - r - u(13) - 0.3 * r,
      pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + TAU / 12;
      pts.push([b[0] + Math.cos(a) * r, cy + Math.sin(a) * 0.3 * r]);
    }
    return line(pts.slice(0, 5), "#a77bff", u(2), 0.9);
  };

  /**
   * One panel's scene: ground art, then bodies, then air art, so nothing in
   * the ground pass covers a body and only particle-sized things cross one.
   * `hexed` foes get the halo; `down` foes lie flat.
   * @param {{ ground?: string, air?: string, casterAt: Pt, foes: Pt[], seed: number, down?: Pt[], hexed?: Pt[] }} o
   */
  const scene = (o) => {
    let s = o.ground ?? "";
    s += body(o.casterAt[0], o.casterAt[1], S, C.friend, BODY);
    for (const t of o.foes) s += body(t[0], t[1], S, C.foe, BODY);
    for (const d of o.down ?? []) s += fallen(d, C.foe);
    s += o.air ?? "";
    for (const h of o.hexed ?? []) s += hexHalo(h);
    return s;
  };

  return {
    u,
    BODY,
    HEAD,
    TAU,
    WATER,
    TRAIN,
    HALL,
    RIVER_ICE,
    WET_SAND,
    along,
    dir,
    step,
    perp,
    hand,
    head,
    feet,
    feetAt,
    shard,
    shatter,
    glitter,
    glint,
    mist,
    curl,
    feetShadow,
    frostBand,
    flake,
    ripple,
    droplets,
    splash,
    wetMark,
    waveCrest,
    spinningShard,
    trident,
    iceSpear,
    groundSpikes,
    iceBlock,
    frostRime,
    frozenCrown,
    steamCloud,
    prism,
    beam,
    glowingIce,
    mote,
    risingMotes,
    vaporArc,
    gustFlakes,
    slickSheen,
    fallen,
    hexHalo,
    pane,
    bandLine,
    roundedRime,
    needles,
    glassPanes,
    scene,
  };
};
