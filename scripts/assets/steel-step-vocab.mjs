// Steel step vocabulary for the Deadly Arts board H study (#5966, epic
// #5273): the shadow step, the three hexes that step on cast, the four
// signets and the Assassin's own two. Stacks on the hex vocabulary (G: the
// scar, its slots, the haste) and through it on E, D and A; the palm and
// the dual's ghost are F's, by the thrown vocabulary. Nothing is copied.
//
// - the step: her shadow cut in two where she leaves, shut on her where
//   she lands, and nothing between. `step(from, to, k)` is an export of
//   its own (`steelStep`): Shadow Arts and G's two triggered steps take it
//   whole. Hard edges, no smoke, nothing rising: that is Consume Corpse's.
// - the three scars, on G's cut in G's slots:
//     dark-prison    one link, a charcoal shackle hung off the cut
//     shadow-prison  two links, and the elite hairline
//     shadow-fang    the tooth, charcoal with a steel tip, pointing away;
//                    at the hex's end it turns and is driven in
// - the signet: an iron band with a gold line, closed on the main dagger
//   through the 1 s; its brand left on the foe, with what the skill read.
// - her own: the open hand at her right shoulder (Way of the Empty Palm),
//   the daggers bound (Deadly Paradox).

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { DEADLY_HEXES, SCARS_MOST, steelHexVocab } from "./steel-hex-vocab.mjs";
import { steelThrownVocab } from "./steel-thrown-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {typeof STEP_HEXES[number]} StepHexId */

/** The three that step on cast, in catalog order. */
export const STEP_HEXES = /** @type {const} */ (["shadow-prison", "shadow-fang", "dark-prison"]);

/** The fourteen in slot order: G's eleven as they are, then H's three, so no slot of G's moves. */
export const SCAR_ORDER = /** @type {readonly string[]} */ ([...DEADLY_HEXES, ...STEP_HEXES]);

/** Which scars a body shows, in slot order: G's `scarsOf` over the fourteen. @param {readonly string[]} worn */
export const allScarsOf = (worn) =>
  SCAR_ORDER.filter((id) => worn.includes(id)).slice(0, SCARS_MOST);

/**
 * The step alone, for the boards that step and draw no hex of H's.
 * @param {number} S px per unit
 */
export function steelStep(S) {
  const { u, BODY, STEEL, SHADOW, dir } = steelHexVocab(S);

  /** How far each half slips at the start, and how far out the shells wait at the landing, u. */
  const SLIP = 4;
  const SHUT = 3.5;
  /** The shells' thickness at the middle, u: at SHUT they reach r+7.5, under the bar line at r+8. */
  const SHELL = 3;

  /** A point `along` d and `side` off it, u. @param {Pt} c @param {Pt} d */
  const off = (c, d, /** @type {number} */ along, /** @type {number} */ side) =>
    /** @type {Pt} */ ([
      c[0] + d[0] * u(along) - d[1] * u(side),
      c[1] + d[1] * u(along) + d[0] * u(side),
    ]);

  /**
   * Where she left: her shadow, body-wide, cut along the way she went. The
   * halves slip apart and narrow to slivers, `k` 0..1, steel on the cut.
   * @param {Pt} from @param {Pt} to @param {number} k
   */
  const left = (from, to, k) => {
    const d = dir(from, to);
    const a = k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5;
    const r = BODY - 1;
    let s = "";
    for (const side of [1, -1]) {
      const slip = side * (1 + SLIP * k);
      /** @type {Pt[]} */
      const half = [];
      for (let i = 0; i <= 14; i += 1) {
        const w = (Math.PI * i) / 14;
        half.push(
          off(
            from,
            d,
            Math.cos(w) * r + side * SLIP * k,
            slip + side * Math.sin(w) * r * (1 - 0.7 * k),
          ),
        );
      }
      s +=
        poly(
          half,
          SHADOW.cast,
          0.92 * a,
          `stroke="${STEEL.motion}" stroke-width="${f(u(0.6))}" stroke-opacity="${f(0.8 * a)}" stroke-linejoin="round"`,
        ) + line([half[0], half[14]], STEEL.edge, u(1), 0.95 * a);
    }
    return s;
  };

  /**
   * Where she lands: the two halves shut on her from either side of the way
   * she came, thin shells closing on her rim, steel on the inner edge.
   * @param {Pt} from @param {Pt} to @param {number} k
   */
  const shut = (from, to, k) => {
    const d = dir(from, to);
    const close = Math.min(1, k / 0.45);
    const a = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55;
    const out = 1 + SHUT * (1 - close);
    let s = "";
    for (const side of [1, -1]) {
      /** @type {Pt[]} */
      const inner = [];
      /** @type {Pt[]} */
      const outer = [];
      for (let i = 0; i <= 14; i += 1) {
        const w = Math.PI * (0.12 + (0.76 * i) / 14);
        const thick = SHELL * Math.sin((Math.PI * i) / 14);
        const at = (/** @type {number} */ r) =>
          off(to, d, Math.cos(w) * r, side * (Math.sin(w) * r));
        inner.push(at(BODY + out));
        outer.push(at(BODY + out + thick));
      }
      s +=
        poly(
          [...inner, ...outer.reverse()],
          SHADOW.cast,
          0.95 * a,
          `stroke="${STEEL.motion}" stroke-width="${f(u(0.5))}" stroke-opacity="${f(0.8 * a)}" stroke-linejoin="round"`,
        ) + line(inner, STEEL.edge, u(0.8), 0.95 * a);
    }
    return s;
  };

  /** Both ends of a step. @param {Pt} from @param {Pt} to @param {number} k */
  const step = (from, to, k) => left(from, to, k) + shut(from, to, k);

  return { left, shut, step };
}

/**
 * @param {number} S px per unit
 */
export function steelStepVocab(S) {
  const G = steelHexVocab(S);
  const T = steelThrownVocab(S);
  const { left, shut, step } = steelStep(S);
  const { u, BODY, STEEL, SHADOW, dir, rot, add, scarPlace, star } = G;
  const RIM_W = 0.5;

  // ---- the three scars ----------------------------------------------------------------------

  /** A link's half width and half length on its centre line, and its iron, u. */
  const LINK_X = 1.9;
  const LINK_Y = 2.6;
  const LINK_W = 1.3;
  /** From one link's middle to the next, u. */
  const LINK_STEP = 4.6;

  /** A link hung `out` u off the cut's middle, along the normal. @param {{ p: Pt, t: Pt, n: Pt }} P */
  const link = (P, /** @type {number} */ out, a = 1) => {
    const c = add(P.p, P.n, u(out));
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 16; i += 1) {
      const w = (Math.PI * 2 * i) / 16;
      pts.push(add(add(c, P.t, u(Math.cos(w) * LINK_X)), P.n, u(Math.sin(w) * LINK_Y)));
    }
    return (
      line(pts, STEEL.motion, u(LINK_W + 2 * RIM_W), 0.9 * a) + line(pts, SHADOW.cast, u(LINK_W), a)
    );
  };

  /** The tooth: a curved charcoal wedge on `root`, `len` u along `d`, its last third steel. @param {Pt} root @param {Pt} d @param {number} len */
  const tooth = (root, d, len, a = 1) => {
    const side = rot(d, Math.PI / 2);
    const at = (/** @type {number} */ x, /** @type {number} */ y) =>
      add(add(root, d, u(x)), side, u(y));
    const tip = at(len, 1.6);
    const rim = `stroke="${STEEL.motion}" stroke-width="${f(u(2 * RIM_W))}" stroke-opacity="${f(0.9 * a)}" stroke-linejoin="round" paint-order="stroke"`;
    return (
      poly(
        [at(0, 2), at(len * 0.45, 2.3), tip, at(len * 0.5, -0.6), at(0, -2)],
        SHADOW.cast,
        a,
        rim,
      ) + poly([at(len * 0.6, 2.1), tip, at(len * 0.62, 0)], STEEL.edge, a)
    );
  };
  const TOOTH = 7;

  /**
   * The scar of any of the fourteen: G's eleven are G's; H's three are G's
   * cut with the link, two links or the tooth hung under it, laid first so
   * the cut covers the joint. `k` 0..1 is the landing. @param {Pt} t @param {string} id
   * @param {{ slot?: number, k?: number, moving?: Pt, a?: number }} [o]
   */
  const stepScar = (t, id, o = {}) => {
    const cut = G.scar(t, /** @type {typeof DEADLY_HEXES[number]} */ (id), o);
    const k = o.k ?? 1;
    const a = (o.a ?? 1) * Math.max(0, Math.min(1, (k - 0.6) / 0.3));
    if (a === 0) return cut;
    const P = scarPlace(t, o.slot ?? 1);
    if (id === "dark-prison") return link(P, 3.6, a) + cut;
    if (id === "shadow-prison") {
      const m = add(P.p, P.n, u(2.2));
      return (
        link(P, 3.6 + LINK_STEP, a) +
        link(P, 3.6, a) +
        cut +
        line([add(m, P.t, u(1.6)), add(m, P.t, -u(1.6))], STEEL.eliteGold, u(0.35), a)
      );
    }
    if (id === "shadow-fang") return tooth(add(P.p, P.n, u(0.8)), P.n, TOOTH, a) + cut;
    return cut;
  };

  /** Every scar a foe wears, `ids` in slot order (`allScarsOf`). @param {Pt} t @param {readonly string[]} ids @param {{ moving?: Pt, a?: number }} [o] */
  const allScars = (t, ids, o = {}) =>
    ids.map((id, i) => stepScar(t, id, { ...o, slot: i + 1 })).join("");

  /**
   * Shadow Fang's end, any end: the tooth turned in and driven through the
   * rim, a spark where it crosses, the cut fading under it. @param {Pt} t
   * @param {number} slot @param {number} k
   */
  const fangStrike = (t, slot, k = 0.4) => {
    const P = scarPlace(t, slot);
    const inward = /** @type {Pt} */ ([-P.n[0], -P.n[1]]);
    const a = k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5;
    const drive = 6 * Math.min(1, k * 2.5);
    const root = add(P.p, P.n, u(4 - drive));
    const rim = add(P.p, inward, u(4.6));
    return (
      G.scar(
        t,
        /** @type {typeof DEADLY_HEXES[number]} */ (/** @type {string} */ ("shadow-fang")),
        { slot, a: Math.max(0.15, a) },
      ) +
      tooth(root, inward, TOOTH + 3, a) +
      (k >= 0.25 ? star(rim, u(3), STEEL.spark, a) : "")
    );
  };

  // ---- the signet ---------------------------------------------------------------------------

  /** Where the band sits on the main dagger at rest: `up` u from the grip along the blade. @param {Pt} c @param {Pt} t */
  const bandAt = (c, t) => {
    const h = G.hand(c, t);
    const d = rot(dir(c, t), 2.5);
    return { p: add(h, d, u(4.6)), d };
  };

  /**
   * The band at cast progress `k`: an iron ring closing on the blade, the
   * gold line lengthening in the iron; `red` is Sadist's, the blood taken.
   * @param {Pt} c @param {Pt} t @param {number} k @param {{ red?: boolean, a?: number }} [o]
   */
  const band = (c, t, k, o = {}) => {
    const { p, d } = bandAt(c, t);
    const side = rot(d, Math.PI / 2);
    const a = o.a ?? 1;
    let s = "";
    if (k < 1)
      s +=
        `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(u(9 - 5.5 * k))}" fill="none" stroke="${STEEL.iron}" stroke-width="${f(u(2))}" stroke-opacity="${f(0.8 * a)}"/>` +
        `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(u(9 - 5.5 * k))}" fill="none" stroke="${STEEL.steel}" stroke-width="${f(u(0.9))}" stroke-opacity="${f(a)}"/>`;
    s += line([add(p, side, u(2.8)), add(p, side, -u(2.8))], STEEL.iron, u(4), a, "", "butt");
    s += line(
      [add(p, side, u(2.4 * k)), add(p, side, -u(2.4 * k))],
      o.red ? STEEL.wound : STEEL.gold,
      u(1.4),
      a,
      "",
      "butt",
    );
    return s;
  };

  /** The brand on the foe's near side: the band's mark, an iron ring with the line across it. @param {Pt} t @param {Pt} c */
  const brandAt = (t, c, /** @type {Pt[]} */ others = []) => G.landing(t, c, "main", others);
  const BRAND = 3.6;
  /** @param {Pt} t @param {Pt} c @param {{ a?: number, others?: Pt[] }} [o] */
  const brand = (t, c, o = {}) => {
    const L = brandAt(t, c, o.others);
    if (!L.clear) return "";
    const a = o.a ?? 1;
    const [x, y] = L.p;
    const n = /** @type {Pt} */ ([Math.cos(L.a), Math.sin(L.a)]);
    const side = rot(n, Math.PI / 2);
    return (
      disc(x, y, u(BRAND + 1), STEEL.iron, a) +
      disc(x, y, u(BRAND), SHADOW.cast, a) +
      `<circle cx="${f(x)}" cy="${f(y)}" r="${f(u(BRAND))}" fill="none" stroke="${STEEL.steel}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(a)}"/>` +
      line([add(L.p, side, u(2.6)), add(L.p, side, -u(2.6))], STEEL.gold, u(1.4), a, "", "butt")
    );
  };

  /** Toxic Shock: the poison forced out, three beads and their tracks thrown off the brand. @param {Pt} t @param {Pt} c @param {string} green @param {number} k */
  const shock = (t, c, green, k = 0.5) => {
    const L = brandAt(t, c);
    if (!L.clear) return "";
    const a = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
    let s = "";
    for (const w of [-0.75, 0, 0.75]) {
      const d = /** @type {Pt} */ ([Math.cos(L.a + w), Math.sin(L.a + w)]);
      const p = add(L.p, d, u(BRAND + 3 + 6 * k));
      s +=
        line([add(L.p, d, u(BRAND + 0.5)), p], SHADOW.cast, u(1.4), a) +
        disc(p[0], p[1], u(2.1), SHADOW.cast, a) +
        disc(p[0], p[1], u(1.5), green, a);
    }
    return s + brand(t, c, { a });
  };

  /** Shadows: two shadows struck back through the body behind the brand; four, longer, on a Blind foe. @param {Pt} t @param {Pt} c @param {{ blind?: boolean, a?: number }} [o] */
  const shadows = (t, c, o = {}) => {
    const L = brandAt(t, c);
    if (!L.clear) return "";
    const a = o.a ?? 1;
    const inward = /** @type {Pt} */ ([-Math.cos(L.a), -Math.sin(L.a)]);
    let s = "";
    const cuts = /** @type {Pt[]} */ (
      o.blind
        ? [
            [-0.62, 15],
            [-0.21, 20],
            [0.21, 20],
            [0.62, 15],
          ]
        : [
            [-0.3, 11],
            [0.3, 11],
          ]
    );
    for (const [w, len] of cuts) {
      const d = rot(inward, w);
      const side = rot(d, Math.PI / 2);
      s += poly(
        [add(L.p, side, u(1.9)), add(L.p, d, u(len + 2)), add(L.p, side, -u(1.9))],
        SHADOW.cast,
        a,
        `stroke="${STEEL.edge}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(a)}" stroke-linejoin="round"`,
      );
    }
    return s + brand(t, c, { a });
  };

  /** Deadly Corruption: F's ghost of the dual under the brand, the stain run into the body from it. @param {Pt} t @param {Pt} c @param {{ a?: number }} [o] */
  const corruption = (t, c, o = {}) => {
    const L = brandAt(t, c);
    if (!L.clear) return "";
    const a = o.a ?? 1;
    const inward = /** @type {Pt} */ ([-Math.cos(L.a), -Math.sin(L.a)]);
    let s = T.dualGhost(t, c, { a });
    for (const [w, len] of [
      [-0.8, 9],
      [0, 13],
      [0.8, 9],
    ]) {
      const d = rot(inward, w);
      const mid = add(add(L.p, d, u(len * 0.55)), rot(d, Math.PI / 2), u(1.5));
      const end = add(L.p, d, u(len));
      s +=
        line([L.p, mid, end], STEEL.stain, u(2.4), a) +
        line([L.p, mid, end], STEEL.wound, u(0.9), a);
    }
    return s + brand(t, c, { a });
  };

  /** Sadist's gain on her: the band's line red, beads drawn into it. @param {Pt} c @param {Pt} t @param {number} k */
  const sadist = (c, t, k = 0.4) => {
    const { p } = bandAt(c, t);
    const a = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
    let s = "";
    for (const w of [2.2, 3.1, 4]) {
      const d = /** @type {Pt} */ ([Math.cos(w), Math.sin(w)]);
      const q = add(p, [-d[0], -d[1]], u(4 + 8 * (1 - k)));
      const far = add(q, [-d[0], -d[1]], u(4));
      s +=
        line([q, far], STEEL.wound, u(1.2), 0.8 * a) +
        disc(q[0], q[1], u(1.8), STEEL.stain, a) +
        disc(q[0], q[1], u(1.2), STEEL.wound, a);
    }
    return s + band(c, t, 1, { red: true, a });
  };

  // ---- hers ---------------------------------------------------------------------------------

  /** The open hand's place: her right shoulder, G's haste mirrored, at the scars' and hones' radius. */
  const PALM_AT = -0.6;
  /**
   * Way of the Empty Palm worn: D's hand at her right shoulder, half open
   * and still, over a gold hairline; `lit` opens it whole with A's edge
   * under it while an off-hand or a dual is in her hands. @param {Pt} c
   * @param {{ lit?: boolean, k?: number, a?: number }} [o]
   */
  const emptyPalm = (c, o = {}) => {
    const p = G.on(c, u(BODY + G.HONE_OUT), PALM_AT);
    const a = o.a ?? 1;
    const base = add(p, [0, 1], u(4.4));
    return (
      `<g opacity="${f(a)}">` +
      (o.lit ? disc(p[0], p[1] - u(1), u(6), STEEL.edge, 0.35) : "") +
      T.palm(p, { open: (o.lit ? 1 : 0.35) * (o.k ?? 1), thumb: 1 }) +
      line([add(base, [1, 0], u(2.8)), add(base, [1, 0], -u(2.8))], STEEL.eliteGold, u(0.7), 1) +
      `</g>`
    );
  };

  /**
   * Deadly Paradox worn, on both daggers: `bound` is the first 10 s, two
   * turns of charcoal cord round each blade; after it the cord is loose,
   * one end off the grip. `quick` streaks it while she casts an Assassin's skill.
   * @param {Pt} c @param {Pt} t @param {{ bound?: boolean, quick?: boolean, a?: number }} [o]
   */
  const paradox = (c, t, o = {}) => {
    const a = o.a ?? 1;
    const bound = o.bound ?? true;
    let s = "";
    for (const which of /** @type {const} */ (["main", "off"])) {
      const h = which === "main" ? G.hand(c, t) : G.offHand(c, t);
      const d = rot(dir(c, t), which === "main" ? 2.5 : -2.5);
      const side = rot(d, Math.PI / 2);
      const cord = (/** @type {Pt[]} */ pts) =>
        line(pts, STEEL.motion, u(2.5), 0.95 * a) + line(pts, SHADOW.cast, u(1.5), a);
      if (bound) {
        for (const x of [2.6, 5.8]) {
          const m = add(h, d, u(x));
          s += cord([add(add(m, side, u(2.6)), d, u(1)), add(add(m, side, -u(2.6)), d, -u(1))]);
        }
      } else {
        const m = add(h, d, u(1.8));
        s += cord([m, add(m, [0, 1], u(4)), add(add(m, [0, 1], u(7)), d, u(1.6))]);
      }
      if (o.quick) {
        const back = rot(dir(c, t), Math.PI);
        for (const y of [-2.4, 2.4]) {
          const q = add(add(h, side, u(y)), back, u(5));
          s += line([q, add(q, back, u(6))], STEEL.edge, u(1), 0.85 * a);
        }
      }
    }
    return s;
  };

  return {
    ...G,
    palm: T.palm,
    dualGhost: T.dualGhost,
    drop: T.drop,
    impale: T.impale,
    left,
    shut,
    step,
    stepScar,
    allScars,
    fangStrike,
    band,
    brand,
    shock,
    shadows,
    corruption,
    sadist,
    emptyPalm,
    paradox,
  };
}
