// Air vocabulary shared by the Air Magic signature studies (#5273): the
// bolt (what the renderer's lightningPath draws), flashes, sparks,
// crackle, scorch marks with a lit rim, gusts, dust, the orb, the flare,
// and the panel scene, all flat fills, polylines and stepped alpha discs,
// as SignaturePainter paints them. It came out of 5273-air-strikes-study.mjs
// (#5287) so the chains and areas board (#5291) draws the same lightning
// as the strikes.
import { C, blob, body, disc, f, line, poly, prng } from "./skill-signature-study-lib.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

/** The vocabulary at `S` px per unit: `u` converts units to px. */
export const airVocab = (/** @type {number} */ S) => {
  const u = (/** @type {number} */ n) => n * S;
  const BODY = 14;
  const HEAD = u(18);
  const TAU = Math.PI * 2;
  /** Lightning Hammer's crack ring: wide enough to show past the body it breaks under. */
  const HAMMER_R = 20 * S;

  // The Air palette. `glow` is the style guide's magic violet; `pale` is the
  // family's own tone, a violet-white; `deep` is what a bolt fades to.
  const AIR = {
    core: "#ffffff",
    pale: "#e9e2ff",
    glow: "#a77bff",
    deep: "#6f55c4",
    dim: "#6a5f8a",
    gust: "#dcd9e6",
    dust: "#6b6450",
    scorch: "#17131f",
    rim: "#a996dd",
  };

  // The two darkest shipped floors: Training Ground's grass (sampled from the
  // #5289 stills) and the hall flagstone (GOTHIC_GRADE mock, #5283 study).
  const TRAIN = { fill: "#353926", dark: "#2b3020", light: "#444c35" };
  const HALL = { fill: "#3a3834", dark: "#33312d", light: "#403e39" };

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

  /** The caster's hand: on the body rim toward the target, a touch high. @param {Pt} c @param {Pt} t */
  const hand = (c, t) => {
    const d = dir(c, t);
    return /** @type {Pt} */ ([c[0] + d[0] * u(13), c[1] + d[1] * u(13) - u(3)]);
  };

  /** The head point of a body: where sky bolts and head bursts land. @param {Pt} b */
  const head = (b) => /** @type {Pt} */ ([b[0], b[1] - HEAD]);

  /** Where a sky bolt enters the panel over `b`: above the top edge, a little east. @param {Pt} b @param {number} [lean] */
  const sky = (b, lean = 12) => /** @type {Pt} */ ([b[0] + u(lean), -u(6)]);

  /** The feet: the south rim of the body. @param {Pt} b */
  const feet = (b) => /** @type {Pt} */ ([b[0], b[1] + u(BODY) * 0.7]);

  // ---- the bolt --------------------------------------------------------------------

  /**
   * A jagged polyline a → b, `segs` segments, each interior vertex pushed
   * sideways by up to `jag` px (less near the ends). This is what the
   * renderer's `lightningPath(seed, from, to, jag)` returns; endpoints are
   * exactly `a` and `b`.
   * @param {Pt} a @param {Pt} b @param {number} jag @param {Rnd} rnd @param {number} [segs]
   */
  const jagged = (a, b, jag, rnd, segs = 7) => {
    /** @type {Pt[]} */
    const pts = [a];
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len,
      ny = dx / len;
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const off = (rnd() - 0.5) * 2 * jag * Math.sqrt(Math.sin(Math.PI * t));
      pts.push([a[0] + dx * t + nx * off, a[1] + dy * t + ny * off]);
    }
    pts.push(b);
    return pts;
  };

  /**
   * The bolt: violet glow under a pale band under a white core, with short
   * side forks off interior vertices. `w` is the core width in px. With
   * `after` it is the afterimage: no core, violet only, dimmer.
   * @param {Pt} a @param {Pt} b
   * @param {{ jag?: number, w?: number, a?: number, forks?: number, rnd?: Rnd, segs?: number, after?: boolean, forkLen?: number }} [o]
   */
  const bolt = (a, b, o = {}) => {
    const jag = o.jag ?? u(6);
    const w = o.w ?? u(1.2);
    const alpha = o.a ?? 1;
    const rnd = o.rnd ?? prng(1);
    const pts = jagged(a, b, jag, rnd, o.segs ?? 7);
    const forks = o.forks ?? 3;
    const forkLen = o.forkLen ?? 9;
    let forkArt = "";
    for (let i = 0; i < forks; i++) {
      const k = 1 + Math.floor(rnd() * (pts.length - 2));
      const p = pts[k] ?? a,
        q = pts[k + 1] ?? b;
      const ang =
        Math.atan2(q[1] - p[1], q[0] - p[0]) + (rnd() < 0.5 ? 1 : -1) * (0.7 + rnd() * 0.5);
      const L = u(forkLen * (0.6 + rnd() * 0.8));
      /** @type {Pt} */
      const e = [p[0] + Math.cos(ang) * L, p[1] + Math.sin(ang) * L];
      const fp = jagged(p, e, jag * 0.35, rnd, 3);
      forkArt += o.after
        ? line(fp, AIR.deep, w * 0.8, 0.4 * alpha)
        : line(fp, AIR.glow, w * 1.8, 0.45 * alpha) + line(fp, AIR.pale, w * 0.7, 0.85 * alpha);
    }
    if (o.after) {
      return (
        line(pts, AIR.glow, w * 2.4, 0.22 * alpha) +
        line(pts, AIR.deep, w * 1.0, 0.55 * alpha) +
        forkArt
      );
    }
    return (
      line(pts, AIR.glow, w * 3.4, 0.3 * alpha) +
      line(pts, AIR.pale, w * 1.8, 0.75 * alpha) +
      line(pts, AIR.core, w, 0.95 * alpha) +
      forkArt
    );
  };

  /**
   * A bolt from the sky onto a body's head; `lean` is how far east of the head it enters, units.
   * @param {Pt} b @param {NonNullable<Parameters<typeof bolt>[2]> & { lean?: number }} [o]
   */
  const skyBolt = (b, o = {}) => {
    const { lean, ...rest } = o;
    return bolt(sky(b, lean), head(b), { jag: u(7), segs: 8, ...rest });
  };

  // ---- the small language ------------------------------------------------------

  /** The chest flash: a small white heart in a pale disc in a violet halo, six thin rays. Body-sized at most. */
  const chestFlash = (
    /** @type {Pt} */ b,
    /** @type {number} */ R,
    /** @type {number} */ a = 1,
    /** @type {Rnd} */ rnd = prng(3),
  ) => {
    const [x, y] = [b[0], b[1] - u(4)];
    let s = disc(x, y, R * 1.7, AIR.glow, 0.28 * a) + disc(x, y, R, AIR.pale, 0.7 * a);
    s += disc(x, y, R * 0.5, AIR.core, 0.95 * a);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU + rnd() * 0.4;
      const L = R * (1.5 + rnd() * 0.9);
      s += line(
        [
          [x + Math.cos(ang) * R * 0.6, y + Math.sin(ang) * R * 0.6],
          [x + Math.cos(ang) * L, y + Math.sin(ang) * L],
        ],
        AIR.pale,
        u(0.8),
        0.8 * a,
      );
    }
    return s;
  };

  /** Sparks scattering at the feet: white-violet dots with a short outward tail, `t` 0 … 1 is how far they have got. */
  const sparks = (
    /** @type {Pt} */ b,
    /** @type {number} */ n,
    /** @type {number} */ reach,
    /** @type {number} */ t,
    /** @type {Rnd} */ rnd,
    /** @type {number} */ a = 1,
  ) => {
    const [fx, fy] = feet(b);
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = Math.PI * 0.15 + (i / n) * Math.PI * 0.7 + rnd() * 0.3;
      const r = reach * (0.5 + rnd() * 0.5) * t;
      const px = fx + Math.cos(ang) * r,
        py = fy + Math.sin(ang) * r * 0.55;
      s += line(
        [
          [px - Math.cos(ang) * u(3), py - Math.sin(ang) * u(3) * 0.55],
          [px, py],
        ],
        AIR.glow,
        u(0.9),
        0.6 * a,
      );
      s += disc(px, py, u(0.9), i % 3 ? AIR.pale : AIR.core, 0.95 * a);
    }
    return s;
  };

  /** Crackle on a body: three or four tiny jagged arcs on its rim. */
  const crackle = (
    /** @type {Pt} */ b,
    /** @type {Rnd} */ rnd,
    /** @type {number} */ a = 1,
    /** @type {string} */ colour = AIR.pale,
    /** @type {number} */ n = 4,
  ) => {
    const r = u(BODY) * 1.08;
    let s = "";
    for (let i = 0; i < n; i++) {
      const a0 = rnd() * TAU,
        a1 = a0 + 0.5 + rnd() * 0.4;
      /** @type {Pt} */
      const p = [b[0] + Math.cos(a0) * r, b[1] + Math.sin(a0) * r];
      /** @type {Pt} */
      const q = [b[0] + Math.cos(a1) * r, b[1] + Math.sin(a1) * r];
      const pts = jagged(p, q, u(2.2), rnd, 4);
      s += line(pts, AIR.glow, u(1.8), 0.35 * a) + line(pts, colour, u(0.8), 0.9 * a);
    }
    return s;
  };

  /** A ring of sparks flattening outward at radius R: a thin pale ring and twelve sparks with outward tails. */
  const sparkRing = (
    /** @type {Pt} */ b,
    /** @type {number} */ R,
    /** @type {number} */ a,
    /** @type {Rnd} */ rnd,
  ) => {
    const [x, y] = feet(b);
    let s = `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(R)}" ry="${f(R * 0.55)}" fill="none" stroke="${AIR.pale}" stroke-width="${f(u(1))}" stroke-opacity="${f(0.75 * a)}"/>`;
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(R * 0.8)}" ry="${f(R * 0.44)}" fill="${AIR.glow}" fill-opacity="${f(0.12 * a)}"/>`;
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * TAU + rnd() * 0.3;
      const px = x + Math.cos(ang) * R,
        py = y + Math.sin(ang) * R * 0.55;
      s += line(
        [
          [px, py],
          [px + Math.cos(ang) * u(4), py + Math.sin(ang) * u(4) * 0.55],
        ],
        AIR.pale,
        u(0.9),
        0.85 * a,
      );
      s += disc(px, py, u(0.9), AIR.core, 0.9 * a);
    }
    return s;
  };

  /**
   * A dark ground mark that still reads on a dark floor: a scorch blob with a
   * lit violet rim (the #5289 rule), and `cracks` radial cracks, each dark
   * with a pale seam. `glow` 0 … 1 is how fresh it is.
   */
  const airScorch = (
    /** @type {Pt} */ b,
    /** @type {number} */ R,
    /** @type {number} */ glow,
    /** @type {number} */ a,
    /** @type {Rnd} */ rnd,
    /** @type {number} */ cracks = 5,
  ) => {
    const [x, y] = feet(b);
    const outer = blob(x, y, R, 18, 0.12, rnd).map(
      ([px, py]) => /** @type {Pt} */ ([px, y + (py - y) * 0.6]),
    );
    let s = poly(outer, AIR.scorch, 0.55 * a);
    s += poly(
      blob(x, y, R * 0.55, 14, 0.14, rnd).map(
        ([px, py]) => /** @type {Pt} */ ([px, y + (py - y) * 0.6]),
      ),
      AIR.scorch,
      0.45 * a,
    );
    s += line([...outer, outer[0] ?? [x, y]], AIR.rim, u(0.8), (0.3 + 0.4 * glow) * a);
    for (let i = 0; i < cracks; i++) {
      const ang = (i / cracks) * TAU + rnd() * 0.5;
      /** @type {Pt} */
      const e = [x + Math.cos(ang) * R * 1.35, y + Math.sin(ang) * R * 0.8];
      const pts = jagged([x, y], e, u(2), rnd, 3);
      s +=
        line(pts, AIR.scorch, u(1.1), 0.8 * a) +
        line(pts, AIR.rim, u(0.5), (0.35 + 0.5 * glow) * a);
    }
    return s;
  };

  /** Gust streaks: long thin tapered slivers of pale air sweeping in direction `d` across `at`. */
  const gusts = (
    /** @type {Pt} */ at,
    /** @type {Pt} */ d,
    /** @type {number} */ n,
    /** @type {number} */ t,
    /** @type {Rnd} */ rnd,
    /** @type {number} */ a = 1,
  ) => {
    const nx = -d[1],
      ny = d[0];
    let s = "";
    for (let i = 0; i < n; i++) {
      const lat = (i / (n - 1) - 0.5) * u(40) + (rnd() - 0.5) * u(6);
      const len = u(26 + rnd() * 26);
      const w = u(1 + rnd() * 1.6);
      const shift = (t - 0.5) * u(50) + (rnd() - 0.5) * u(16);
      const cx = at[0] + nx * lat + d[0] * shift,
        cy = at[1] + ny * lat * 0.7 + d[1] * shift;
      /** @type {Pt} */
      const tail = [cx - d[0] * len, cy - d[1] * len];
      /** @type {Pt} */
      const tip = [cx + d[0] * len * 0.35, cy + d[1] * len * 0.35];
      s += poly(
        [tail, [cx + nx * w, cy + ny * w], tip, [cx - nx * w, cy - ny * w]],
        i % 3 ? AIR.gust : AIR.pale,
        (0.28 + rnd() * 0.22) * a,
      );
    }
    return s;
  };

  /** Dust kicked up at the feet: floor-coloured puffs. */
  const dust = (
    /** @type {Pt} */ b,
    /** @type {number} */ n,
    /** @type {number} */ t,
    /** @type {Rnd} */ rnd,
    /** @type {number} */ a = 1,
  ) => {
    const [x, y] = feet(b);
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = Math.PI * (0.1 + rnd() * 0.8);
      const r = u(6 + rnd() * 16) * t;
      const px = x + Math.cos(ang) * r,
        py = y + Math.sin(ang) * r * 0.5 - u(3) * t;
      s += disc(
        px,
        py,
        u(2 + rnd() * 2.5) * (0.6 + 0.4 * t),
        i % 2 ? AIR.dust : C.floorLight,
        0.5 * a * (1 - 0.5 * t),
      );
    }
    return s;
  };

  /** The crackling sphere: violet halo, pale body, white heart, arcs on its skin and two lashes out. */
  const orb = (/** @type {Pt} */ p, /** @type {number} */ r, /** @type {Rnd} */ rnd) => {
    let s = disc(p[0], p[1], r * 2.1, AIR.glow, 0.22) + disc(p[0], p[1], r * 1.35, AIR.glow, 0.4);
    s += disc(p[0], p[1], r, AIR.pale, 0.85) + disc(p[0], p[1], r * 0.5, AIR.core, 0.95);
    for (let i = 0; i < 4; i++) {
      const a0 = rnd() * TAU,
        a1 = a0 + 0.7 + rnd() * 0.5;
      /** @type {Pt} */
      const q0 = [p[0] + Math.cos(a0) * r * 0.95, p[1] + Math.sin(a0) * r * 0.95];
      /** @type {Pt} */
      const q1 = [p[0] + Math.cos(a1) * r * 0.95, p[1] + Math.sin(a1) * r * 0.95];
      s += line(jagged(q0, q1, u(1.6), rnd, 4), AIR.core, u(0.7), 0.9);
    }
    for (let i = 0; i < 2; i++) {
      const ang = rnd() * TAU;
      /** @type {Pt} */
      const q0 = [p[0] + Math.cos(ang) * r, p[1] + Math.sin(ang) * r];
      /** @type {Pt} */
      const q1 = [
        p[0] + Math.cos(ang) * (r + u(10 + rnd() * 8)),
        p[1] + Math.sin(ang) * (r + u(10 + rnd() * 8)),
      ];
      s += bolt(q0, q1, { jag: u(3), w: u(0.8), forks: 1, forkLen: 4, rnd, segs: 4 });
    }
    return s;
  };

  /** The hand fizzing with current: a pale glint and three tiny bolts off it. */
  const handFizz = (
    /** @type {Pt} */ h,
    /** @type {Rnd} */ rnd,
    /** @type {number} */ a = 1,
    /** @type {number} */ size = 1,
  ) => {
    let s =
      disc(h[0], h[1], u(5) * size, AIR.glow, 0.3 * a) +
      disc(h[0], h[1], u(2.2) * size, AIR.pale, 0.9 * a);
    s += disc(h[0], h[1], u(1) * size, AIR.core, 0.95 * a);
    for (let i = 0; i < 3; i++) {
      const ang = rnd() * TAU;
      const L = u(4 + rnd() * 4) * size;
      /** @type {Pt} */
      const e = [h[0] + Math.cos(ang) * L, h[1] + Math.sin(ang) * L];
      s += bolt(h, e, { jag: u(1.5), w: u(0.7), forks: 0, rnd, segs: 3, a });
    }
    return s;
  };

  /** Sickly-dim static clinging to a body: short dim zigzags over its lower half, drooping. */
  const staticCling = (
    /** @type {Pt} */ b,
    /** @type {Rnd} */ rnd,
    /** @type {number} */ a,
    /** @type {number} */ sag = 0,
  ) => {
    const r = u(BODY);
    let s = disc(b[0], b[1] + r * 0.3 * sag, r * 1.15, AIR.dim, 0.18 * a);
    for (let i = 0; i < 7; i++) {
      const ang = Math.PI * (0.05 + rnd() * 0.9) * (sag ? 1 : 2) + (sag ? 0 : -Math.PI);
      const rr = r * (0.5 + rnd() * 0.6);
      /** @type {Pt} */
      const p = [b[0] + Math.cos(ang) * rr, b[1] + Math.sin(ang) * rr * 0.8];
      /** @type {Pt} */
      const q = [p[0] + (rnd() - 0.5) * u(5), p[1] + u(3 + 5 * sag + rnd() * 3)];
      s += line(jagged(p, q, u(1.4), rnd, 3), AIR.dim, u(0.9), 0.85 * a);
    }
    return s;
  };

  /** Cracked glass over a body: light cracks from a chest point, with two partial rings linking them. */
  const crackedGlass = (/** @type {Pt} */ b, /** @type {Rnd} */ rnd, /** @type {number} */ a) => {
    const r = u(BODY);
    /** @type {Pt} */
    const o = [b[0] + u(2), b[1] - u(3)];
    let s = disc(o[0], o[1], u(2), AIR.core, 0.9 * a);
    /** @type {Pt[]} */
    const ends = [];
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * TAU + rnd() * 0.5;
      const L = r * (0.75 + rnd() * 0.5);
      /** @type {Pt} */
      const mid = [
        o[0] + Math.cos(ang) * L * 0.5 + (rnd() - 0.5) * u(3),
        o[1] + Math.sin(ang) * L * 0.5 + (rnd() - 0.5) * u(3),
      ];
      /** @type {Pt} */
      const e = [o[0] + Math.cos(ang) * L, o[1] + Math.sin(ang) * L];
      ends.push(mid);
      s +=
        line([o, mid, e], AIR.pale, u(0.9), 0.9 * a) + line([o, mid, e], AIR.glow, u(2), 0.25 * a);
    }
    for (let i = 0; i < 5; i++) {
      const p = ends[i] ?? o,
        q = ends[i + 1] ?? o;
      s += line(
        [
          p,
          [(p[0] + q[0]) / 2 + (rnd() - 0.5) * u(2), (p[1] + q[1]) / 2 + (rnd() - 0.5) * u(2)],
          q,
        ],
        AIR.pale,
        u(0.6),
        0.6 * a,
      );
    }
    return s;
  };

  /** The javelin of light: a straight shaft, `len` px long, ending at `tip`, with current rippling along it. */
  const javelin = (
    /** @type {Pt} */ tip,
    /** @type {Pt} */ d,
    /** @type {number} */ len,
    /** @type {Rnd} */ rnd,
    /** @type {number} */ a = 1,
  ) => {
    /** @type {Pt} */
    const tail = [tip[0] - d[0] * len, tip[1] - d[1] * len];
    const nx = -d[1],
      ny = d[0];
    let s =
      line([tail, tip], AIR.glow, u(4.5), 0.3 * a) + line([tail, tip], AIR.pale, u(2.2), 0.8 * a);
    s += line([tail, tip], AIR.core, u(0.9), 0.95 * a);
    s += poly(
      [
        [tip[0] + d[0] * u(5), tip[1] + d[1] * u(5)],
        [tip[0] + nx * u(2), tip[1] + ny * u(2)],
        [tip[0] - nx * u(2), tip[1] - ny * u(2)],
      ],
      AIR.core,
      0.95 * a,
    );
    const ripple = jagged(
      [tail[0] + nx * u(2), tail[1] + ny * u(2)],
      [tip[0] + nx * u(2), tip[1] + ny * u(2)],
      u(2.2),
      rnd,
      10,
    );
    s += line(ripple, AIR.pale, u(0.6), 0.85 * a);
    return s;
  };

  /** A spent bolt's mark on a body: a brief pale afterglow on the chest. */
  const chestGlow = (/** @type {Pt} */ b, /** @type {number} */ a) =>
    disc(b[0], b[1] - u(4), u(7), AIR.glow, 0.3 * a) +
    disc(b[0], b[1] - u(4), u(3.5), AIR.pale, 0.6 * a);

  /** The blinding flare: the family's brightest and smallest frame, a white disc at the head with radiating rays. */
  const flare = (
    /** @type {Pt} */ b,
    /** @type {number} */ k,
    /** @type {Rnd} */ rnd,
    /** @type {boolean} */ still = false,
  ) => {
    const [x, y] = head(b);
    const R = u(BODY) * (still ? 0.8 : 1);
    let s =
      disc(x, y, R * 1.9 * k, AIR.glow, 0.25) +
      disc(x, y, R * 1.25 * k, AIR.pale, still ? 0.55 : 0.8 * k);
    s += disc(x, y, R * 0.7 * k, AIR.core, still ? 0.7 : 0.97);
    if (still) return s + disc(x, y, R * 2.6, AIR.glow, 0.12);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * TAU + rnd() * 0.2;
      const L = R * (2 + rnd() * 1.6) * k;
      s += line(
        [
          [x + Math.cos(ang) * R * 0.9 * k, y + Math.sin(ang) * R * 0.9 * k],
          [x + Math.cos(ang) * L, y + Math.sin(ang) * L],
        ],
        i % 2 ? AIR.pale : AIR.core,
        u(i % 2 ? 0.8 : 1.3),
        0.9 * k,
      );
    }
    return s;
  };

  /** Sparks trailing a shot: dots thinning back from `p` against direction `d`. */
  const sparkTail = (
    /** @type {Pt} */ p,
    /** @type {Pt} */ d,
    /** @type {number} */ len,
    /** @type {Rnd} */ rnd,
  ) => {
    let s = "";
    for (let i = 0; i < 9; i++) {
      const t = rnd();
      const lat = (rnd() - 0.5) * u(5) * t;
      s += disc(
        p[0] - d[0] * len * t - d[1] * lat,
        p[1] - d[1] * len * t + d[0] * lat,
        u(0.7 + (1 - t) * 0.8),
        t < 0.4 ? AIR.core : AIR.pale,
        0.9 - 0.7 * t,
      );
    }
    return s;
  };

  // ---- the scene -----------------------------------------------------------------

  /**
   * One panel's scene: ground art, then bodies, then air art, so nothing in
   * the ground pass covers a body and only particle-sized things cross one.
   * @param {{ ground?: string, air?: string, casterAt: Pt, foes: Pt[], seed: number, down?: Pt[] }} o
   */
  const scene = (o) => {
    let s = o.ground ?? "";
    s += body(o.casterAt[0], o.casterAt[1], S, C.friend, BODY);
    for (const t of o.foes) s += body(t[0], t[1], S, C.foe, BODY);
    for (const d of o.down ?? []) {
      // The knocked-down foe: the renderer lays the figure flat; here a flattened ring where it fell.
      s += `<ellipse cx="${f(d[0])}" cy="${f(d[1] + u(6))}" rx="${f(u(BODY) * 1.25)}" ry="${f(u(BODY) * 0.55)}" fill="${C.body}" fill-opacity="0.95" stroke="${C.foe}" stroke-width="${f(u(2))}"/>`;
    }
    s += o.air ?? "";
    return s;
  };

  return {
    u,
    BODY,
    HEAD,
    TAU,
    HAMMER_R,
    AIR,
    TRAIN,
    HALL,
    along,
    dir,
    hand,
    head,
    sky,
    feet,
    jagged,
    bolt,
    skyBolt,
    chestFlash,
    sparks,
    crackle,
    sparkRing,
    airScorch,
    gusts,
    dust,
    orb,
    handFizz,
    staticCling,
    crackedGlass,
    javelin,
    chestGlow,
    flare,
    sparkTail,
    scene,
  };
};
