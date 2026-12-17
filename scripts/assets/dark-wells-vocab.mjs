// The Curses' wells and strips: the vocabulary of the third Necromancer
// slice's board D (#5273), on top of board C's rot kit, board A's curse
// kit, board B's casting kit (the gag, the rime, the throat), the Blood hex
// kit (the well pool, the tear) and #5332's Dark kit.
//
// The rules of this board. A WELL IS A MOUTH: every well is the renderer's
// violet pool with a HEART at its centre, and the heart says which well.
// Blood's heart was a maroon dome, the corpse's blood given along the
// ground; the Curses' hearts are deep, and they TAKE along the ground: the
// DRAIN runs beads from the feet of every foe inside to the heart (maroon
// for health, pale for energy). Silence has a closed mouth, Darkness is
// the one unlit Dark mark, Ruin is cracked, Weariness is a pale pit. What a
// well does to a body inside is worn on the body as every Dark mark is:
// Silence's gag (board B's), Darkness's VEIL over the eyes, Ruin's clot in
// the crack colour when a hit lands, Weariness's drain alone.
//
// A STRIP IS A TEAR, ONE ARC PER ENCHANTMENT: Blood's tear splits the brass
// ring in two for one enchantment; the SHATTER splits it in as many arcs as
// come off (three for Pain, eight for Rend), each wrapped in smoke, lifting
// off and dissolving. Pain's arcs are pale and fly outward into the
// neighbours; Chilblains' arcs are rimed. Corrupt Enchantment keeps one
// torn arc: the SHARD, tarnished, lying on the chest and seeping maroon,
// is the hex. Desecrate and Defile tear nothing and COUNT instead: the
// Dark burst with one thin ring per enchantment counted, out to r+6.
// Lingering Curse wears the PALL, a deep crescent from shoulder to shoulder
// along the upper rim, tattered below. Nothing goes past r+6.
import { disc, f, line } from "./skill-signature-study-lib.mjs";
import { darkVocab } from "./dark-study-vocab.mjs";
import { darkRotVocab, CUE } from "./dark-rot-vocab.mjs";
import { darkCastingVocab } from "./dark-casting-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./dark-curse-vocab.mjs").Mark} Mark */
/** @typedef {"silence" | "darkness" | "ruin" | "weariness"} Well */

export { CUE };

export const darkWellsVocab = (/** @type {number} */ S) => {
  const K = darkRotVocab(S);
  const Kc = darkCastingVocab(S);
  const D = darkVocab(S);
  const { dir, perp, tendril } = D;
  const {
    u,
    R,
    DARK,
    TAU,
    LIT,
    BRASS,
    PALE,
    VIOLET_POOL,
    ellipse,
    lerp,
    droplet,
    paleBead,
    darkSmoke,
    poolAt,
    rimOn,
    chest,
  } = K;
  const UNLIT = "#0c0810";

  /** An elliptical arc path from angle a0 to a1 (radians, clockwise on screen) round `c`. */
  const arc = (
    /** @type {Pt} */ c,
    /** @type {number} */ rx,
    /** @type {number} */ ry,
    /** @type {number} */ a0,
    /** @type {number} */ a1,
    /** @type {string} */ col,
    /** @type {number} */ w,
    a = 1,
  ) => {
    const p = (/** @type {number} */ t) =>
      `${f(c[0] + Math.cos(t) * rx)},${f(c[1] + Math.sin(t) * ry)}`;
    const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
    const sweep = a1 > a0 ? 1 : 0;
    return `<path d="M${p(a0)} A${f(rx)} ${f(ry)} 0 ${String(large)} ${String(sweep)} ${p(a1)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-opacity="${f(a)}" stroke-linecap="round"/>`;
  };
  /** A ring (ellipse outline). */
  const ring = (
    /** @type {Pt} */ c,
    /** @type {number} */ rx,
    /** @type {number} */ ry,
    /** @type {string} */ col,
    /** @type {number} */ w,
    a = 1,
  ) =>
    `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-opacity="${f(a)}"/>`;

  // ---- the hearts ----------------------------------------------------------------------

  /**
   * A Curses well's heart at the pool's centre `c`: a shallow dome a size up
   * from Blood's (`r` u, 9 by default to Blood's 7), deep instead of maroon,
   * and the one thing that tells the four wells apart: it carries a tell,
   * so it is drawn larger than a heart that only has to be a colour. `k` grows it in, `t` is the
   * phase 0..1 of what moves (Silence's ripples, Weariness's sinking beads).
   * @param {Pt} c @param {Well} kind @param {{ k?: number, a?: number, r?: number, t?: number }} [o]
   */
  const heart = (c, kind, o = {}) => {
    const k = o.k ?? 1,
      a = o.a ?? 1,
      t = o.t ?? 0.3;
    const hr = u(o.r ?? 9) * k;
    const rx = hr * 1.25,
      ry = hr * 0.8;
    let s = "";
    if (kind === "darkness") {
      // lightless: a deep lens with a darker core, no lit edge, a soft smoke halo
      s += ellipse(c, rx * 1.35, ry * 1.35, DARK.smoke, 0.35 * a);
      s += ellipse(c, rx, ry, DARK.deep, 0.95 * a);
      s += ellipse(c, rx * 0.6, ry * 0.55, UNLIT, 0.95 * a);
      return s;
    }
    if (kind === "weariness") {
      // a pale pit: a pale rim, a deep throat, pale beads sinking into it
      s += ellipse(c, rx * 1.1, ry * 1.1, PALE, 0.35 * a);
      s += ring(c, rx, ry, PALE, u(1.1), 0.85 * a);
      s += ellipse(c, rx * 0.7, ry * 0.65, DARK.deep, 0.95 * a);
      s += ellipse(c, rx * 0.4, ry * 0.35, UNLIT, 0.9 * a);
      for (let i = 0; i < 3; i++) {
        const ph = (t + i / 3) % 1;
        const ang = TAU * (0.1 + i / 3);
        const p = /** @type {Pt} */ ([
          c[0] + Math.cos(ang) * rx * (1 - ph) * 0.9,
          c[1] + Math.sin(ang) * ry * (1 - ph) * 0.9,
        ]);
        s += paleBead(p, 1.2 * (1 - ph * 0.5), a * (1 - ph * 0.6));
      }
      return s;
    }
    // silence and ruin: the deep dome, lit upper left as Blood's heart is
    s += ellipse(c, rx, ry, DARK.deep, 0.95 * a);
    s += ellipse(c, rx * 0.8, ry * 0.75, DARK.smoke, 0.45 * a);
    s += ellipse([c[0] - hr * 0.3, c[1] - hr * 0.22], hr * 0.4, hr * 0.18, LIT, 0.55 * a);
    if (kind === "silence") {
      // the closed mouth: a lit slit across the dome, and two ripples running inward
      s += line(
        [
          [c[0] - rx * 0.55, c[1] + ry * 0.1],
          [c[0] + rx * 0.55, c[1] + ry * 0.1],
        ],
        LIT,
        u(0.9),
        0.8 * a,
      );
      s += line(
        [
          [c[0] - rx * 0.55, c[1] + ry * 0.1],
          [c[0] + rx * 0.55, c[1] + ry * 0.1],
        ],
        UNLIT,
        u(0.35),
        0.9 * a,
      );
      for (let i = 0; i < 2; i++) {
        const ph = (t + i / 2) % 1;
        const m = 2.2 - ph * 1.1;
        s += ring(c, rx * m, ry * m, DARK.smoke, u(0.7), 0.5 * ph * a);
      }
    } else {
      // ruin: three cracks in the crack colour driving out from the centre
      for (let i = 0; i < 3; i++) {
        const ang = -TAU * 0.3 + (i * TAU) / 3;
        const q = /** @type {Pt} */ ([
          c[0] + Math.cos(ang) * rx * 0.95,
          c[1] + Math.sin(ang) * ry * 0.95,
        ]);
        const mid = /** @type {Pt} */ ([
          c[0] + Math.cos(ang + 0.5) * rx * 0.45,
          c[1] + Math.sin(ang + 0.5) * ry * 0.45,
        ]);
        s += line([c, mid, q], CUE.crack, u(0.7), 0.85 * a);
      }
    }
    return s;
  };

  /**
   * The drain: beads running along the ground from the feet of a foe
   * inside the well to the heart `c`, a faint tendril under them. Blood's
   * gift reversed: maroon droplets for health, pale beads when `pale`
   * (energy). `t` the phase.
   * @param {Pt} c @param {Pt} foe @param {Rnd} rnd
   */
  const wellDrain = (c, foe, rnd, t = 0.3, pale = false, a = 1) => {
    const q = poolAt(foe);
    const mid = /** @type {Pt} */ ([
      (c[0] + q[0]) / 2 + (rnd() - 0.5) * u(4),
      (c[1] + q[1]) / 2 + u(3),
    ]);
    let s = tendril([q, mid, c], 3, 0.9 * a, rimOn.value);
    for (let i = 0; i < 3; i++) {
      const k = (t + i / 3) % 1;
      const p = k < 0.5 ? lerp(q, mid, k * 2) : lerp(mid, c, (k - 0.5) * 2);
      s += pale ? paleBead(p, 2.4, a) : droplet(p, 2.4, dir(p, c), 0.15, a);
    }
    return s;
  };

  // ---- worn inside a well --------------------------------------------------------------

  /**
   * Well of Darkness's veil: a smoke band across the eyes, lit along its
   * top, its ends trailing into smoke behind the head. Higher and wider
   * than the gag, and straight; the eyes are gone under it. `k` grows it in.
   * @param {Pt} b
   */
  const veil = (b, k = 1, a = 1) => {
    const y = b[1] - R * 0.42;
    const w = R * 0.8 * k,
      h = u(2.4) * k;
    let s = ellipse([b[0], y], w, h, DARK.deep, 0.95 * a);
    s += ellipse([b[0], y - h * 0.3], w * 0.9, h * 0.45, DARK.smoke, 0.5 * a);
    s += line(
      [
        [b[0] - w * 0.85, y - h * 0.85],
        [b[0] + w * 0.85, y - h * 0.9],
      ],
      LIT,
      u(0.6),
      0.75 * a,
    );
    // the ends trail back (the foe faces left: behind is right) into smoke
    for (let i = 0; i < 2; i++) {
      const p = /** @type {Pt} */ ([b[0] + w * (0.95 + i * 0.25), y + u(1.2) * i]);
      s += disc(p[0], p[1], u(1.6 - i * 0.4) * k, DARK.smoke, (0.6 - i * 0.2) * a);
    }
    return s;
  };

  /**
   * Lingering Curse's pall: a deep crescent from shoulder to shoulder along
   * the upper rim, lit along its top, tattered below with three short
   * tatters, maroon seeping at the two shoulders. `k` grows it in.
   * @param {Pt} b
   */
  const pall = (b, k = 1, a = 1) => {
    const r0 = R * 0.98,
      r1 = R * 0.72;
    const a0 = -TAU * 0.42,
      a1 = -TAU * 0.08;
    const span = (a1 - a0) * k;
    const s0 = a0 + (a1 - a0 - span) / 2,
      s1 = s0 + span;
    const pt = (/** @type {number} */ ang, /** @type {number} */ r) =>
      `${f(b[0] + Math.cos(ang) * r)},${f(b[1] + Math.sin(ang) * r)}`;
    const outer = arc(b, r0, r0, s0, s1, DARK.deep, u(0.1), 0); // path helper reuse below
    let s = "";
    // the crescent as a closed path: outer arc one way, inner arc back
    s += `<path d="M${pt(s0, r0)} A${f(r0)} ${f(r0)} 0 0 1 ${pt(s1, r0)} L${pt(s1, r1)} A${f(r1)} ${f(r1)} 0 0 0 ${pt(s0, r1)} Z" fill="${DARK.deep}" fill-opacity="${f(0.95 * a)}"/>`;
    s += `<path d="M${pt(s0 + 0.15, r0 - u(0.8))} A${f(r0 - u(0.8))} ${f(r0 - u(0.8))} 0 0 1 ${pt(s1 - 0.15, r0 - u(0.8))}" fill="none" stroke="${DARK.smoke}" stroke-width="${f(u(1.2))}" stroke-opacity="${f(0.5 * a)}"/>`;
    s += arc(b, r0 - u(0.3), r0 - u(0.3), s0 + 0.08, s1 - 0.08, LIT, u(0.7), 0.8 * a);
    // the tatters hanging off the inner edge
    for (let i = 0; i < 3; i++) {
      const ang = s0 + (span * (i + 1)) / 4;
      const p = /** @type {Pt} */ ([b[0] + Math.cos(ang) * r1, b[1] + Math.sin(ang) * r1]);
      s += line(
        [p, [p[0] + u(0.6), p[1] + u(2.6 + (i % 2) * 1.2) * k]],
        DARK.deep,
        u(1.3),
        0.9 * a,
      );
    }
    // the seep at the shoulders
    for (const ang of [s0 + 0.12, s1 - 0.12]) {
      const p = /** @type {Pt} */ ([
        b[0] + Math.cos(ang) * (r1 + u(0.5)),
        b[1] + Math.sin(ang) * (r1 + u(0.5)),
      ]);
      s += droplet([p[0], p[1] + u(1.5)], 0.9, [0, 1], 0.2, 0.9 * a);
    }
    return s + outer;
  };

  /**
   * Corrupt Enchantment's shard: the one torn arc that stayed, tarnished
   * (deep with a thin brass edge), lying across the chest and seeping
   * maroon from under it. The hex is the enchantment gone bad. `k` grows
   * it in (the arc settling from the ring onto the chest).
   * @param {Pt} b
   */
  const corruptShard = (b, k = 1, a = 1) => {
    const c = chest(b);
    const r = lerp([R + 3.25 * S, 0], [R * 0.55, 0], k)[0];
    const cy = lerp([b[1] - R * 0.2, 0], [c[1] + R * 0.28, 0], k)[0];
    const cc = /** @type {Pt} */ ([c[0], cy]);
    const a0 = -TAU * 0.36,
      a1 = -TAU * 0.14;
    let s = arc(cc, r, r, a0, a1, DARK.deep, u(3), 0.95 * a);
    s += arc(cc, r - u(0.9), r - u(0.9), a0 + 0.1, a1 - 0.1, BRASS, u(0.8), (0.9 - k * 0.45) * a);
    s += arc(cc, r + u(0.6), r + u(0.6), a0 + 0.05, a1 - 0.05, LIT, u(0.5), 0.5 * k * a);
    if (k > 0.6) {
      const am = (a0 + a1) / 2;
      for (const d of [-0.25, 0.3]) {
        const p = /** @type {Pt} */ ([
          cc[0] + Math.cos(am + d) * r,
          cc[1] + Math.sin(am + d) * r + u(2),
        ]);
        s += droplet(p, 1, [0, 1], 0.25, (k - 0.6) * 2.5 * a);
      }
    }
    return s;
  };

  // ---- the tears -------------------------------------------------------------------------

  /**
   * The shatter: the brass ring at r+3.25 split into `n` arcs lifting off
   * (`k` 0..1), each wrapped in smoke, dissolving. `pale` makes the arcs
   * pale shards flying outward (Pain of Disenchantment); `rime` beads them
   * with frost (Chilblains). Blood's tear is this with n = 2.
   * @param {Pt} b @param {number} n @param {number} k @param {Rnd} rnd
   * @param {{ pale?: boolean, rime?: boolean, a?: number }} [o]
   */
  const shatter = (b, n, k, rnd, o = {}) => {
    const a = o.a ?? 1;
    const r = R + 3.25 * S;
    const gap = 0.5;
    const sweep = TAU / n - gap;
    let s = "";
    for (let i = 0; i < n; i++) {
      const a0 = -TAU / 4 + gap / 2 + (i * TAU) / n;
      const a1 = a0 + sweep;
      const am = (a0 + a1) / 2;
      const fly = o.pale ? u(14) : u(6);
      const c = /** @type {Pt} */ ([
        b[0] + Math.cos(am) * fly * k,
        b[1] + Math.sin(am) * fly * k + u(2) * k,
      ]);
      if (o.pale) {
        s += arc(c, r, r, a0, a1, DARK.deep, u(3), 0.5 * (1 - k * 0.5) * a);
        s += arc(c, r, r, a0 + 0.05, a1 - 0.05, PALE, u(1.4), (1 - k * 0.4) * a);
      } else {
        s += arc(c, r, r, a0, a1, DARK.deep, u(3.6), 0.55 * k * a);
        s += arc(c, r, r, a0, a1, BRASS, u(2), (1 - k * 0.55) * a);
      }
      const m = /** @type {Pt} */ ([c[0] + Math.cos(am) * r, c[1] + Math.sin(am) * r]);
      if (!o.pale) s += darkSmoke(m, 1, m[1] + u(10), rnd, (0.35 + k * 0.5) * a, rimOn.value, 0.85);
      if (o.rime) {
        for (let j = 0; j < 3; j++) {
          const ang = a0 + (sweep * (j + 0.5)) / 3;
          const p = /** @type {Pt} */ ([
            c[0] + Math.cos(ang) * (r + u(1.2)),
            c[1] + Math.sin(ang) * (r + u(1.2)),
          ]);
          s += paleBead(p, 1.1, 0.9 * a);
        }
      }
    }
    for (let i = 0; i < Math.min(n, 4); i++)
      s += droplet(
        [b[0] + (rnd() - 0.5) * R, b[1] + R * 0.3 + rnd() * R * 0.6 * k],
        1.1,
        [0, 1],
        0.3 * k,
        k * a,
      );
    return s;
  };

  /**
   * Pain of Disenchantment's flying shard: a pale sliver from the target's
   * ring toward a neighbour `to`, `k` 0..1 of the way, with a short smoke
   * tail. The snap on the neighbour is board A's.
   * @param {Pt} from @param {Pt} to
   */
  const painShard = (from, to, k = 0.5, a = 1) => {
    const d = dir(from, to);
    const start = /** @type {Pt} */ ([from[0] + d[0] * (R + u(3)), from[1] + d[1] * (R + u(3))]);
    const end = /** @type {Pt} */ ([to[0] - d[0] * (R + u(1)), to[1] - d[1] * (R + u(1))]);
    const p = lerp(start, end, k);
    const n = perp(d);
    const len = u(5);
    let s = line([[p[0] - d[0] * len, p[1] - d[1] * len], p], DARK.deep, u(2.4), 0.6 * a);
    s += line([[p[0] - d[0] * len * 0.9, p[1] - d[1] * len * 0.9], p], PALE, u(1.2), 0.95 * a);
    s += line(
      [[p[0] - d[0] * len * 0.5 + n[0] * u(0.8), p[1] - d[1] * len * 0.5 + n[1] * u(0.8)], p],
      LIT,
      u(0.4),
      0.7 * a,
    );
    return s;
  };

  /**
   * Desecrate's and Defile's count: #5332's burst on the chest and one thin
   * deep ring per enchantment counted (`n`, drawn up to 3), stepping out
   * from the rim to r+6, lit on their upper arc. `k` 0..1 over 400 ms.
   * @param {Pt} b @param {number} n @param {number} k @param {Rnd} rnd
   */
  const countBurst = (b, n, k, rnd, a = 1) => {
    let s = K.burst(chest(b), u(5) * Math.min(1, k * 1.5), rnd, a);
    const m = Math.min(n, 3);
    for (let i = 0; i < m; i++) {
      const rr = R + u(1.5 + i * 2) * Math.min(1, k * 1.4);
      const fade = Math.max(0, Math.min(1, k * (m + 1) - i));
      s += ring(b, rr, rr, DARK.deep, u(1), 0.7 * fade * a);
      s += arc(b, rr, rr, -TAU * 0.4, -TAU * 0.1, LIT, u(0.5), 0.6 * fade * a);
    }
    return s;
  };

  /** The dashed r+6 ring the renderer never draws, for the places row. @param {Pt} b */
  const limitRing = (b, a = 1) =>
    `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(R + u(6))}" fill="none" stroke="#9aa3ad" stroke-width="1" stroke-dasharray="3 3" stroke-opacity="${f(0.6 * a)}"/>`;

  return {
    ...K,
    Kc,
    gag: Kc.gag,
    rime: Kc.rime,
    throat: Kc.throat,
    brow: Kc.brow,
    UNLIT,
    VIOLET_POOL,
    arc,
    ring,
    heart,
    wellDrain,
    veil,
    pall,
    corruptShard,
    shatter,
    painShard,
    countBurst,
    limitRing,
  };
};
