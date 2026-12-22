// The Dervish's Scythe Mastery kit for the #5273 study boards: board A, the
// reap (docs/art/5273-steel-scythes-study.md). It stacks on the Steel kit
// through `steelDaggerVocab` (Warrior A's edge, bite, parry, glint and stamp;
// E's crit, carry and fan; Assassin A's thrust, the band rule's shape and the
// renderer's skill arc) and adds only what the scythe needs:
//
// - THE SCYTHE at rest, the figure's long haft and its hooked blade (#4919).
// - THE REAP: one translucent steel crescent from the scythe hand round the
//   front of the body, low, at the feet, through exactly the bodies struck,
//   the lit edge on the outside, three motion-blur ghosts behind it and the
//   blade itself at its leading tip. Wider and lower than A's edge fan (which comes from the
//   shoulder and is filled to it), curved where Assassin A's thrust is
//   straight, one sweep where E's Cleave is a chop plus carries.
// - THE BITE PER BODY: a short curved slit on each struck body, at the rim
//   the crescent met it on, along the way it was travelling, beside the
//   renderer's gold star.
// - THE ROUND: the three splash skills' payoff, a broken ring of three short
//   dark iron blades with a lit edge at a body's feet, their hooked tips
//   handing out. Ground art,
//   drawn where the frame's counts prove the round went, never toward a
//   neighbour the frame does not name.
// - THE SAND: the Dervish's one accent, in one place: a thin stipple of
//   matte grains shed off the crescent's trailing edge (the inside of its
//   tail, by the hand). Not Earth's dust: no puff, disc, rim, crack or ochre
//   ring; grains in a single line, in the air, tied to the blade. Not
//   Paragon or Holy gold: matte, unlit, never from above.
// - THE DRAW-IN: Victorious Sweep's gain, three short sand streams curling
//   into the Dervish's chest on the caster's `healed` hit. Not Holy's rays.
//
// The bar band is #5652's `overBand` (everything over a body's r+8 line
// within its column, r+8 either side, open upward), from the dagger kit.
// The sweep is mirrored (from the off side) when that keeps more of the
// crescent clear; what still enters a band is cut; a bite slides down its
// body's rim in 0.15 rad steps (at most 2.2 rad) until clear, or is left out.
//
// Palette: STEEL from A. One new hex pair, the sand: grain `#d6bf8e` and its
// shade `#7d6744`, matte, the figure's accent `#e0a040` greyed down.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelDaggerVocab } from "./steel-dagger-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {{ pts: Pt[], ks: number[], as: number[], rs: number[], a0: number, start: number, end: number, back: number, c: Pt }} ReapPath */

/** @param {number} S px per game unit */
export const steelScytheVocab = (S) => {
  const V = steelDaggerVocab(S);
  const { u, BODY, STEEL, dir, rot, add, on, star, inBand, ang, dist } = V;

  /** The accent: matte sand, grain and shade. */
  const SAND = { grain: "#d6bf8e", shade: "#7d6744" };
  /** The renderer's swing flash for a plain blow: 2 u wide at r+6, 0.12 s (arena-snapshot.ts). */
  const SWING = "#dfe7f1";
  /** The figure's tones (character/definitions/dervish.ts:83-88). */
  const DERVISH = { cloth: "#7a4a2a", accent: "#e0a040", steel: "#c4ccd6" };
  /** Where the reap starts: back-right of the line, the scythe hand, r+1. */
  const HAND_TURN = 1.55;
  /** The reap's least sweep, the pose's 110° (weapon-pose.ts:148). */
  const SPAN = (110 * Math.PI) / 180;
  /** The crescent's half-width at its thickest, u. */
  const WIDE = 5.5;

  /** How low the reap runs: through the feet, the renderer's foot line, 0.7 r under the centre. */
  const LOW = BODY * 0.7;
  /** A body's point on the reap's level. @param {Pt} p */
  const low = (p) => /** @type {Pt} */ ([p[0], p[1] + u(LOW)]);
  /** @param {Pt} p @param {Pt[]} bodies */
  const banded = (p, bodies, hw = 0) => bodies.some((b) => inBand(p, b, hw));
  /** Wrap an angle into (-π, π]. @param {number} a */
  const wrap = (a) => {
    let x = a;
    while (x > Math.PI) x -= 2 * Math.PI;
    while (x <= -Math.PI) x += 2 * Math.PI;
    return x;
  };
  /** The scythe hand: back-right of the line to the primary, r+1. @param {Pt} c @param {Pt} t */
  const scytheHand = (c, t) => add(c, rot(dir(c, t), HAND_TURN), u(BODY + 1));

  /**
   * The scythe at rest, as the figure carries it: the haft from the hand up
   * and back 24 u, the blade hooked forward 11 u at its head. @param {Pt} c @param {Pt} t
   */
  const scythe = (c, t, dim = false) => {
    const h = scytheHand(c, t);
    const d = dir(c, t);
    const up = /** @type {Pt} */ ([d[0] * 0.25, -1]);
    const n = Math.hypot(up[0], up[1]);
    const a = /** @type {Pt} */ ([up[0] / n, up[1] / n]);
    const head = add(h, a, u(24));
    const tail = add(h, a, -u(4));
    const fwd = d[0] >= 0 ? 1 : -1;
    const bladePts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 8; i++) {
      const k = i / 8;
      bladePts.push([
        head[0] + fwd * u(11) * k,
        head[1] + u(4) * k * k - u(1.5) * Math.sin(Math.PI * k),
      ]);
    }
    return (
      line([tail, head], STEEL.iron, u(2.4), 1) +
      line([tail, head], "#6b4a30", u(1.2), 1) +
      line(bladePts, STEEL.iron, u(2.8), 1) +
      line(bladePts, dim ? STEEL.foeSteel : STEEL.steel, u(1.5), 1) +
      (dim ? "" : line(bladePts.slice(1), STEEL.edge, u(0.5), 0.9))
    );
  };

  /**
   * The reap's path: polar about the Dervish's feet (`casterFeet`), from
   * the scythe hand (r+1, HAND_TURN right of the line to the primary, or
   * left when `m` is -1) sweeping round the front through each struck
   * body's foot point (0.7 r under its centre) to 0.35 rad
   * past the last, at least the pose's 110°. The radius runs from the hand
   * up to the first body's distance over 0.45 rad and then from body to
   * body. Drawn from the hits, never from a radius or an arc test.
   * @param {Pt} c0 @param {Pt[]} hits0 the primary first @returns {ReapPath}
   */
  const reapPath = (c0, hits0, m = 1) => {
    const c = low(c0);
    const hits = hits0.map(low);
    const a0 = ang(dir(c, hits[0]));
    const keys = hits
      .map((t) => ({ a: m * wrap(ang(dir(c, t)) - a0), r: dist(c, t) }))
      .sort((p, q) => q.a - p.a);
    const start = Math.max(HAND_TURN, keys[0].a + 0.35);
    const end = Math.min(keys[keys.length - 1].a - 0.35, start - SPAN);
    const radius = (/** @type {number} */ a) => {
      if (a >= keys[0].a) {
        const ramp = Math.min(1, (start - a) / 0.45);
        return u(BODY + 1) + (keys[0].r - u(BODY + 1)) * Math.sin((ramp * Math.PI) / 2);
      }
      for (let i = 1; i < keys.length; i++) {
        if (a >= keys[i].a) {
          const k = (keys[i - 1].a - a) / (keys[i - 1].a - keys[i].a || 1);
          return keys[i - 1].r + (keys[i].r - keys[i - 1].r) * k;
        }
      }
      return keys[keys.length - 1].r;
    };
    const n = Math.max(12, Math.ceil((start - end) / 0.04));
    const pts = /** @type {Pt[]} */ ([]);
    const ks = /** @type {number[]} */ ([]);
    const as = /** @type {number[]} */ ([]);
    const rs = /** @type {number[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      const a = start + (end - start) * (i / n);
      const r = radius(a);
      pts.push(on(c, r, a0 + m * a));
      ks.push(i / n);
      as.push(a0 + m * a);
      rs.push(r);
    }
    return { pts, ks, as, rs, a0, start, end, back: m, c };
  };

  /** The crescent's half-width at `k` along it: a lune, thin at both ends. @param {number} k */
  const halfWidth = (k) => u(WIDE) * Math.pow(Math.sin(Math.PI * k), 0.7) + u(0.3);

  /**
   * The reap's runs: the stretches of the path that lie in no bar band, each
   * at least three samples long. @param {ReapPath} P @param {Pt[]} bodies
   */
  const runs = (P, bodies) => {
    /** @type {number[][]} */
    const out = [];
    let cur = /** @type {number[]} */ ([]);
    P.pts.forEach((p, i) => {
      if (banded(p, bodies, halfWidth(P.ks[i]))) {
        if (cur.length >= 3) out.push(cur);
        cur = [];
      } else cur.push(i);
    });
    if (cur.length >= 3) out.push(cur);
    return out;
  };

  /**
   * The band rule's choice of side: the reap from the scythe hand (back-
   * right, `m` 1), unless the mirrored sweep (from back-left, `m` -1) keeps
   * more of the crescent clear of every band; a tie keeps the hand side.
   * Render-only: both are drawn from the same hits. @param {Pt} c
   * @param {Pt[]} hits @param {Pt[]} bodies
   */
  const bestPath = (c, hits, bodies) => {
    const P = reapPath(c, hits, 1);
    const Q = reapPath(c, hits, -1);
    const kept = (/** @type {ReapPath} */ X) =>
      runs(X, bodies).reduce((n, r) => n + r.length, 0) / X.pts.length;
    return kept(Q) > kept(P) + 0.02 ? Q : P;
  };

  /**
   * The reap: the crescent through every struck body. `k` 0..1 is the
   * strike's life (the ghosts fade with it); `others` are bodies whose bands
   * count but were not struck; `sand` false leaves the accent off (the
   * reads-apart panels); `blade` false leaves the blade at the tip off.
   * @param {Pt} c @param {Pt[]} hits the primary first
   * @param {{ k?: number, others?: Pt[], sand?: boolean, blade?: boolean }} [o]
   */
  const reap = (c, hits, o = {}) => {
    if (hits.length === 0) return "";
    const bodies = [c, ...hits, ...(o.others ?? [])];
    const P = bestPath(c, hits, bodies);
    const k = o.k ?? 1;
    let s = "";
    const R = runs(P, bodies);
    const rr = (/** @type {number} */ j) => P.rs[j] ?? 0;
    const aa = (/** @type {number} */ j) => P.as[j] ?? 0;
    const kq = (/** @type {number} */ j) => P.ks[j] ?? 0;
    // the ghosts: the outer edge three times over, a little back along the sweep
    const back = P.back;
    for (const [i, off] of [0.12, 0.24, 0.36].entries()) {
      for (const run of R) {
        const g = run
          .map((j) => on(P.c, rr(j) + halfWidth(kq(j)) * 0.6, aa(j) + back * off))
          .filter((p) => !banded(p, bodies, u(0.5)));
        if (g.length >= 3) s += line(g, STEEL.motion, u(0.9), (0.7 - 0.18 * i) * (1 - 0.6 * k));
      }
    }
    // the sand: grains shed off the trailing edge, the inside of the tail by the hand
    if (o.sand ?? true) {
      for (const run of R) {
        for (const j of run) {
          if (kq(j) > 0.55 || j % 2) continue;
          const kk = kq(j);
          const inner = on(P.c, rr(j) - halfWidth(kk) - u(1.2 + 2.4 * kk), aa(j) + back * 0.05);
          if (banded(inner, bodies, u(0.8))) continue;
          const g = u(0.55 + 0.35 * (1 - kk / 0.55));
          s += disc(inner[0] + u(0.25), inner[1] + u(0.35), g, SAND.shade, 0.75);
          s += disc(inner[0], inner[1], g, SAND.grain, 0.95);
        }
      }
    }
    // the crescent: a lune, translucent steel, iron outline, the lit edge outside
    for (const run of R) {
      const outer = run.map((j) => on(P.c, rr(j) + halfWidth(kq(j)), aa(j)));
      const inner = run.map((j) => on(P.c, rr(j) - halfWidth(kq(j)), aa(j)));
      s += poly(
        [...outer, ...inner.slice().reverse()],
        STEEL.steel,
        0.42,
        `stroke="${STEEL.iron}" stroke-width="${f(u(0.7))}" stroke-opacity="0.75" stroke-linejoin="round"`,
      );
      s += line(outer, STEEL.edge, u(1.1), 0.95);
    }
    // the blade at the leading tip, along the way it travels
    if (o.blade ?? true) {
      const j = P.pts.length - 1;
      const tip = P.pts[j];
      const travel = /** @type {Pt} */ ([Math.sin(P.as[j]) * back, -Math.cos(P.as[j]) * back]);
      const outward = /** @type {Pt} */ ([Math.cos(P.as[j]), Math.sin(P.as[j])]);
      const pts = /** @type {Pt[]} */ ([]);
      for (let i = 0; i <= 6; i++) {
        const kk = i / 6;
        pts.push(
          add(add(tip, travel, -u(9) * (1 - kk)), outward, u(2.2) * Math.sin(Math.PI * kk * 0.9)),
        );
      }
      if (pts.every((p) => !banded(p, bodies, u(1.4))))
        s +=
          line(pts, STEEL.iron, u(2.8), 1) +
          line(pts, STEEL.steel, u(1.5), 1) +
          line(pts.slice(2), STEEL.edge, u(0.55), 0.95);
    }
    return s;
  };

  /**
   * Where the crescent meets body `t`: the rim on the side it came from,
   * turned down toward the feet, where the reap runs; slid down the rim in 0.15 rad steps (at most 2.2 rad)
   * until it and the slit are in no band. `clear` false: no bite.
   * @param {Pt} c @param {Pt[]} hits @param {Pt} t @param {Pt[]} [others]
   */
  const meet = (c, hits, t, others = []) => {
    const bodies = [c, ...hits, ...others];
    const P = bestPath(c, hits, bodies);
    const back = P.back;
    const at = ang(dir(P.c, low(t)));
    const travel = /** @type {Pt} */ ([Math.sin(at) * back, -Math.cos(at) * back]);
    // the rim the crescent came from, low on the body: it runs at the feet
    const a1 = ang(/** @type {Pt} */ ([-travel[0], -travel[1] + 0.9]));
    const point = (/** @type {number} */ a) => on(t, u(BODY - 1), a);
    const ok = (/** @type {number} */ a) =>
      !banded(point(a), bodies, u(1.6)) &&
      !banded(add(point(a), dir(point(a), t), u(5)), bodies, u(1.2));
    for (let i = 0; i <= 15; i++) {
      for (const sg of [1, -1]) {
        const a = a1 + sg * 0.15 * i;
        // only ever downward on screen: the slide goes toward the feet
        if (i > 0 && Math.sin(a) < Math.sin(a1) - 0.01) continue;
        if (ok(a)) return { p: point(a), a, travel, slid: i * 0.15, clear: true };
      }
    }
    return { p: point(a1), a: a1, travel, slid: 0, clear: false };
  };

  /**
   * The bite: a short curved slit cut into the body from the rim the
   * crescent met, 6 u along its travel, iron with the lit edge, the
   * renderer's gold star at its mouth. @param {Pt} c @param {Pt[]} hits @param {Pt} t
   * @param {{ others?: Pt[], star?: boolean }} [o]
   */
  const reapBite = (c, hits, t, o = {}) => {
    const M = meet(c, hits, t, o.others ?? []);
    if (!M.clear) return "";
    const into = dir(M.p, t);
    const side = rot(into, Math.PI / 2);
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 6; i++) {
      const kk = i / 6;
      pts.push(add(add(M.p, into, u(6) * kk), side, u(1.4) * Math.sin(Math.PI * kk)));
    }
    return (
      ((o.star ?? true) ? star(add(M.p, into, -u(1.2)), u(2.6), STEEL.gold) : "") +
      line(pts, STEEL.iron, u(2.4), 1) +
      line(pts, STEEL.ironDark, u(1.2), 1) +
      line(pts.slice(0, 5), STEEL.edge, u(0.55), 0.95)
    );
  };

  /** The crit at a bite: E's crit mark at the slit's mouth. @param {Pt} c @param {Pt[]} hits @param {Pt} t */
  const biteCrit = (c, hits, t, others = /** @type {Pt[]} */ ([])) => {
    const M = meet(c, hits, t, others);
    return M.clear ? V.crit(t, c, 0.85, M.p) : "";
  };

  /**
   * The round: three short steel blades laid in a broken ring at a body's
   * feet, 120° apart, each hooked outward at its tip: the blow handed out to
   * the ground round it. Ground art, under the bodies; cut at bands.
   * @param {Pt} t @param {{ others?: Pt[], turn?: number }} [o]
   */
  const round = (t, o = {}) => {
    const bodies = [t, ...(o.others ?? [])];
    const feet = /** @type {Pt} */ ([t[0], t[1] + u(5)]);
    const rx = u(BODY + 12);
    const ry = rx * 0.45;
    const at = (/** @type {number} */ a, /** @type {number} */ grow = 0) =>
      /** @type {Pt} */ ([
        feet[0] + Math.cos(a) * (rx + grow),
        feet[1] + Math.sin(a) * (ry + grow * 0.45),
      ]);
    let s = "";
    const turn = o.turn ?? 0.3;
    for (let b = 0; b < 3; b++) {
      const a0 = turn + (b * 2 * Math.PI) / 3;
      const outer = /** @type {Pt[]} */ ([]);
      const inner = /** @type {Pt[]} */ ([]);
      for (let i = 0; i <= 10; i++) {
        const kk = i / 10;
        const a = a0 + 1.35 * kk;
        const w = u(2.4) * Math.sin(Math.PI * Math.min(1, kk * 1.1)) + u(0.3);
        const hook = kk > 0.75 ? u(4) * ((kk - 0.75) / 0.25) ** 1.5 : 0;
        outer.push(at(a, w + hook));
        inner.push(at(a, -w + hook * 0.6));
      }
      if ([...outer, ...inner].some((p) => banded(p, bodies, u(0.4)))) continue;
      s +=
        poly(
          [...outer, ...inner.slice().reverse()],
          STEEL.iron,
          0.95,
          `stroke="${STEEL.ironDark}" stroke-width="${f(u(0.8))}" stroke-linejoin="round"`,
        ) + line(outer.slice(2), STEEL.edge, u(0.8), 0.95);
    }
    return s;
  };

  /**
   * The draw-in: Victorious Sweep's gain, on the caster's `healed` hit.
   * Three short streams of sand grains curling in to the Dervish's chest
   * from the front, thinning as they arrive, and a faint matte sand wash on
   * the body. No ray, no light from above. @param {Pt} c @param {Pt} t
   */
  const drawIn = (c, t, others = /** @type {Pt[]} */ ([])) => {
    const bodies = [c, t, ...others];
    const d = dir(c, t);
    const chest = add(c, [0, -1], u(2));
    let s = disc(chest[0], chest[1], u(BODY - 3), SAND.grain, 0.22);
    for (const turn of [-0.9, 0, 0.9]) {
      const from = add(c, rot(d, turn), u(BODY + 11));
      const bend = rot(d, turn + Math.PI / 2);
      for (let i = 0; i <= 8; i++) {
        const kk = i / 8;
        const p = add(
          [from[0] + (chest[0] - from[0]) * kk, from[1] + (chest[1] - from[1]) * kk],
          bend,
          u(3.2) * Math.sin(Math.PI * kk),
        );
        if (banded(p, bodies, u(0.6)) || kk > 0.8) continue;
        const g = u(1.0 - 0.6 * kk);
        s += disc(p[0] + u(0.25), p[1] + u(0.35), g, SAND.shade, 0.7);
        s += disc(p[0], p[1], g, SAND.grain, 0.95);
      }
    }
    return s;
  };

  /**
   * The renderer's swing flash for a plain blow, for context: a 2 u arc at
   * r+6 on the foe's side, 0.12 s. @param {Pt} c @param {Pt} t
   */
  const swingFlash = (c, t) => {
    const a0 = ang(dir(c, t));
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 10; i++) pts.push(on(c, u(BODY + 6), a0 - 0.6 + (1.2 * i) / 10));
    return line(pts, SWING, u(2), 0.7);
  };

  return {
    ...V,
    SAND,
    SWING,
    DERVISH,
    HAND_TURN,
    SPAN,
    LOW,
    low,
    WIDE,
    banded,
    scytheHand,
    scythe,
    reapPath,
    runs,
    bestPath,
    reap,
    meet,
    reapBite,
    biteCrit,
    round,
    drawIn,
    swingFlash,
  };
};
