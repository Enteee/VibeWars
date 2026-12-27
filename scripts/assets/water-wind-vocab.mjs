// The Water wind vocabulary: Wind Prayers board H (#5988, the enchantments
// that speed a Dervish up or make her attacks hunt, and Enchanted Haste). It
// stacks on the Water kit (`water-study-vocab.mjs`) and takes the scythe, the
// release and the brass ring from Scythe Mastery (`steel-release-vocab.mjs`)
// and the stance band and streaks from the stances
// (`steel-stance-vocab.mjs`), all unchanged. It adds:
//
// - the collar: a band of rime-edged mist on the shoulders, the north arc of
//   the body. The one mark every prayer here shares, drawn once however many
//   are worn.
// - the tail: the speed cue, one broad curved lick of mist off the back of a
//   moving body, under it.
// - the signs: each skill's own small mark, each in its own place.
// - the hunt: what a hit on a moving foe leaves (one talon, two, three dark
//   fingers) and the condition motes that go over with it.
// - the end: the collar unwinding downwind, one straight ribbon to each foe
//   an end strikes, and what the ribbon leaves there.
//
// No new hex: Water's own palette. No facets and no shatter, which stay the
// Elementalist's; Whirling Charge, which deals cold, borrows the shard.

import { C, disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelReleaseVocab } from "./steel-release-vocab.mjs";
import { steelStanceVocab } from "./steel-stance-vocab.mjs";
import { waterVocab } from "./water-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {"talon" | "talons" | "fingers" | "plumes" | "shards" | "plain" | "gusts" | "blade" | "drop" | "fold" | "lens" | "dashes" | "coin"} Sign */

/** The thirteen, sorted by status id as `worn` is, and each one's sign. */
export const WINDS = /** @type {Array<[string, Sign]>} */ ([
  ["attackers-insight", "lens"],
  ["enchanted-haste", "plain"],
  ["featherfoot-grace", "plumes"],
  ["grenths-grasp", "fingers"],
  ["guiding-hands", "blade"],
  ["harriers-grasp", "talons"],
  ["harriers-haste", "talon"],
  ["lyssas-haste", "dashes"],
  ["onslaught", "gusts"],
  ["signet-of-mystic-speed", "coin"],
  ["vow-of-piety", "fold"],
  ["whirling-charge", "shards"],
  ["zealous-vow", "drop"],
]);

/** The four that make her faster: the only ones with a tail. */
export const FAST = /** @type {Sign[]} */ (["plain", "plumes", "shards", "talon"]);

/** The reach of Lyssa's ring, u: `AREA_ADJACENT`. */
export const ADJACENT = 40;

export const waterWindVocab = (/** @type {number} */ S) => {
  const W = waterVocab(S);
  const { SAND, scythe, scytheHand, release, enchantRing } = steelReleaseVocab(S);
  const { band, streaks } = steelStanceVocab(S);
  const { u, BODY, TAU, WATER, dir, shard, mist } = W;
  const R = u(BODY);
  const on = (/** @type {Pt} */ c, /** @type {number} */ r, /** @type {number} */ a) =>
    /** @type {Pt} */ ([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]);
  const mix = (/** @type {Pt} */ a, /** @type {Pt} */ b, /** @type {number} */ k) =>
    /** @type {Pt} */ ([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
  const angTo = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  const angOf = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);

  /** An arc of `n` points about `c`, from `a0` to `a1`; `r` a radius or a radius by share. @param {Pt} c @param {number | ((k: number) => number)} r @param {number} a0 @param {number} a1 */
  const arc = (c, r, a0, a1, n = 21) =>
    Array.from({ length: n }, (_, i) => {
      const k = i / (n - 1);
      return on(c, typeof r === "number" ? r : r(k), a0 + (a1 - a0) * k);
    });

  /**
   * A tapering lick along `pts`, `w` u wide at its widest: mist, a teal edge
   * on the shaded side, a white line on the lit one. `root` is how full it
   * starts, 0 a point and 1 the whole width.
   * @param {Pt[]} pts @param {number} w @param {number} [a] @param {number} [root]
   */
  const lick = (pts, w, a = 1, root = 0) => {
    const n = pts.length - 1;
    const l = /** @type {Pt[]} */ ([]),
      r = /** @type {Pt[]} */ ([]);
    pts.forEach((p, i) => {
      const k = i / n;
      const d = angTo(pts[Math.max(0, i - 1)] ?? p, pts[Math.min(n, i + 1)] ?? p);
      const h = u(w / 2) * Math.max(root * (1 - k), Math.sin(Math.PI * Math.pow(k, 0.7)));
      l.push(on(p, h, d - Math.PI / 2));
      r.push(on(p, h, d + Math.PI / 2));
    });
    return (
      poly([...l, ...[...r].reverse()], WATER.mist, 0.72 * a) +
      line(r, WATER.teal, u(0.8), 0.9 * a) +
      line(l, WATER.core, u(0.6), 0.9 * a)
    );
  };

  // ---- the collar --------------------------------------------------------------------------

  /** The collar's arc, TAU, and its two edges as a share of r. */
  const FROM = 0.56;
  const TO = 0.94;
  const IN = 0.7;
  const OUT = 0.94;

  /**
   * The collar, `k` of it wound on from the middle out: a band of mist with
   * a waving outer edge, teal under it, seven rime teeth standing on it.
   * @param {Pt} b @param {{ a?: number, k?: number }} [o]
   */
  const collar = (b, o = {}) => {
    const a = o.a ?? 1,
      half = ((TO - FROM) / 2) * (o.k ?? 1),
      mid = (FROM + TO) / 2;
    const a0 = (mid - half) * TAU,
      a1 = (mid + half) * TAU;
    const swell = (/** @type {number} */ k) => Math.pow(Math.sin(Math.PI * k), 0.45);
    const outer = arc(
      b,
      (k) => R * (IN + 0.06 + (OUT - IN - 0.06) * swell(k) + 0.025 * Math.sin(k * 19)),
      a0,
      a1,
      41,
    );
    const inner = arc(b, (k) => R * (IN + 0.06 - 0.06 * swell(k)), a0, a1);
    let s =
      poly([...outer, ...[...inner].reverse()], WATER.mist, 0.88 * a) +
      line(inner, WATER.teal, u(1), a) +
      line(outer, WATER.core, u(0.8), a);
    for (let i = 0; i < 7; i++) {
      const t = a0 + ((i + 0.5) / 7) * (a1 - a0);
      s += poly(
        [
          on(b, R * 0.9, t - 0.07),
          on(b, R * (i % 2 === 0 ? 1.06 : 1.01), t + 0.05),
          on(b, R * 0.9, t + 0.07),
        ],
        WATER.core,
        a,
      );
    }
    return s;
  };

  // ---- the tail ----------------------------------------------------------------------------

  /**
   * The tail behind `b` going along `v`: one broad lick with one bend in it,
   * rime flecks at its end. `len` in body radii: 2 on the move, 0.7 the still
   * of reduced motion. `shards` hangs Whirling Charge's ice in it.
   * @param {Pt} b @param {Pt} v @param {Rnd} rnd @param {{ len?: number, a?: number, shards?: boolean, bend?: number }} [o]
   */
  const tail = (b, v, rnd, o = {}) => {
    const len = o.len ?? 2,
      a = o.a ?? 1,
      back = angOf(v) + Math.PI,
      bend = o.bend ?? 1;
    const at = (/** @type {number} */ k) =>
      on(
        on(b, R * (0.6 + k * (len + 0.4)), back),
        R * 0.3 * Math.sin(k * Math.PI * 1.5) * bend * Math.min(1, len),
        back + Math.PI / 2,
      );
    const pts = Array.from({ length: 17 }, (_, i) => at(i / 16));
    let s = lick(pts, BODY * 1.15, a, 0.8);
    s += line(pts.slice(4, 14), WATER.pale, u(1.4), 0.9 * a);
    for (let i = 0; i < 7; i++) {
      const p = on(at(0.75 + rnd() * 0.35), u(4.5) * rnd(), rnd() * TAU);
      s += disc(p[0], p[1], u(0.5 + rnd() * 0.5), WATER.core, 0.95 * a);
    }
    if (o.shards)
      for (const [k, side] of /** @type {Pt[]} */ ([
        [0.35, 0.22],
        [0.5, -0.24],
        [0.66, 0.16],
        [0.84, -0.08],
      ]))
        s += shard(on(at(k), R * side, back + Math.PI / 2), u(8), u(4), back + Math.PI + 0.2, a);
    return s;
  };

  // ---- the signs ---------------------------------------------------------------------------

  /**
   * One talon: a hooked claw from `p` along `ang`, `len` u, turning through
   * `hook` rad on its way to a point: white with a teal shaded side and the
   * deep edge that holds it on mist, or `dark` with a pale edge.
   * @param {Pt} p @param {number} ang @param {number} len @param {number} hook @param {boolean} [dark]
   */
  const claw = (p, ang, len, hook, a = 1, dark = false, w = 1.7) => {
    const l = /** @type {Pt[]} */ ([]),
      r = /** @type {Pt[]} */ ([]);
    let q = p;
    for (let i = 0; i <= 8; i++) {
      const k = i / 8,
        d = ang + hook * 1.6 * k * k,
        h = u(w) * (1 - k);
      l.push(on(q, h, d - Math.PI / 2));
      r.push(on(q, h, d + Math.PI / 2));
      q = on(q, u(len / 8), d);
    }
    return (
      poly(
        [...l, ...[...r].reverse()],
        dark ? WATER.deep : WATER.core,
        a,
        `stroke="${dark ? WATER.rim : WATER.deep}" stroke-width="${f(u(0.7))}" stroke-linejoin="round"`,
      ) + line(hook > 0 ? l.slice(1) : r.slice(1), WATER.teal, u(0.7), a)
    );
  };

  /** Harrier's Haste: one talon at the front. @param {Pt} b @param {Pt} v */
  const talon = (b, v, a = 1) =>
    claw(on(b, R * 0.34, angOf(v)), angOf(v) - 0.35, 9.5, 0.9, a, false, 2.2);

  /** Harrier's Grasp: two talons at ±0.5 rad, hooked toward each other. @param {Pt} b @param {Pt} v */
  const talons = (b, v, a = 1) =>
    [-1, 1]
      .map((d) =>
        claw(
          on(b, R * 0.42, angOf(v) + d * 0.75),
          angOf(v) + d * 0.75,
          8.5,
          d * -0.9,
          a,
          false,
          1.9,
        ),
      )
      .join("");

  /** Grenth's Grasp: two dark fingers a side at ±1 rad. @param {Pt} b @param {Pt} v */
  const fingers = (b, v, a = 1) =>
    [-1.35, -1, 1, 1.35]
      .map((d) =>
        claw(
          on(b, R * 0.48, angOf(v) + d),
          angOf(v) + d,
          Math.abs(d) > 1.2 ? 6.5 : 8,
          d > 0 ? -0.6 : 0.6,
          a,
          true,
          1.4,
        ),
      )
      .join("");

  /** Featherfoot Grace: a plume of three barbs off each flank, low, r to r+6: the one sign outside the rim. @param {Pt} b */
  const plumes = (b, a = 1) => {
    let s = "";
    for (const side of [1, -1])
      for (const [i, lift] of [0.5, 0.15, -0.2].entries()) {
        const ang = side > 0 ? -lift : Math.PI + lift;
        const root = on(b, R * 0.9, side > 0 ? 0.12 : Math.PI - 0.12);
        s += lick(
          Array.from({ length: 7 }, (_, j) =>
            on(root, u(1.3 * j * (1 - i * 0.12)), ang - side * j * 0.05),
          ),
          3.4,
          a,
          0.7,
        );
      }
    return s;
  };

  /** Onslaught: two gusts on each flank swept toward the facing. @param {Pt} b @param {Pt} v */
  const gusts = (b, v, a = 1) => {
    const d = angOf(v);
    let s = "";
    for (const side of [-1, 1])
      for (const [off, len] of /** @type {Pt[]} */ ([
        [0.62, 0.95],
        [0.36, 0.7],
      ])) {
        const root = on(on(b, R * off, d + (side * Math.PI) / 2), -R * len * 0.55, d);
        const pts = Array.from({ length: 9 }, (_, i) =>
          on(
            on(root, (R * len * i) / 8, d),
            -side * R * 0.12 * Math.pow(i / 8, 2),
            d + Math.PI / 2,
          ),
        );
        s += lick(pts, 3.2, a);
      }
    return s;
  };

  /** Guiding Hands: rime along the scythe's blade and one bead of light at its point; `t` is where she aims. @param {Pt} b @param {Pt} t */
  const blade = (b, t, a = 1) => {
    const d = dir(b, t);
    const n = Math.hypot(d[0] * 0.25, 1);
    const h = scytheHand(b, t);
    const fwd = d[0] >= 0 ? 1 : -1;
    const top = /** @type {Pt} */ ([h[0] + (d[0] * 0.25 * u(24)) / n, h[1] - u(24) / n]);
    const pts = Array.from({ length: 7 }, (_, i) => {
      const k = i / 6;
      return /** @type {Pt} */ ([
        top[0] + fwd * u(11) * k,
        top[1] + u(4) * k * k - u(1.5) * Math.sin(Math.PI * k) - u(1),
      ]);
    });
    let s = line(pts, WATER.teal, u(3), a) + line(pts, WATER.core, u(1.7), a);
    for (const i of [1, 3, 5]) {
      const p = pts[i] ?? top;
      s += line([p, [p[0], p[1] - u(2.6)]], WATER.core, u(0.9), a);
    }
    const tip = pts[6] ?? top;
    return s + W.glint(tip, u(3), a);
  };

  /** Zealous Vow: a drop on the chest, hollow, `k` of it full. @param {Pt} b */
  const drop = (b, k = 0, a = 1) => {
    const h = 4.6;
    const pts = Array.from({ length: 21 }, (_, i) => {
      const t = (i / 20) * TAU;
      return /** @type {Pt} */ ([
        b[0] + u(h * 0.72) * Math.sin(t) * Math.pow(Math.sin(t / 2), 1.1),
        b[1] + u(1) - u(h) * Math.cos(t),
      ]);
    });
    const level = b[1] + u(1) + u(h) - u(h * 2) * k;
    const full = pts.map(([x, y]) => /** @type {Pt} */ ([x, Math.max(y, level)]));
    return (
      poly(pts, WATER.deep, 0.75 * a) +
      (k > 0 ? poly(full, WATER.core, a) : "") +
      line([...pts, pts[0] ?? b], WATER.pale, u(1.1), a)
    );
  };

  /**
   * Vow of Piety: a second, wider fold under the collar. `run` 0..1 is the
   * renewal, a white light going round it from west to east.
   * @param {Pt} b @param {number} [run]
   */
  const fold = (b, run, a = 1) => {
    const a0 = 0.52 * TAU,
      a1 = 0.98 * TAU;
    const pts = arc(b, R * 0.58, a0, a1);
    let s =
      lick(pts, 5.6, a, 0) + line(arc(b, R * 0.47, a0 + 0.2, a1 - 0.2), WATER.teal, u(0.8), a);
    if (run !== undefined) {
      const m = a0 + (a1 - a0) * run;
      s += line(arc(b, R * 0.59, Math.max(a0, m - 0.8), m, 9), WATER.core, u(3), a);
      s += W.glint(on(b, R * 0.59, m), u(4), a);
    }
    return s;
  };

  /** Attacker's Insight: a thin lens across the brow, `lit` on a block. @param {Pt} b @param {Pt} v */
  const lens = (b, v, lit = false, a = 1) => {
    const m = on(b, R * 0.36, angOf(v)),
      side = angOf(v) + Math.PI / 2;
    const half = (/** @type {number} */ d) =>
      Array.from({ length: 9 }, (_, i) => {
        const k = i / 8;
        return on(on(m, u(8.5) * (k * 2 - 1), side), u(d) * Math.sin(Math.PI * k), angOf(v));
      });
    return (
      (lit ? disc(m[0], m[1], u(8), WATER.core, 0.35 * a) : "") +
      poly(
        [...half(2.6), ...half(-1.6).reverse()],
        lit ? WATER.core : WATER.rim,
        (lit ? 1 : 0.85) * a,
        `stroke="${WATER.deep}" stroke-width="${f(u(0.7))}"`,
      ) +
      line(half(1), WATER.core, u(0.8), a) +
      (lit ? W.glint(m, u(6), a) : "")
    );
  };

  /** Lyssa's Haste: three dashes turning at 0.5 r. @param {Pt} b */
  const dashes = (b, phase = 0, a = 1) =>
    [0, 1, 2]
      .map((i) => {
        const t = (i / 3 + phase) * TAU;
        return lick(arc(b, R * 0.5, t, t + 1.35, 9), 3.2, a, 0);
      })
      .join("");

  /** Signet of Mystic Speed: a rime coin on the west flank, two strokes of wind on it. @param {Pt} b */
  const coin = (b, a = 1) => {
    const p = /** @type {Pt} */ ([b[0] - R * 0.62, b[1] + R * 0.05]);
    return (
      disc(p[0], p[1], u(4.2), WATER.deep, a) +
      disc(p[0], p[1], u(3.5), WATER.ice, a) +
      [-1, 1]
        .map((d) =>
          line(
            [
              [p[0] - u(1.8), p[1] + u(d * 1.1)],
              [p[0] + u(1.9), p[1] + u(d * 1.1 - 0.6)],
            ],
            WATER.teal,
            u(0.9),
            a,
          ),
        )
        .join("")
    );
  };

  /**
   * What a body wearing `signs` shows, facing `v` and, if `moving`, going
   * that way: one collar unless only the signet is on, one tail if any sign
   * is a fast one, and each sign in its own place.
   * @param {Pt} b @param {Sign[]} signs @param {Rnd} rnd
   * @param {{ v?: Pt, moving?: boolean, k?: number, a?: number, full?: number, run?: number, lit?: boolean, phase?: number, still?: boolean }} [o]
   */
  const worn = (b, signs, rnd, o = {}) => {
    const has = (/** @type {Sign} */ s) => signs.includes(s);
    const v = o.v ?? /** @type {Pt} */ ([0, 1]);
    const a = o.a ?? 1;
    const fast = signs.some((s) => FAST.includes(s));
    let under = "";
    if (o.moving && fast)
      under += tail(b, v, rnd, { a, shards: has("shards"), len: o.still ? 0.7 : 2 });
    let over = has("fold") ? fold(b, o.run, a) : "";
    if (signs.some((s) => s !== "coin")) over += collar(b, { a, k: o.k });
    if (has("dashes")) over += dashes(b, o.phase, a);
    if (has("gusts")) over += gusts(b, v, a);
    if (has("coin")) over += coin(b, a);
    if (has("fingers")) over += fingers(b, v, a);
    if (has("lens")) over += lens(b, v, o.lit, a);
    if (has("talons")) over += talons(b, v, a);
    if (has("talon")) over += talon(b, v, a);
    if (has("drop")) over += drop(b, o.full ?? 0, a);
    if (has("plumes")) over += plumes(b, a);
    if (has("shards") && !o.moving)
      for (const t of [0.62, 0.75, 0.88])
        over += shard(on(b, R * 0.62, t * TAU), u(7), u(3.6), t * TAU, a);
    return { under, over };
  };

  // ---- the hunt ----------------------------------------------------------------------------

  /** Harrier's Haste's answer on `t` from `c`: one talon's rake down the near side, mist torn off past it. @param {Pt} t @param {Pt} c @param {Rnd} rnd */
  const rake = (t, c, rnd, a = 1) => {
    const n = angTo(t, c);
    const pts = Array.from({ length: 13 }, (_, i) => {
      const k = i / 12;
      return on(t, R * (0.9 - 0.45 * Math.sin(Math.PI * k)), n + (k - 0.5) * 2);
    });
    let s = line(pts, WATER.deep, u(4.6), a) + lick(pts, 4.2, a) + line(pts, WATER.core, u(1.4), a);
    const end = pts[12] ?? t;
    for (let i = 0; i < 6; i++) {
      const p = on(end, u(2 + rnd() * 6), n + 1 + (rnd() - 0.5) * 1.4);
      s += disc(p[0], p[1], u(0.9), WATER.core, a);
    }
    return s;
  };

  /** Harrier's Grasp's answer: two talons closed on the heels of `t`. @param {Pt} t */
  const heels = (t, a = 1) =>
    [-1, 1]
      .map((d) =>
        claw(on(t, R * 1.12, Math.PI / 2 - d * 1.15), Math.PI / 2 - d * 0.1, 18, d, a, false, 2.3),
      )
      .join("");

  /** Grenth's Grasp's answer: three dark fingers up out of the ground at the feet of `t`. @param {Pt} t */
  const grave = (t, a = 1) =>
    [0.12, 0.25, 0.38]
      .map((k, i) => {
        const p = on(t, R * 1.18, k * TAU);
        return (
          disc(p[0], p[1] + u(1), u(3), WATER.wet, 0.6 * a) +
          claw(
            [p[0], p[1] + u(1.5)],
            -Math.PI / 2 + (i - 1) * 0.15,
            11,
            (i - 1) * -0.7 || 0.3,
            a,
            true,
            2,
          )
        );
      })
      .join("");

  /** A condition going over from `c` to `t` at `k`: a dark mote in a pale rim on a mist thread. @param {Pt} c @param {Pt} t @param {number} k @param {number} [lane] */
  const mote = (c, t, k, lane = 0) => {
    const d = angTo(c, t);
    const at = (/** @type {number} */ q) =>
      on(
        mix(on(c, R, d), on(t, R, d + Math.PI), q),
        u(lane) * Math.sin(Math.PI * q),
        d + Math.PI / 2,
      );
    const p = at(k);
    return (
      line([at(Math.max(0, k - 0.3)), at(Math.max(0, k - 0.15)), p], WATER.pale, u(1.2), 0.8) +
      disc(p[0], p[1], u(2.9), WATER.pale, 1) +
      disc(p[0], p[1], u(2), WATER.deep, 1)
    );
  };

  /** A condition blown off `b`: the same mote lifted off the shoulder and away, `k` 0..1. @param {Pt} b */
  const blown = (b, k, lane = 0) => {
    const p = /** @type {Pt} */ ([
      b[0] + R * (0.7 + 1.1 * k),
      b[1] - R * (0.55 + 0.45 * k) + u(lane),
    ]);
    const q = /** @type {Pt} */ ([p[0] - u(9), p[1] + u(3)]);
    const fade = 1 - 0.6 * k;
    return (
      lick([q, mix(q, p, 0.35), mix(q, p, 0.7), p], 3.4, fade) +
      disc(p[0], p[1], u(2.6), WATER.pale, fade) +
      disc(p[0], p[1], u(1.8), WATER.deep, fade)
    );
  };

  /** Whirling Charge's cold on another foe `t`, thrown from `c`'s side: three shards in the near rim over a puff of mist. @param {Pt} t @param {Pt} c @param {Rnd} rnd */
  const splashed = (t, c, rnd, a = 1) => {
    const n = angTo(t, c);
    return (
      mist(on(t, R * 0.85, n), u(7), 0.8 * a, rnd) +
      [-0.5, 0, 0.5]
        .map((d) => shard(on(t, R * 1.35, n + d), u(d === 0 ? 11 : 9), u(5), n + d + Math.PI, a))
        .join("")
    );
  };

  // ---- the end -----------------------------------------------------------------------------

  /**
   * The collar unwinding at `t` 0..1 of 300 ms: it comes off at the west end
   * and blows out to the east, thinning. @param {Pt} b @param {number} t
   */
  const unwind = (b, t) => {
    const a0 = (FROM + (TO - FROM) * t * 0.8) * TAU,
      a1 = TO * TAU;
    const stay = arc(b, R * 0.82, a0, a1, 13);
    const last = stay[12] ?? b;
    const free = Array.from({ length: 10 }, (_, i) => {
      const k = (i + 1) / 10;
      return /** @type {Pt} */ ([
        last[0] + R * 1.9 * t * k,
        last[1] - R * 0.35 * Math.sin(k * Math.PI * 1.4) * t,
      ]);
    });
    return lick([...stay, ...free], 4.6 * (1 - 0.5 * t), 1 - 0.55 * t, 0.2);
  };

  /** One straight ribbon from `c` to foe `t`, its head at `k` 0..1. @param {Pt} c @param {Pt} t @param {number} k */
  const ribbonTo = (c, t, k) => {
    const d = angTo(c, t);
    const from = on(c, R, d),
      to = on(t, R, d + Math.PI);
    const head = mix(from, to, k),
      back = mix(from, to, Math.max(0, k - 0.75));
    return lick(
      Array.from({ length: 9 }, (_, i) => mix(back, head, i / 8)),
      5,
    );
  };

  /** Weakness: two limp wisps hanging off the shoulders of `t`. @param {Pt} t */
  const limp = (t, a = 1) =>
    [-1, 1]
      .map((d) =>
        lick(
          Array.from({ length: 11 }, (_, i) => {
            const k = i / 10;
            return /** @type {Pt} */ ([
              t[0] + d * R * (0.35 + 0.62 * Math.sin((k * Math.PI) / 2)),
              t[1] - R * 0.62 + R * 1.35 * k * k,
            ]);
          }),
          5,
          a,
          0.5,
        ),
      )
      .join("");

  /** An interrupt: rime closed over both hands of `t`, facing `v`. @param {Pt} t @param {Pt} v @param {Rnd} rnd */
  const hands = (t, v, rnd, a = 1) =>
    [-0.75, 0.75]
      .map((d) => {
        const p = on(t, R * 0.95, angOf(v) + d);
        let s = disc(p[0], p[1], u(4.4), WATER.teal, a) + disc(p[0], p[1], u(3.7), WATER.ice, a);
        for (let i = 0; i < 6; i++)
          s += line(
            [on(p, u(2.5), (i / 6) * TAU), on(p, u(5.2 + rnd()), (i / 6) * TAU)],
            WATER.core,
            u(1),
            a,
          );
        return s;
      })
      .join("");

  /** Lyssa's cast at `t` 0..1 of its way to 40 u: a closed ring with six curls of mist running round it. @param {Pt} c @param {number} t @param {Rnd} rnd */
  const gale = (c, t, rnd, a = 1) => {
    const r = u(BODY + (ADJACENT - BODY) * t);
    let s = `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="none" stroke="${WATER.teal}" stroke-width="${f(u(2.2))}" stroke-opacity="${f(0.8 * a)}"/>`;
    s += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="none" stroke="${WATER.mist}" stroke-width="${f(u(1.3))}" stroke-opacity="${f(a)}"/>`;
    for (let i = 0; i < 6; i++) {
      const p = (i / 6) * TAU + rnd() * 0.1;
      s += lick(arc(c, r, p, p + 1, 17), 3.4, a);
    }
    return s;
  };

  /** A foe on the move, the study's stand-in for the body's own slide: two short grey dashes behind it. @param {Pt} t @param {Pt} v */
  const going = (t, v) =>
    [-0.45, 0, 0.45]
      .map((d) => {
        const p = on(t, R * 1.35, angOf(v) + Math.PI + d);
        return line([p, on(p, u(6), angOf(v) + Math.PI)], C.ink, u(1), 0.7);
      })
      .join("");

  return {
    ...W,
    SAND,
    scythe,
    release,
    enchantRing,
    band,
    streaks,
    on,
    lick,
    collar,
    tail,
    worn,
    rake,
    heels,
    grave,
    mote,
    blown,
    splashed,
    unwind,
    ribbonTo,
    limp,
    hands,
    gale,
    going,
    blade,
  };
};
