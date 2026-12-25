// Steel tether vocabulary for the board K study (#6013, epic #5273): the
// Assassin's twelve with no attribute. Stacks on the way vocabulary (J: the
// shade, the tie) and through it on I, H, G, E, D and A. Nothing is copied.
//
// - the tethers, worn on her: J's shade cut in two along its length, steel on
//   the seam. She will go back.
//     aura-of-displacement, shadow-meld  both halves, the elite hairline
//     recall        one half; the other, an outline, is with the ally
//     shadow-walk   a stance: J's tie on the band, and no stride
// - the swap: H's step twice, one each way.
// - the slice, Steel's strip: the brass ring cut out in square pieces.
// - the parings, the same knife on her own rim: her conditions.
// - the fault, Steel's knockdown: the foe's shadow broken across on the
//   ground, the halves shoved past each other; in small, a scar's tip.

import { f, line, poly } from "./skill-signature-study-lib.mjs";
import { SCARS_MOST } from "./steel-hex-vocab.mjs";
import { SHADOW_ORDER } from "./steel-shadow-vocab.mjs";
import { SHADES_MOST, SHADOW_WAYS, steelWayVocab } from "./steel-way-vocab.mjs";

/** @typedef {[number, number]} Pt */

/** The three tethers worn as a shade, in place order. */
export const TETHERS = /** @type {const} */ (["aura-of-displacement", "shadow-meld", "recall"]);

/** Every shade in place order: the tethers, then J's six. */
export const TETHER_ORDER = /** @type {readonly string[]} */ ([...TETHERS, ...SHADOW_WAYS]);

/** Which shades a body shows, in place order: J's `shadesOf` over the nine. @param {readonly string[]} worn */
export const tethersOf = (worn) =>
  TETHER_ORDER.filter((id) => worn.includes(id)).slice(
    0,
    SHADES_MOST - (worn.includes("siphon-speed") ? 1 : 0),
  );

/** The nineteen scars in slot order: I's eighteen as they are, then the fault, so no slot moves. */
export const FAULT_ORDER = /** @type {readonly string[]} */ ([
  ...SHADOW_ORDER,
  "mark-of-instability",
]);

/** Which scars a body shows, in slot order. @param {readonly string[]} worn */
export const faultScarsOf = (worn) =>
  FAULT_ORDER.filter((id) => worn.includes(id)).slice(0, SCARS_MOST);

/** How many pieces a strip or a paring shows at most. */
export const PIECES_MOST = 4;

/** @param {number} S px per unit */
export function steelTetherVocab(S) {
  const J = steelWayVocab(S);
  const { u, BODY, STEEL, SHADOW, dir, rot, add, on, scarPlace, shadePlace } = J;
  const rimmed = (a = 1, w = 0.5) =>
    `stroke="${STEEL.motion}" stroke-width="${f(u(2 * w))}" stroke-opacity="${f(0.9 * a)}" stroke-linejoin="round" paint-order="stroke"`;
  /** @param {Pt} c @param {number} r u @param {number} a0 @param {number} a1 */
  const arc = (c, r, a0, a1, n = 10) =>
    Array.from({ length: n + 1 }, (_, i) => on(c, u(r), a0 + ((a1 - a0) * i) / n));
  /** Held to `hold`, then gone by 1. @param {number} k */
  const fade = (k, hold = 0.6) => (k < hold ? 1 : 1 - (k - hold) / (1 - hold));

  // ---- the tethers --------------------------------------------------------------------------

  /** The split shade: J's half length, a half's width at its middle, the gap between, how far each half slips. */
  const HALF_LEN = 4.7;
  const HALF_W = 2.6;
  const HALF_GAP = 0.8;
  const HALF_SLIP = 1.3;

  /**
   * One of the three at place `i`: the shade parted along her side, the
   * halves slipped past each other. @param {Pt} c @param {string} id
   * @param {{ i?: number, a?: number }} [o]
   */
  const tetherShade = (c, id, o = {}) => {
    const { p, t, n } = shadePlace(c, o.i ?? 0);
    let s = "";
    for (const w of [-1, 1]) {
      const at = (/** @type {number} */ x, /** @type {number} */ y) =>
        add(add(p, t, u(x + w * HALF_SLIP)), n, u(w * (y + HALF_GAP)));
      const back = Array.from({ length: 11 }, (_, i) => {
        const q = (Math.PI * i) / 10;
        return at(Math.cos(q) * HALF_LEN, Math.sin(q) * HALF_W);
      });
      if (id === "recall" && w === 1) {
        s +=
          line([...back, back[0]], SHADOW.cast, u(2.2), 0.8) +
          line([...back, back[0]], STEEL.motion, u(0.9), 1);
        continue;
      }
      s +=
        poly(back, SHADOW.cast, 1, rimmed(1, 0.6)) + line([back[0], back[10]], STEEL.edge, u(1), 1);
      if (id !== "recall" && w === 1)
        s += line([at(-2.6, 1.5), at(2.6, 1.5)], STEEL.eliteGold, u(0.6), 1);
    }
    return o.a === undefined ? s : `<g opacity="${f(o.a)}">${s}</g>`;
  };

  /** Every shade a body wears, the tethers first. @param {Pt} c @param {readonly string[]} worn @param {{ live?: boolean, a?: number }} [o] */
  const tethers = (c, worn, o = {}) =>
    tethersOf(worn)
      .map((id, i) =>
        TETHERS.some((e) => e === id)
          ? tetherShade(c, id, { i, a: o.a })
          : J.shade(c, id, { i, live: o.live, a: o.a }),
      )
      .join("");

  /** Shadow Walk on the renderer's band: the tie at her back, standing or running. @param {Pt} c @param {Pt} v */
  const walk = (c, v) => J.tie(c, v, false);

  // ---- the swap -----------------------------------------------------------------------------

  /** The ground of a swap: a cut under each of the two, along one line. @param {Pt} a @param {Pt} b @param {number} k */
  const swapLeft = (a, b, k) => J.left(a, b, k) + J.left(b, a, k);
  /** The air of it: the shells on each. @param {Pt} a @param {Pt} b @param {number} k */
  const swapShut = (a, b, k) => J.shut(a, b, k) + J.shut(b, a, k);

  // ---- the strip ----------------------------------------------------------------------------

  /** The renderer's ring, off the rim; the half angle of one piece; where up to four are cut, off the way she looks. */
  const RING = 3.25;
  const PIECE = 0.4;
  const CUTS = /** @type {const} */ ([0.95, -0.95, 2.2, -2.2]);

  /**
   * One piece of the ring round `t` at angle `m`: the notch it leaves, and
   * the piece flung outward, square ends in steel. @param {Pt} t @param {number} m @param {number} h half angle @param {number} k @param {boolean} notch
   */
  const piece = (t, m, h, k, notch) => {
    const a = fade(k);
    const go = 3 * Math.min(1, k / 0.5);
    const c = on(t, u(go), m);
    const tick = (/** @type {Pt} */ o, /** @type {number} */ w) => [
      on(o, u(BODY + RING - 2), w),
      on(o, u(BODY + RING + 2), w),
    ];
    let s = "";
    if (notch) s += line(arc(t, BODY + RING, m - h, m + h), SHADOW.cast, u(2.6), a, "", "butt");
    s +=
      line(arc(c, BODY + RING, m - h - 0.03, m + h + 0.03), SHADOW.cast, u(3.8), a, "", "butt") +
      line(arc(c, BODY + RING, m - h, m + h), STEEL.enchantBrass, u(2.2), a, "", "butt");
    for (const w of [m - h, m + h])
      s += line(tick(c, w), SHADOW.cast, u(2), a) + line(tick(c, w), STEEL.edge, u(1.1), a);
    return s;
  };

  /**
   * `n` enchantments cut off the foe at `t` by her at `c`: a piece each, four
   * at most. `k` 0..1 over 300 ms. @param {Pt} t @param {Pt} c @param {number} n @param {number} k
   */
  const slice = (t, c, n, k = 0.4) => {
    const d = dir(c, t);
    const m = Math.atan2(d[1], d[0]);
    return CUTS.slice(0, Math.min(n, PIECES_MOST))
      .map((w) => piece(t, m + w, PIECE, k, true))
      .join("");
  };

  /**
   * Assault Enchantments: the whole ring in four quarters under two crossed
   * cuts, the elite hairline along one. @param {Pt} t @param {Pt} c @param {number} k
   */
  const sliceAll = (t, c, k = 0.4) => {
    const d = dir(c, t);
    const m = Math.atan2(d[1], d[0]);
    const a = fade(k);
    let s = "";
    for (let i = 0; i < 4; i += 1) s += piece(t, m + (i * Math.PI) / 2, 0.6, k, false);
    for (const w of [1, -1]) {
      const e = rot(d, (w * Math.PI) / 4);
      const side = rot(e, Math.PI / 2);
      const r = BODY + 6;
      const cut = [add(t, e, -u(r)), add(t, side, u(1.5)), add(t, e, u(r)), add(t, side, -u(1.5))];
      s +=
        poly(cut, SHADOW.cast, a, rimmed(a, 0.5)) +
        line([add(t, e, -u(r - 2)), add(t, e, u(r - 2))], STEEL.edge, u(1), a);
      if (w === 1) {
        const off = add(t, side, u(2.7));
        s += line([add(off, e, -u(8)), add(off, e, u(8))], STEEL.eliteGold, u(0.6), a);
      }
    }
    return s;
  };

  /**
   * Signet of Malice on her: `n` parings cut off her own rim, one for each
   * condition gone, four at most. `k` 0..1 over 300 ms.
   * @param {Pt} c @param {number} n @param {number} k
   */
  const parings = (c, n, k = 0.4) => {
    const a = fade(k);
    const go = 1 + 4 * Math.min(1, k / 0.5);
    let s = "";
    for (const m of [-0.75, -2.4, 0.75, 2.4].slice(0, Math.min(n, PIECES_MOST))) {
      const o = on(c, u(go), m);
      const inner = arc(o, BODY - 1, m - 0.42, m + 0.42);
      const outer = Array.from({ length: 11 }, (_, i) =>
        on(o, u(BODY - 1 + 3.4 * Math.sin((Math.PI * i) / 10)), m + 0.42 - 0.084 * i),
      );
      s +=
        poly([...inner, ...outer], SHADOW.cast, a, rimmed(a, 0.6)) +
        line(inner, STEEL.edge, u(1), a);
    }
    return s;
  };

  // ---- the fault ----------------------------------------------------------------------------

  /** The fault's seam on the screen, across the body whoever struck; its radius off the rim. */
  const FAULT_D = /** @type {Pt} */ ([Math.cos(-0.6), Math.sin(-0.6)]);
  const FAULT_OUT = 7;

  /** The seam's bends, share of the radius along and across it: the same broken edge on both halves. */
  const JAG = /** @type {readonly Pt[]} */ ([
    [-1, 0],
    [-0.62, 0.13],
    [-0.4, -0.12],
    [0.02, 0.1],
    [0.3, -0.13],
    [0.66, 0.08],
    [1, 0],
  ]);

  /** A disc `r` u wide broken along `d`, the halves `slip` u past each other. @param {Pt} c @param {Pt} d @param {number} r */
  const broken = (c, d, r, /** @type {number} */ slip, a = 1, edge = 1.2) => {
    const side = rot(d, Math.PI / 2);
    let s = "";
    for (const w of [1, -1]) {
      const m = add(add(c, d, w * u(slip)), side, w * u(slip * 0.4));
      const at = (/** @type {number} */ x, /** @type {number} */ y) =>
        add(add(m, d, u(x)), side, u(y));
      const seam = JAG.map(([x, y]) => at(x * r, y * r));
      const rim = Array.from({ length: 15 }, (_, i) => {
        const q = (Math.PI * i) / 14;
        return at(Math.cos(q) * r, w * Math.sin(q) * r);
      });
      s +=
        poly([...seam, ...rim], SHADOW.cast, 0.92 * a, rimmed(a, 0.5)) +
        line(seam, STEEL.edge, u(edge), a);
    }
    return s;
  };

  /**
   * The fault under a foe knocked down, on the ground: broken by 150 ms, held,
   * gone at the end. `k` 0..1 over 800 ms. @param {Pt} t @param {number} k
   */
  const fault = (t, k = 0.5) =>
    broken(t, FAULT_D, BODY + FAULT_OUT, 0.8 + 4 * Math.min(1, k / 0.19), fade(k, 0.7));

  /**
   * The scar of any of the nineteen: I's eighteen are theirs; the last is G's
   * cut with the fault in small hung under it. @param {Pt} t @param {string} id
   * @param {{ slot?: number, k?: number, moving?: Pt, a?: number, lit?: boolean }} [o]
   */
  const faultScar = (t, id, o = {}) => {
    const cut = J.shadowScar(t, id, o);
    if (id !== "mark-of-instability") return cut;
    const a = (o.a ?? 1) * Math.max(0, Math.min(1, ((o.k ?? 1) - 0.8) / 0.2));
    if (a === 0) return cut;
    const P = scarPlace(t, o.slot ?? 1);
    return broken(add(P.p, P.n, u(5)), P.t, 3, 1.1, a, 0.9) + cut;
  };

  /** Every scar a foe wears, `ids` in slot order (`faultScarsOf`). @param {Pt} t @param {readonly string[]} ids @param {{ moving?: Pt, a?: number }} [o] */
  const faultScars = (t, ids, o = {}) =>
    ids
      .map((id, i) =>
        faultScar(t, id, { ...o, slot: i + 1, lit: id === "shadowy-burden" && ids.length === 1 }),
      )
      .join("");

  return {
    ...J,
    tetherShade,
    tethers,
    walk,
    swapLeft,
    swapShut,
    slice,
    sliceAll,
    parings,
    fault,
    faultScar,
    faultScars,
  };
}
