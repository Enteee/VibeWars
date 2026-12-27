// The Assassin's Critical Strikes kit for the #5273 study boards: board D, the
// crit attacks and the touches (docs/art/5273-steel-crits-study.md). It stacks
// on board C (`steelOffhandVocab`, and through it B's duals and A's whole
// dagger kit) and adds only what a critical and an empty hand need:
//
// - THE RUN-THROUGH: the critical's mark. A's shadow comes out of the foe's
//   far side: a charcoal sliver on the floor from r+1 to r+8, along the line
//   the blade went in, rimmed in A's edge. Ground art, under every body; no
//   star and no gold, since the renderer's star is on the near side already.
//   Forked, one sliver per blade, only where both blows are sure to crit.
// - THE PALM: an open hand, Palm Strike's. Charcoal glove, A's edge round it,
//   four fingers up and the thumb out. Held at the off hand through the cast,
//   then laid at the landing on C's bolt, the hand's own blur behind it and no
//   blade. The elite's gold hairline is the bolt's.
// - THE WORN EYE: Critical Eye's. C's eye at 1.7 times the size with a lit
//   slit in it, on the bearer's lower left rim: C's "mine" end, down-screen.
//
// Borrowed, not copied: A's lead, thrust, shadow, landing and blade plan; B's
// dual; C's bolt; E's crit mark; D's opener; A's glint. Palette: nothing new.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelOffhandVocab } from "./steel-offhand-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {import("./steel-dagger-vocab.mjs").Landing} Landing */

/** @param {number} S px per game unit */
export const steelCritVocab = (S) => {
  const O = steelOffhandVocab(S);
  const { u, BODY, STEEL, SHADOW, dir, rot, add, on, lerp, dist, inBand } = O;

  // ---- the run-through ---------------------------------------------------------------

  /** Where the sliver starts and ends past the foe's rim, u, and its half width at the rim. */
  const RUN_FROM = 1;
  const RUN_TO = 8;
  const RUN_HALF = 2.8;
  /** The shortest sliver worth drawing, u: under it a band has cut it to a speck. */
  const RUN_LEAST = 2.5;

  /**
   * Where the line from `p` along `d` leaves the foe's rim, grown by `past` u.
   * `p` lies inside the body, so there is one such point.
   * @param {Pt} t @param {Pt} p @param {Pt} d a unit vector
   */
  const exitOf = (t, p, d, past = 0) => {
    const r = u(BODY + past);
    const rel = /** @type {Pt} */ ([p[0] - t[0], p[1] - t[1]]);
    const along = rel[0] * d[0] + rel[1] * d[1];
    const off = rel[0] * rel[0] + rel[1] * rel[1] - r * r;
    return add(p, d, -along + Math.sqrt(Math.max(0, along * along - off)));
  };

  /**
   * One sliver: from the exit at r+1 out to r+8 of the foe, cut in 24 steps at
   * any body's bar band. `null` when under RUN_LEAST is left.
   * @param {Pt} t @param {Pt} p the landing @param {Pt} d the way through @param {Pt[]} bodies
   */
  const sliverOf = (t, p, d, bodies) => {
    const from = exitOf(t, p, d, RUN_FROM);
    const full = exitOf(t, p, d, RUN_TO);
    const reach = u(RUN_HALF);
    if (bodies.some((b) => inBand(from, b, reach))) return null;
    let to = from;
    for (let i = 1; i <= 24; i++) {
      const q = lerp(from, full, i / 24);
      if (bodies.some((b) => inBand(q, b, reach * (1 - i / 24) + u(0.3)))) break;
      to = q;
    }
    return dist(from, to) < u(RUN_LEAST) ? null : { from, to };
  };

  /**
   * The lines a strike runs through on: the blade's own for one hand, the
   * landing's inward normal for a dual whose critical blade is not known, and
   * both blades' for the fork. @param {Pt} c @param {Pt} t
   * @param {"main" | "dual" | "fork"} kind @param {Pt[]} others @param {Landing} L
   * @returns {Pt[]}
   */
  const linesOf = (c, t, kind, others, L) =>
    kind === "dual"
      ? [[-Math.cos(L.a), -Math.sin(L.a)]]
      : kind === "main"
        ? [O.plan(c, t, "main", others, L).d]
        : [O.plan(c, t, "main", others, L).d, O.plan(c, t, "off", others, L).d];

  /**
   * The run-through: the critical. Ground art, under the bodies. Nothing when
   * the landing clears no band. @param {Pt} c @param {Pt} t
   * @param {{ kind?: "main" | "dual" | "fork", others?: Pt[], a?: number }} [o]
   */
  const runThrough = (c, t, o = {}) => {
    const others = o.others ?? [];
    const L = O.landing(t, c, "main", others);
    if (!L.clear) return "";
    let s = "";
    for (const d of linesOf(c, t, o.kind ?? "main", others, L)) {
      const run = sliverOf(t, L.p, d, [c, t, ...others]);
      if (run === null) continue;
      const side = rot(d, Math.PI / 2);
      s += poly(
        [add(run.from, side, u(RUN_HALF)), run.to, add(run.from, side, -u(RUN_HALF))],
        SHADOW.cast,
        0.96 * (o.a ?? 1),
        `stroke="${SHADOW.rim}" stroke-width="${f(u(0.6))}" stroke-opacity="${f(0.95 * (o.a ?? 1))}" stroke-linejoin="round"`,
      );
    }
    return s;
  };

  // ---- the palm ----------------------------------------------------------------------

  /** The fingers' roots across the palm and their lengths, u: the little finger to the first. */
  const FINGERS = /** @type {const} */ ([
    [-2.4, 3],
    [-0.8, 4],
    [0.8, 4.2],
    [2.4, 3.4],
  ]);
  /** The palm's radius and its highest and lowest reach from its centre, u. */
  const PALM = 2.9;
  const PALM_REACH = 6.6;

  /**
   * The open hand, fingers up the screen, centred on `p`: iron under, the
   * charcoal glove, A's edge round the palm and along each finger. `open` 0..1
   * raises the fingers from a fist; `thumb` is the side it points to.
   * @param {Pt} p @param {{ open?: number, thumb?: 1 | -1 }} [o]
   */
  const palm = (p, o = {}) => {
    const open = o.open ?? 1;
    const thumb = o.thumb ?? 1;
    const at = (/** @type {number} */ x, /** @type {number} */ y) =>
      /** @type {Pt} */ ([p[0] + u(x), p[1] + u(y)]);
    const digits = FINGERS.map(
      ([x, len]) =>
        /** @type {[Pt, Pt]} */ ([
          at(x * 0.85, -1.4),
          at(x * 1.15, -1.8 - len * (0.25 + 0.75 * open)),
        ]),
    );
    digits.push([at(thumb * 1.8, 0.6), at(thumb * (2.6 + 2.2 * open), -0.6 - 0.8 * open)]);
    let s = "";
    for (const [a, b] of digits) s += line([a, b], STEEL.edge, u(1.9), 0.95);
    s += disc(p[0], p[1], u(PALM + 0.3), STEEL.edge, 0.95);
    for (const [a, b] of digits) s += line([a, b], SHADOW.cast, u(1.15), 1);
    s += disc(p[0], p[1], u(PALM - 0.2), SHADOW.cast, 1);
    return s;
  };

  /** Whether an open hand centred on `p` lies in no bar band. @param {Pt} p @param {Pt[]} bodies */
  const palmClear = (p, bodies) =>
    [p, add(p, [0, -1], u(PALM_REACH - 1))].every((q) => !bodies.some((b) => inBand(q, b, u(3))));

  /** The ways a hand slides out of a band, down the screen first: never up, the band is there. */
  const SLIDES = /** @type {Pt[]} */ ([
    [0, 1],
    [-Math.SQRT1_2, Math.SQRT1_2],
    [Math.SQRT1_2, Math.SQRT1_2],
    [-1, 0],
    [1, 0],
  ]);
  const SLIDE_MOST = 4;

  /**
   * The nearest place to `p` where the open hand lies in no bar band, slid in
   * 0.2 u steps, 4 u at most; `null` past that. @param {Pt} p @param {Pt[]} bodies
   * @returns {Pt | null}
   */
  const palmPlace = (p, bodies) => {
    for (let i = 0; i <= SLIDE_MOST * 5; i++)
      for (const d of SLIDES) {
        const q = add(p, d, u(i / 5));
        if (palmClear(q, bodies)) return q;
      }
    return null;
  };

  /** The palm drawn back at the off hand through the 0.75 s cast; `k` 0..1 opens it. @param {Pt} c @param {Pt} t @param {number} k */
  const palmHeld = (c, t, k) => {
    const h = palmPlace(O.offHand(c, t), [c]);
    return h === null ? "" : palm(h, { open: k, thumb: h[0] < c[0] ? 1 : -1 });
  };

  /**
   * Palm Strike's land: the off hand's blur and shadow with no blade in them,
   * C's bolt at A's landing with the elite's hairline, the open hand over it.
   * A hand that would reach into a band slides out of it (`palmPlace`).
   * @param {Pt} c @param {Pt} t @param {{ k?: number, others?: Pt[], elite?: boolean }} [o]
   */
  const palmStrike = (c, t, o = {}) => {
    const others = o.others ?? [];
    const L = O.landing(t, c, "off", others);
    if (!L.clear) return "";
    const bodies = [c, t, ...others];
    const out = /** @type {Pt} */ ([Math.cos(L.a), Math.sin(L.a)]);
    const P = O.plan(c, t, "off", others, L);
    const side = rot(P.d, Math.PI / 2);
    const at = palmPlace(add(L.p, out, u(1)), bodies);
    const from = add(add(at ?? L.p, out, u(2)), P.d, -u(PALM + 1.5));
    let s = "";
    for (const [off, len] of [
      [0, 10],
      [2, 7],
      [-2, 7],
    ]) {
      const a = add(from, side, u(off));
      const b = add(a, P.d, -u(len));
      if (![a, b].some((q) => bodies.some((m) => inBand(q, m, u(0.6)))))
        s += line([a, b], STEEL.motion, u(0.9), 0.85 * (1 - 0.6 * (o.k ?? 1)));
    }
    s += O.bolt(t, c, { land: L, elite: o.elite ?? true, others });
    if (at !== null) s += palm(at, { thumb: out[0] < 0 ? -1 : 1 });
    return s;
  };

  // ---- the worn eye --------------------------------------------------------------------

  /** Its place on the rim, down and to the left, 0.65 rad off J's bottom mark, and its radius, u. */
  const WORN_AT = Math.PI / 2 + 0.65;
  const WORN_OUT = 2.6;
  const WORN = 2.4;

  /** Critical Eye worn: C's eye, larger, a lit slit in it, still for its 30 s. @param {Pt} c */
  const wornEye = (c) => {
    const p = on(c, u(BODY + WORN_OUT), WORN_AT);
    return (
      disc(p[0], p[1], u(WORN + 0.9), STEEL.iron, 1) +
      disc(p[0], p[1], u(WORN), SHADOW.cast, 1) +
      `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(u(WORN))}" fill="none" stroke="${STEEL.edge}" stroke-width="${f(u(0.65))}"/>` +
      line([add(p, [0, -1], u(1.5)), add(p, [0, 1], u(1.5))], STEEL.edge, u(1), 1)
    );
  };

  // ---- the strikes whole ---------------------------------------------------------------

  /** A's lead whole: the thrust and the opening. @param {Pt} c @param {Pt} t @param {{ others?: Pt[], k?: number }} [o] */
  const lead = (c, t, o = {}) => {
    const L = O.landing(t, c, "main", o.others ?? []);
    return O.thrust(c, t, "main", { ...o, land: L }) + O.opening(t, c, { ...o, land: L });
  };

  /**
   * The chainless stab, Malicious Strike's: A's thrust from the main hand and
   * the renderer's star, no notch and no latch.
   * @param {Pt} c @param {Pt} t @param {{ others?: Pt[], k?: number }} [o]
   */
  const stab = (c, t, o = {}) => {
    const L = O.landing(t, c, "main", o.others ?? []);
    if (!L.clear) return "";
    return (
      O.thrust(c, t, "main", { ...o, land: L }) +
      O.star(add(L.p, O.unit(L.a), u(4.2)), u(2.6), STEEL.gold)
    );
  };

  /** E's crit flash at the landing, as the shipped daggers paint it (`critFlash`). @param {Pt} c @param {Pt} t @param {{ others?: Pt[] }} [o] */
  const critFlash = (c, t, o = {}) => {
    const L = O.landing(t, c, "main", o.others ?? []);
    return L.clear ? O.crit(t, c, 0.9, L.p) : "";
  };

  /** A second flash, the alternative drawn once and rejected: gold on the far rim. @param {Pt} c @param {Pt} t */
  const farStar = (c, t) => O.star(add(t, dir(c, t), u(BODY + 3)), u(4), STEEL.gold);

  return {
    ...O,
    RUN_FROM,
    RUN_TO,
    PALM_REACH,
    exitOf,
    sliverOf,
    linesOf,
    runThrough,
    palm,
    palmPlace,
    palmHeld,
    palmStrike,
    wornEye,
    lead,
    stab,
    critFlash,
    farStar,
  };
};
