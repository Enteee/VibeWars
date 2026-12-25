// The Water cold vocabulary: Wind Prayers board I (#5999, the three colds a
// Dervish wears, her three cold spells, what a spell spends, and Water's
// heals). It stacks on board H (`water-wind-vocab.mjs`: the collar, the
// signs, the ribbon, the scythe, the release and the brass ring) and takes
// the strip from Scythe Mastery (`steel-release-vocab.mjs`), all unchanged.
// It adds:
//
// - the cold signs: what each of the three does to the collar itself, so they
//   stack with every sign of H's.
// - the cold ring: a cast's reach, H's closed ring with ice standing on it.
// - the landings: the steal, the shards, the split, the numbed brow, the cuff.
// - the waterline: the family's heal, meltwater filling a body from the feet.
//
// No new hex: Water's own palette. The shard stays borrowed ice, and only
// where a hit deals cold.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelReleaseVocab } from "./steel-release-vocab.mjs";
import { waterWindVocab } from "./water-wind-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {"fangs" | "icicles" | "rents"} Cold */

/** The three worn colds, sorted by status id as `worn` is, and each one's sign. */
export const COLDS = /** @type {Array<[string, Cold]>} */ ([
  ["grenths-aura", "fangs"],
  ["grenths-fingers", "icicles"],
  ["rending-aura", "rents"],
]);

/** The reach of the nearby bursts, u: `AREA_NEARBY`. */
export const NEARBY = 81;

export const waterColdVocab = (/** @type {number} */ S) => {
  const V = waterWindVocab(S);
  const { strip } = steelReleaseVocab(S);
  const { u, BODY, TAU, WATER, on, lick, shard, mist, ripple, hand } = V;
  const R = u(BODY);
  const angTo = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  const mix = (/** @type {Pt} */ a, /** @type {Pt} */ b, /** @type {number} */ k) =>
    /** @type {Pt} */ ([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);

  /** One icicle from `p` along `ang`, `len` u: white with a teal shaded side, or dark with a pale edge. @param {Pt} p @param {number} ang @param {number} len @param {number} w @param {boolean} [dark] */
  const icicle = (p, ang, len, w, a = 1, dark = false) => {
    const l = on(p, u(w / 2), ang - Math.PI / 2),
      r = on(p, u(w / 2), ang + Math.PI / 2),
      tip = on(p, u(len), ang);
    return (
      poly(
        [l, r, tip],
        dark ? WATER.deep : WATER.core,
        a,
        `stroke="${dark ? WATER.rim : WATER.deep}" stroke-width="${f(u(0.6))}" stroke-linejoin="round"`,
      ) + (dark ? "" : line([mix(p, r, 0.6), tip], WATER.teal, u(0.8), a))
    );
  };

  // ---- the cold signs ----------------------------------------------------------------------

  /** Grenth's Aura: five dark fangs hanging inward off the collar. @param {Pt} b */
  const fangs = (b, a = 1) =>
    [0.61, 0.68, 0.75, 0.82, 0.89]
      .map((t, i) =>
        icicle(on(b, R * 0.76, t * TAU), t * TAU + Math.PI, i % 2 === 0 ? 6 : 4.4, 3, a, true),
      )
      .join("");

  /** Grenth's Fingers: two long icicles hanging straight down off each end of the collar. @param {Pt} b */
  const icicles = (b, a = 1) =>
    [-1, 1]
      .map(
        (d) =>
          icicle([b[0] + d * R * 0.78, b[1] - R * 0.3], Math.PI / 2, 9.5, 3, a) +
          icicle([b[0] + d * R * 0.54, b[1] - R * 0.36], Math.PI / 2, 6.5, 2.6, a),
      )
      .join("");

  /** Rending Aura: the collar cut through in two places, dark gashes with a lit lip. @param {Pt} b */
  const rents = (b, a = 1) =>
    [0.665, 0.815]
      .map((t) => {
        const p = on(b, R * 0.62, t * TAU - 0.1),
          q = on(b, R * 1.04, t * TAU + 0.14);
        const lip = (/** @type {Pt} */ c) => /** @type {Pt} */ ([c[0] - u(1.5), c[1]]);
        return line([p, q], WATER.deep, u(2.6), a) + line([lip(p), lip(q)], WATER.core, u(0.8), a);
      })
      .join("");

  /**
   * What a body wearing `colds` and H's `signs` shows: H's marks on one
   * collar, and what each cold does to that collar over them.
   * @param {Pt} b @param {Cold[]} colds @param {Rnd} rnd
   * @param {Parameters<typeof V.worn>[3] & { signs?: import("./water-wind-vocab.mjs").Sign[] }} [o]
   */
  const chilled = (b, colds, rnd, o = {}) => {
    const { signs = [], ...rest } = o;
    const a = o.a ?? 1;
    const h = V.worn(b, signs, rnd, rest);
    let over = h.over;
    if (colds.length > 0 && !signs.some((s) => s !== "coin")) over += V.collar(b, { a, k: o.k });
    if (colds.includes("rents")) over += rents(b, a);
    if (colds.includes("fangs")) over += fangs(b, a);
    if (colds.includes("icicles")) over += icicles(b, a);
    return { under: h.under, over };
  };

  // ---- the cast ----------------------------------------------------------------------------

  /**
   * A cold cast's closed ring at `t` 0..1 of its way from her rim to `reach`
   * u: mist on a teal line, ice standing on it pointing out. `dark` is
   * Grenth's Aura, which steals and deals no cold: fangs pointing home.
   * @param {Pt} c @param {number} reach @param {number} t @param {Rnd} rnd
   * @param {{ dark?: boolean, a?: number }} [o]
   */
  const coldRing = (c, reach, t, rnd, o = {}) => {
    const a = o.a ?? 1;
    const r = u(BODY + (reach - BODY) * t);
    const hoop = (/** @type {string} */ col, /** @type {number} */ w, /** @type {number} */ k) =>
      `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="none" stroke="${col}" stroke-width="${f(u(w))}" stroke-opacity="${f(k * a)}"/>`;
    let s = hoop(WATER.teal, 2.6, 0.85) + hoop(o.dark ? WATER.rim : WATER.mist, 1.4, 1);
    const n = o.dark ? 12 : Math.round(reach / 5);
    for (let i = 0; i < n; i++) {
      const ang = ((i + rnd() * 0.3) / n) * TAU;
      s += o.dark
        ? icicle(on(c, r, ang), ang + Math.PI, 7, 3.4, a, true)
        : shard(on(c, r - u(2), ang), u(i % 2 === 0 ? 9 : 6), u(4), ang, a, false);
    }
    return s;
  };

  /** Mystic Twister at `t` 0..1 of its way to 81 u: three long arms of mist wound round her, ice carried in them. @param {Pt} c @param {number} t @param {Rnd} rnd */
  const twister = (c, t, rnd, a = 1) => {
    let s = "";
    for (let i = 0; i < 3; i++) {
      const a0 = (i / 3) * TAU + t * 1.2;
      const at = (/** @type {number} */ k) =>
        on(c, u(BODY * 1.25 + (NEARBY - BODY * 1.25) * t * k), a0 + k * 3.1);
      const spine = Array.from({ length: 25 }, (_, j) => at(j / 24));
      // The mist is lost on a cream floor: the teal line down each arm is what shows there.
      s += lick(spine, 11, a, 0.2) + line(spine, WATER.teal, u(1.6), 0.9 * a);
      for (const k of [0.45, 0.66, 0.86])
        s += shard(at(k), u(8), u(4.4), a0 + k * 3.1 + 1.5 + rnd() * 0.3, a);
    }
    return s;
  };

  /** Winds of Disenchantment with nothing to spend: one low puff at her feet, a teal curl under each part for the pale floors, and no ring. @param {Pt} b @param {Rnd} rnd */
  const fizzle = (b, rnd, a = 1) =>
    [-0.7, 0, 0.7]
      .map((d) => {
        const c = /** @type {Pt} */ ([b[0] + R * d, b[1] + R * 1.05]);
        const curl = Array.from({ length: 9 }, (_, i) => on(c, u(3.6), (0.02 + 0.055 * i) * TAU));
        return mist(c, u(5), 0.7 * a, rnd) + line(curl, WATER.teal, u(1.4), 0.9 * a);
      })
      .join("");

  // ---- the landings ------------------------------------------------------------------------

  /** Grenth's Aura's steal: a dark thread in a pale edge from foe `t` to her at `c`, thin at the foe, `k` of it home, and a dark bite in the foe's near rim. @param {Pt} t @param {Pt} c @param {number} [k] */
  const steal = (t, c, k = 1, a = 1) => {
    const d = angTo(t, c);
    const from = on(t, R * 0.8, d),
      to = on(c, R * 0.95, d + Math.PI);
    const pts = Array.from({ length: 13 }, (_, i) => {
      const q = (i / 12) * k;
      return on(mix(from, to, q), u(3) * Math.sin(Math.PI * q * 2), d + Math.PI / 2);
    });
    const head = pts[12] ?? to;
    return (
      line(pts, WATER.rim, u(3), a) +
      line(pts, WATER.deep, u(1.7), a) +
      icicle(on(t, R * 1.02, d), d + Math.PI, 9, 6, a, true) +
      disc(head[0], head[1], u(3.1), WATER.rim, a) +
      disc(head[0], head[1], u(2.3), WATER.deep, a)
    );
  };

  /** Rending Aura's end on `t` from `c`: the near rim split, two gashes with lit lips. @param {Pt} t @param {Pt} c */
  const split = (t, c, a = 1) => {
    const d = angTo(t, c);
    return [-0.32, 0.32]
      .map((o) => {
        const pts = [
          on(t, R * 1.08, d + o),
          on(t, R * 0.78, d + o + 0.16),
          on(t, R * 0.52, d + o - 0.05),
        ];
        return line(pts, WATER.core, u(3.6), a) + line(pts, WATER.deep, u(2), a);
      })
      .join("");
  };

  /** Test of Faith on `t` from `c`: her palm's rime laid on the near rim, a fan of five shards driven in. @param {Pt} t @param {Pt} c @param {Rnd} rnd */
  const palm = (t, c, rnd, a = 1) => {
    const d = angTo(t, c);
    return (
      mist(on(t, R * 0.95, d), u(8), 0.9 * a, rnd) +
      [-0.7, -0.35, 0, 0.35, 0.7]
        .map((o) =>
          shard(on(t, R * 1.25, d + o * 0.8), u(o === 0 ? 14 : 10), u(5), d + Math.PI + o * 0.5, a),
        )
        .join("")
    );
  };

  /** Test of Faith on a bare foe: a cap of rime over the brow of `t`, three white strokes standing off it. @param {Pt} t */
  const numbed = (t, a = 1) => {
    const pts = Array.from({ length: 13 }, (_, i) =>
      on(t, R * 0.78, (0.61 + (0.28 * i) / 12) * TAU),
    );
    return (
      line(pts, WATER.teal, u(6), a) +
      line(pts, WATER.ice, u(4.4), a) +
      [0.66, 0.75, 0.84]
        .map((k) =>
          line([on(t, R * 0.9, k * TAU), on(t, R * 1.22, k * TAU)], WATER.core, u(1.3), a),
        )
        .join("")
    );
  };

  /** Signet of Pious Restraint on `t`: a cuff of rime shut round both ankles, a bar between them. @param {Pt} t */
  const cuff = (t, a = 1) => {
    const y = t[1] + R * 1.02;
    const ring = (/** @type {number} */ x, /** @type {string} */ col, /** @type {number} */ w) =>
      `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(u(4.6))}" ry="${f(u(3))}" fill="none" stroke="${col}" stroke-width="${f(u(w))}" stroke-opacity="${f(a)}"/>`;
    const l = t[0] - u(7),
      r = t[0] + u(7);
    const bar = /** @type {Pt[]} */ ([
      [l + u(4.6), y],
      [r - u(4.6), y],
    ]);
    return (
      ring(l, WATER.deep, 3.4) +
      ring(r, WATER.deep, 3.4) +
      line(bar, WATER.deep, u(3.4), a) +
      ring(l, WATER.ice, 1.9) +
      ring(r, WATER.ice, 1.9) +
      line(bar, WATER.ice, u(1.9), a)
    );
  };

  // ---- the heal ----------------------------------------------------------------------------

  /** Where the water stands at `k` 0..1 in a body: from the feet to a little over the chest. @param {Pt} b @param {number} k @param {number} top share of r above the middle at full */
  const level = (b, k, top) => b[1] + R * (0.95 - (0.95 + top) * k);

  /**
   * The waterline at `k` 0..1 of its rise: clear meltwater filling the body
   * from the feet, a white wave on top, and drops running up ahead of it. A
   * figure in play has no dark disc, so the water is teal under its pale and
   * the wave has a deep line under it: they carry it on a cream floor. It
   * always fills to the same line: how much was healed is never drawn.
   * `small` is Mystic Healing's on each ally, to the waist.
   * @param {Pt} b @param {number} k @param {Rnd} rnd @param {{ a?: number, small?: boolean }} [o]
   */
  const waterline = (b, k, rnd, o = {}) => {
    const a = o.a ?? 1;
    const y = level(b, k, o.small ? 0 : 0.35);
    const rr = R * 0.93;
    const dy = Math.max(-rr, Math.min(rr, y - b[1]));
    const half = Math.sqrt(rr * rr - dy * dy);
    const wave = Array.from({ length: 17 }, (_, i) => {
      const q = i / 16;
      return /** @type {Pt} */ ([
        b[0] - half + 2 * half * q,
        y + u(1.3) * Math.sin(q * TAU * 1.5) * Math.sin(Math.PI * q),
      ]);
    });
    const a0 = Math.asin(dy / rr);
    const bowl = Array.from({ length: 25 }, (_, i) =>
      on(b, rr, a0 + ((Math.PI - 2 * a0) * i) / 24),
    );
    let s =
      poly([...wave, ...bowl], WATER.teal, 0.7 * a) +
      poly([...wave, ...bowl], WATER.pale, 0.3 * a) +
      line(bowl, WATER.deep, u(1.4), 0.9 * a) +
      line(
        wave.map((p) => /** @type {Pt} */ ([p[0], p[1] + u(1)])),
        WATER.deep,
        u(3),
        a,
      ) +
      line(wave, WATER.core, u(1.9), a);
    for (let i = 0; i < (o.small ? 4 : 7); i++) {
      const x = b[0] + (rnd() - 0.5) * half * 1.5,
        dropY = y - u(3 + rnd() * 7),
        r = u(1.2 + rnd() * 0.8);
      s +=
        disc(x, dropY, r + u(0.6), WATER.deep, 0.9 * a) +
        disc(x, dropY, r, WATER.pale, a) +
        disc(x - r * 0.3, dropY - r * 0.3, r * 0.4, WATER.core, a);
    }
    return s;
  };

  /** The rime that melts into it, the heal's first 100 ms: a white crust round the feet, thinning. @param {Pt} b */
  const crust = (b, a = 1) => {
    const pts = Array.from({ length: 21 }, (_, i) =>
      on(b, R * 0.88, (0.03 + (0.44 * i) / 20) * TAU),
    );
    return (
      line(pts, WATER.teal, u(5.4), a) +
      line(pts, WATER.ice, u(4), a) +
      [0.08, 0.17, 0.25, 0.33, 0.42]
        .map((k) => icicle(on(b, R * 0.8, k * TAU), k * TAU + Math.PI, 4, 3, a))
        .join("")
    );
  };

  /** Mystic Healing's ripples at the feet, the same on her and on each ally it found. @param {Pt} b */
  const ripples = (b, a = 1) =>
    ripple([b[0], b[1] + R * 0.75], R * 1.7, a) + ripple([b[0], b[1] + R * 0.75], R * 1.3, 0.8 * a);

  /** Pious Restoration's hex washed off: a dark drop in a pale rim run down out of the body at `k` 0..1, a smear of water behind it. @param {Pt} b @param {number} k */
  const washed = (b, k, a = 1) => {
    const p = /** @type {Pt} */ ([b[0] + R * 0.55, b[1] + R * (0.5 + 1.15 * k)]);
    const back = /** @type {Pt} */ ([b[0] + R * 0.4, b[1] + R * 0.1]);
    return (
      line([back, mix(back, p, 0.5), p], WATER.pale, u(2.4), 0.8 * a) +
      disc(p[0], p[1], u(3.6), WATER.pale, a) +
      disc(p[0], p[1], u(2.6), WATER.deep, a)
    );
  };

  /** Dwayna's Touch: clear water run from her hand at `c` onto the near shoulder of `t`. @param {Pt} c @param {Pt} t @param {Rnd} rnd */
  const poured = (c, t, rnd, a = 1) => {
    const h = hand(c, t);
    const to = on(t, R * 0.8, angTo(t, c));
    const pts = Array.from({ length: 11 }, (_, i) => {
      const p = mix(h, to, i / 10);
      return /** @type {Pt} */ ([p[0], p[1] - u(3) * Math.sin((Math.PI * i) / 10)]);
    });
    let s =
      line(pts, WATER.teal, u(5.4), 0.9 * a) +
      line(pts, WATER.pale, u(4), a) +
      line(pts, WATER.core, u(1.3), a) +
      disc(h[0], h[1], u(4.2), WATER.teal, a) +
      disc(h[0], h[1], u(3.3), WATER.pale, a) +
      disc(h[0], h[1], u(1.5), WATER.core, a);
    for (let i = 0; i < 4; i++)
      s += disc(to[0] + (rnd() - 0.5) * u(9), to[1] - rnd() * u(7), u(1.1), WATER.core, a);
    return s;
  };

  return {
    ...V,
    strip,
    chilled,
    coldRing,
    twister,
    fizzle,
    steal,
    split,
    palm,
    numbed,
    cuff,
    waterline,
    crust,
    ripples,
    washed,
    poured,
  };
};
