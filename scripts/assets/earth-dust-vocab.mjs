// The Earth dust vocabulary: Earth Prayers board C (#5982, the Dervish's
// seven flash enchantments and Mystic Sandstorm). It stacks on the worn
// Earth marks (`earth-status-vocab.mjs`, and through it the whole Earth kit)
// and takes the sand pair, the scythe and the release from Scythe Mastery
// (`steel-release-vocab.mjs`), all unchanged. It adds:
//
// - the hem: the sand crusted on the hem of the robe, five lobes on the
//   south arc of the body. The one mark all seven share, and the only one
//   drawn once however many are worn.
// - the signs: cracks, grains adrift, barbs, ghosts, strands, scales, and
//   the crust gone black. Each has its own place, so they stack.
// - the cast ring: one closed ring of grains from her feet to the reach.
// - the landings: the slap, the thrown barbs, the grains at the eyes.
// - the end: the hem crumbling, a piece of it flying to a foe, and what the
//   piece does there: a split plate, a band on the face, barbs in the ground.
//
// No new hex: the scythe's grain and shade, Earth's edge, rim, obsidian and
// glass. No ochre, no granite, no puff; those stay the Elementalist's.

import { earthStatusVocab } from "./earth-status-vocab.mjs";
import { disc, line, poly } from "./skill-signature-study-lib.mjs";
import { steelReleaseVocab } from "./steel-release-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {"cracks" | "adrift" | "barbs" | "ghosts" | "strands" | "scales" | "black"} Sign */

/** The seven, sorted by status id as `worn` is, and each one's sign. */
export const DUST = /** @type {Array<[string, Sign]>} */ ([
  ["armor-of-sanctity", "scales"],
  ["aura-of-thorns", "barbs"],
  ["dust-cloak", "adrift"],
  ["ebon-dust-aura", "black"],
  ["mirage-cloak", "ghosts"],
  ["staggering-force", "cracks"],
  ["veil-of-thorns", "strands"],
]);

/** The two reaches of the cast ring, u: `AREA_NEARBY` and `AREA_ADJACENT`. */
export const NEARBY = 81;
export const ADJACENT = 40;

export const earthDustVocab = (/** @type {number} */ S) => {
  const E = earthStatusVocab(S);
  const { SAND, scythe, release } = steelReleaseVocab(S);
  const { u, BODY, TAU, EARTH } = E;
  const R = u(BODY);
  const on = (/** @type {Pt} */ c, /** @type {number} */ r, /** @type {number} */ a) =>
    /** @type {Pt} */ ([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]);
  const mix = (/** @type {Pt} */ a, /** @type {Pt} */ b, /** @type {number} */ k) =>
    /** @type {Pt} */ ([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
  const angTo = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.atan2(b[1] - a[1], b[0] - a[0]);

  /** The crust's two coats: sand, and Ebon Dust Aura's black. */
  const COAT = {
    sand: { face: SAND.grain, dark: SAND.shade, lit: EARTH.rim, edge: EARTH.edge },
    black: {
      face: EARTH.glass,
      dark: EARTH.obsidian,
      lit: EARTH.violetGlint,
      edge: EARTH.violetGlint,
    },
  };
  const coat = (/** @type {boolean | undefined} */ black) => (black ? COAT.black : COAT.sand);

  // ---- the hem ---------------------------------------------------------------------------

  /** The hem's arc, TAU, its lobes, and its inner edge as a share of r. */
  const HEM_FROM = 0.06;
  const HEM_TO = 0.44;
  const LOBES = 5;
  const HEM_IN = 0.68;
  const lobeAt = (/** @type {number} */ i) =>
    (HEM_FROM + ((i + 0.5) / LOBES) * (HEM_TO - HEM_FROM)) * TAU;

  /**
   * One lump of the crust at `p`, long side `w` along `ang`, `h` across:
   * Earth's dark edge (the violet glint on the black coat, which lies on a
   * dark body), the face, the shaded underside, two flecks.
   * @param {Pt} p @param {number} ang @param {number} w @param {number} h @param {Rnd} rnd
   * @param {{ a?: number, black?: boolean }} [o]
   */
  const lump = (p, ang, w, h, rnd, o = {}) => {
    const c = coat(o.black),
      a = o.a ?? 1;
    const ca = Math.cos(ang),
      sa = Math.sin(ang);
    const q = (/** @type {number} */ x, /** @type {number} */ y) =>
      /** @type {Pt} */ ([p[0] + ca * x - sa * y, p[1] + sa * x + ca * y]);
    const pts = Array.from({ length: 9 }, (_, i) => {
      const t = (i / 9) * TAU;
      const j = 0.9 + rnd() * 0.2;
      return q(Math.cos(t) * w * j, Math.sin(t) * h * j);
    });
    return (
      poly(pts, c.face, a, `stroke="${c.edge}" stroke-width="${String(u(0.7))}"`) +
      line([q(-w * 0.55, h * 0.5), q(0, h * 0.68), q(w * 0.55, h * 0.5)], c.dark, u(0.9), a) +
      disc(...q(-w * 0.3, -h * 0.3), u(0.45), c.lit, a) +
      disc(...q(w * 0.3, -h * 0.05), u(0.4), c.dark, a)
    );
  };

  /**
   * The hem, `k` of it formed (the lobes grow, the middle one first).
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, k?: number, black?: boolean, r?: number }} [o]
   */
  const hem = (b, rnd, o = {}) => {
    let s = "";
    for (const i of [0, 4, 1, 3, 2]) {
      const g = Math.min(1, Math.max(0, (o.k ?? 1) * 1.6 - Math.abs(i - 2) * 0.3));
      if (g === 0) continue;
      const ang = lobeAt(i);
      s += lump(on(b, R * 0.85, ang), ang - Math.PI / 2, u(3.3) * g, u(2.35) * g, rnd, o);
    }
    return s;
  };

  // ---- the signs -------------------------------------------------------------------------

  /** One barb from `p` out along `ang`, `len` u: a dark-edged sand thorn with a shaded side. @param {Pt} p @param {number} ang @param {number} len */
  const barb = (p, ang, len, a = 1, w = 1.3) => {
    const tip = on(p, u(len), ang);
    const l = on(p, u(w), ang - Math.PI / 2),
      r = on(p, u(w), ang + Math.PI / 2);
    return (
      poly([l, tip, r], SAND.grain, a, `stroke="${EARTH.edge}" stroke-width="${String(u(0.6))}"`) +
      line([mix(l, r, 0.75), tip], SAND.shade, u(0.6), a)
    );
  };

  /** Staggering Force: a dark crack across each lobe. @param {Pt} b */
  const cracks = (b, a = 1) =>
    Array.from({ length: LOBES }, (_, i) => {
      const t = lobeAt(i);
      return line(
        [
          on(b, R * 0.66, t - 0.08),
          on(b, R * 0.8, t + 0.07),
          on(b, R * 0.89, t - 0.05),
          on(b, R * 1.02, t + 0.05),
        ],
        EARTH.crack,
        u(1.1),
        a,
      );
    }).join("");

  /** Dust Cloak: loose grains adrift over the robe, turned by `phase`. @param {Pt} b @param {Rnd} rnd */
  const adrift = (b, rnd, phase = 0, a = 1) =>
    Array.from({ length: 13 }, (_, i) => {
      const p = on(b, R * (0.35 + rnd() * 0.3), (i / 13 + phase) * TAU);
      return (
        disc(p[0] + u(0.3), p[1] + u(0.4), u(0.85), EARTH.edge, a * 0.7) +
        disc(p[0], p[1], u(0.8), SAND.grain, a)
      );
    }).join("");

  /** Aura of Thorns: six barbs standing out of the hem, r+2 to r+6 at the tip. @param {Pt} b */
  const barbs = (b, a = 1) =>
    Array.from({ length: 6 }, (_, i) => {
      const t = (HEM_FROM + (i / 5) * (HEM_TO - HEM_FROM)) * TAU;
      return barb(on(b, R * 0.98, t), t, i % 2 === 0 ? 4 : 6, a);
    }).join("");

  /** Mirage Cloak: two pale copies of the hem, 6 u to either side, under the body and over the brass ring. @param {Pt} b */
  const ghosts = (b, a = 1) =>
    [-6, 6]
      .map((x) => {
        const c = /** @type {Pt} */ ([b[0] + u(x), b[1]]);
        const arc = (/** @type {number} */ r) =>
          Array.from({ length: 15 }, (_, i) =>
            on(c, r, (HEM_FROM - 0.06 + (i / 14) * (HEM_TO - HEM_FROM + 0.12)) * TAU),
          );
        return (
          poly([...arc(R), ...arc(R * HEM_IN).reverse()], EARTH.rim, 0.6 * a) +
          line(arc(R), EARTH.edge, u(0.9), 0.7 * a)
        );
      })
      .join("");

  /** Veil of Thorns: two thin strands crossing up each flank, inside the rim. @param {Pt} b */
  const strands = (b, a = 1) => {
    let s = "";
    for (const side of [1, -1]) {
      for (const ph of [0, Math.PI]) {
        const pts = Array.from({ length: 17 }, (_, i) => {
          const k = i / 16;
          const t = Math.PI / 2 - side * (Math.PI / 2 - 0.25 + k * 1.35);
          return on(b, R * (0.8 + 0.11 * Math.sin(k * Math.PI * 3 + ph)), t);
        });
        s += line(pts, EARTH.edge, u(1.5), a) + line(pts, SAND.grain, u(0.8), a);
        for (const i of [3, 8, 13]) {
          const p = pts[i] ?? b;
          s += line([p, on(p, u(1.9), angTo(b, p) + side * 0.6)], SAND.grain, u(0.7), a);
        }
      }
    }
    return s;
  };

  /** Armor of Sanctity: smooth scales laid along the hem and one lit line on its top edge. @param {Pt} b */
  const scales = (b, a = 1) => {
    let s = "";
    for (let i = 0; i < 7; i++) {
      const t = (HEM_FROM + ((i + 0.5) / 7) * (HEM_TO - HEM_FROM)) * TAU;
      const half = ((HEM_TO - HEM_FROM) / 7) * TAU * 0.56;
      const pts = [
        on(b, R * 0.7, t - half),
        on(b, R * 0.7, t + half),
        on(b, R * 0.9, t + half),
        on(b, R * 1.03, t),
        on(b, R * 0.9, t - half),
      ];
      s += poly(pts, SAND.grain, a, `stroke="${EARTH.edge}" stroke-width="${String(u(0.6))}"`);
    }
    const top = Array.from({ length: 15 }, (_, i) =>
      on(b, R * 0.69, (HEM_FROM + (i / 14) * (HEM_TO - HEM_FROM)) * TAU),
    );
    return s + line(top, EARTH.rim, u(1.1), a);
  };

  /**
   * What a body wearing `signs` shows: one hem, black if Ebon Dust Aura is
   * worn, and each other sign in its own place.
   * @param {Pt} b @param {Sign[]} signs @param {Rnd} rnd @param {{ k?: number, a?: number }} [o]
   */
  const worn = (b, signs, rnd, o = {}) => {
    const has = (/** @type {Sign} */ s) => signs.includes(s);
    const a = (o.a ?? 1) * (o.k ?? 1);
    let over = hem(b, rnd, { ...o, black: has("black") });
    if (has("scales")) over += scales(b, a);
    if (has("cracks")) over += cracks(b, a);
    if (has("strands")) over += strands(b, a);
    if (has("adrift")) over += adrift(b, rnd, 0, a);
    return { under: (has("ghosts") ? ghosts(b, a) : "") + (has("barbs") ? barbs(b, a) : ""), over };
  };

  // ---- the cast --------------------------------------------------------------------------

  /**
   * The cast ring at `t` 0..1 of its way from her feet to `reach` u: one
   * closed ring of grains on a shade line, short tails pointing home while
   * it travels. @param {Pt} c @param {number} reach @param {number} t @param {Rnd} rnd
   * @param {{ black?: boolean, a?: number }} [o]
   */
  const castRing = (c, reach, t, rnd, o = {}) => {
    const { face, dark, lit } = coat(o.black);
    const a = o.a ?? 1;
    const r = u(BODY + (reach - BODY) * t);
    const n = Math.round((TAU * r) / u(3.4));
    let s = E.ring(c, r, EARTH.edge, u(2.6), 0.35 * a) + E.ring(c, r, dark, u(1.5), 0.8 * a);
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.02;
      const q = r + u((rnd() - 0.5) * 3.4);
      if (t < 1 && i % 2 === 0)
        s += line([on(c, q - u(5), ang), on(c, q, ang)], dark, u(0.7), 0.7 * a);
      s += disc(...on(c, q, ang), u(0.75 + rnd() * 0.45), o.black && i % 4 === 0 ? lit : face, a);
    }
    return s;
  };

  /** The sand slap on `t` from `c`: a flat splash on the near rim, grains thrown on past it. @param {Pt} t @param {Pt} c @param {Rnd} rnd */
  const slap = (t, c, rnd, a = 1) => {
    const ang = angTo(t, c);
    let s = "";
    for (const d of [-0.5, 0.5, 0])
      s += lump(on(t, R * 0.86, ang + d), ang + d - Math.PI / 2, u(3.4), u(2), rnd, { a });
    for (let i = 0; i < 12; i++) {
      const g = on(t, R * (0.75 + rnd() * 0.75), ang + (rnd() - 0.5) * 2.4);
      s += disc(g[0] + u(0.3), g[1] + u(0.4), u(0.9), SAND.shade, a * 0.8);
      s += disc(g[0], g[1], u(0.8), SAND.grain, a);
    }
    return s;
  };

  /** Three thorns struck into `t` from `c`, their points in the body. @param {Pt} t @param {Pt} c */
  const stuck = (t, c, a = 1) => {
    const ang = angTo(t, c);
    return [-0.55, 0, 0.55]
      .map((d) => barb(on(t, R * 1.3, ang + d), ang + d + Math.PI, 8, a, 1.4))
      .join("");
  };

  /** Black grains at the eyes of `t` facing `v`; `lift` 0..1 carries them up and off (her cure). @param {Pt} t @param {Pt} v @param {Rnd} rnd */
  const eyes = (t, v, rnd, lift = 0) => {
    const ang = Math.atan2(v[1], v[0]);
    let s = "";
    for (let i = 0; i < 12; i++) {
      const p = on(t, R * (0.5 + rnd() * 0.3), ang + ((i % 6) / 5 - 0.5) * 1.5);
      const x = p[0] + v[0] * u(7) * lift * (0.6 + rnd()),
        y = p[1] - u(16) * lift * (1 - lift) * 2 + u(12) * lift * lift * (0.5 + rnd());
      s += disc(x, y, u(1.35), EARTH.violetGlint, 0.55 * (1 - lift * 0.5));
      s += disc(x, y, u(1.05), EARTH.obsidian, 1 - lift * 0.4);
    }
    return s;
  };

  // ---- the end ---------------------------------------------------------------------------

  /** The hem coming off at `t` 0..1 of 600 ms: the lumps drop from the rim to the ground and shrink. @param {Pt} b @param {Rnd} rnd @param {number} t @param {{ black?: boolean }} [o] */
  const crumbled = (b, rnd, t, o = {}) =>
    Array.from({ length: LOBES }, (_, i) => {
      const ang = lobeAt(i);
      const p = on(b, R * (0.85 + 0.45 * t), ang);
      const g = 1 - 0.55 * t;
      const at = /** @type {Pt} */ ([p[0], p[1] + u(3) * t * t]);
      let s = lump(at, ang + t * 1.4, u(3) * g, u(2.2) * g, rnd, { ...o, a: 1 - 0.5 * t * t });
      for (let j = 0; j < 3; j++) {
        const q = on(at, u(2 + rnd() * 4) * t, rnd() * TAU);
        s += disc(q[0], q[1], u(0.7), coat(o.black).face, 0.9 * (1 - 0.5 * t));
      }
      return s;
    }).join("");

  /** One piece of the hem on its straight way from `c` to foe `t`, `k` 0..1, over a shade tail. @param {Pt} c @param {Pt} t @param {number} k @param {Rnd} rnd */
  const piece = (c, t, k, rnd) => {
    const ang = angTo(c, t);
    const from = on(c, R, ang),
      to = on(t, R, ang + Math.PI);
    const p = mix(from, to, k);
    const back = mix(from, to, Math.max(0, k - 0.45));
    let s = line([back, p], SAND.shade, u(2.4), 0.6) + line([back, p], SAND.grain, u(0.9), 0.8);
    for (let i = 0; i < 4; i++)
      s += disc(...on(mix(back, p, rnd()), u(2.4) * rnd(), rnd() * TAU), u(0.7), SAND.grain, 0.9);
    return s + lump(p, ang, u(3.6), u(2.6), rnd);
  };

  /** Cracked Armor: the piece split in two on the chest of `t`, facing `v`. @param {Pt} t @param {Pt} v @param {Rnd} rnd */
  const split = (t, v, rnd, a = 1) => {
    const ang = Math.atan2(v[1], v[0]);
    const m = on(t, R * 0.42, ang);
    const side = ang + Math.PI / 2;
    let s = "";
    for (const d of [-1, 1])
      s += lump(on(m, u(3.7) * d, side), side + 0.5 * d, u(3.2), u(3.4), rnd, { a });
    const z = (/** @type {number} */ x, /** @type {number} */ y) =>
      on(on(m, u(x), ang), u(y), side);
    return s + line([z(-6, 0.8), z(-2, -0.9), z(1.5, 0.9), z(6, -0.6)], EARTH.crack, u(1.7), a);
  };

  /** Blind: a band of sand across the face of `t`, facing `v`. @param {Pt} t @param {Pt} v @param {Rnd} rnd */
  const faceBand = (t, v, rnd, a = 1) => {
    const ang = Math.atan2(v[1], v[0]);
    const arc = (/** @type {number} */ r) =>
      Array.from({ length: 11 }, (_, i) => on(t, R * r, ang + (i / 10 - 0.5) * 1.9));
    let s = poly(
      [...arc(0.84), ...arc(0.5).reverse()],
      SAND.grain,
      a,
      `stroke="${EARTH.edge}" stroke-width="${String(u(0.7))}"`,
    );
    s += line(arc(0.56), SAND.shade, u(1), a);
    for (let i = 0; i < 7; i++)
      s += disc(
        ...on(t, R * (0.6 + rnd() * 0.18), ang + (rnd() - 0.5) * 1.5),
        u(0.5),
        SAND.shade,
        a,
      );
    return s;
  };

  /** Crippled: three barbs standing in the ground at the feet of `t`. @param {Pt} t */
  const snare = (t, a = 1) =>
    [0.13, 0.25, 0.37]
      .map((k, i) => {
        const p = on(t, R + u(2.5), k * TAU);
        const foot = /** @type {Pt} */ ([p[0], p[1] + u(2)]);
        return (
          disc(foot[0], foot[1], u(2.2), EARTH.edge, 0.45 * a) +
          barb(foot, -Math.PI / 2 + (i - 1) * -0.35, 8.5, a, 1.6)
        );
      })
      .join("");

  return {
    ...E,
    SAND,
    scythe,
    release,
    on,
    LOBES,
    lump,
    hem,
    barb,
    cracks,
    adrift,
    barbs,
    ghosts,
    strands,
    scales,
    worn,
    castRing,
    slap,
    stuck,
    eyes,
    crumbled,
    piece,
    split,
    faceBand,
    snare,
  };
};
