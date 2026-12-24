// The Assassin's Critical Strikes kit for the #5273 study boards: board E, the
// crit wards (docs/art/5273-steel-crit-wards-study.md): the enchantments,
// the stance and the hex she wears while her daggers work. It stacks on board
// D (`steelCritVocab`, and through it C's eye and palm, B's duals and A's
// whole dagger kit) and adds only what a worn critical needs:
//
// - THE HONE: the worn mark, one shape for the board. A short bright stroke of
//   A's edge laid along her rim, 7.5 u long, with the critical's charcoal under
//   it: the blade's edge kept keen, and the shadow a critical throws (D's
//   run-through) waiting on her own rim. It sits down and to the RIGHT of her
//   bottom, 0.45 rad off it, the near mirror of Critical Eye's lower left. It
//   is screen-fixed and never slides: each ward draws its own hone at its
//   place in `wardsOf`, the elite first, then the wards with a beat, then the
//   silent ones, 0.5 rad apart up the right side; a fourth is not drawn.
// - THE KINDS: what the ward does is told on the stroke, never by a second
//   shape. `edge` is the plain hone (+crit); `haste` a grey motion stroke
//   inside it (faster); `twin` two edges (the double strike); `drop` a bead of
//   wound red at the leading end (Bleeding); `cross` the edge turned out
//   across the rim (the block); `dark` a charcoal stroke with the hairline
//   and no edge (the strip); `notch` a nick across the edge (the cleanse).
//   An elite ward carries A's gold hairline along the stroke's outer side.
// - THE FLARE: the hone lit, 300 ms, A's spark over the edge and a soft halo.
//   It plays on `firedAt` (the bearer's last message under the ward's own
//   skill, a hook the slice adds beside `backfiredAt`), and on a block.
// - THE PULSE: a bright run along the stroke, 300 ms, D-chant's renewal
//   language: Critical Defenses' refresh, keyed on `renewedAt`.
// - THE SEEP: the hex's mark on the foe. The hone's charcoal alone, no edge,
//   on the foe's lower right rim; a bead of wound red at its end while the
//   foe holds any condition, so the picture says whether the hex bites.
//
// Nothing here is a dagger attack, a star, a ring, a halo or a cue: those stay
// the renderer's and D's. Every length is in units (u); `S` scales to pixels.

import { disc, f, line } from "./skill-signature-study-lib.mjs";
import { steelCritVocab } from "./steel-crit-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {"edge" | "haste" | "twin" | "drop" | "cross" | "dark" | "notch"} HoneKind */

/**
 * The eight self wards of board E in place order: the elites first (a bar
 * holds one, so at most one is worn), then the wards with a beat to show,
 * then the silent ones. The first place is the one never covered by a
 * neighbour's bars, so the mark that matters most takes it.
 */
export const CRIT_WARDS = /** @type {const} */ ([
  "way-of-the-assassin",
  "locusts-fury",
  "dark-apostasy",
  "critical-defenses",
  "assassins-remedy",
  "sharpen-daggers",
  "way-of-the-master",
  "deadly-haste",
]);

/** What each ward's hone carries, and whether it has the hairline. */
export const WARD_KIND =
  /** @type {Record<(typeof CRIT_WARDS)[number], { kind: HoneKind, elite: boolean, haste?: boolean }>} */ ({
    "assassins-remedy": { kind: "notch", elite: false },
    "critical-defenses": { kind: "cross", elite: false },
    "dark-apostasy": { kind: "dark", elite: true },
    "deadly-haste": { kind: "haste", elite: false },
    "locusts-fury": { kind: "twin", elite: true },
    "sharpen-daggers": { kind: "drop", elite: false },
    "way-of-the-assassin": { kind: "edge", elite: true, haste: true },
    "way-of-the-master": { kind: "edge", elite: false },
  });

/** How many hones one body shows. */
export const HONES_MOST = 3;

/**
 * The wards a body shows, in place order: `CRIT_WARDS` filtered to those in
 * `worn`, the first three. No art owns the row: each ward's art finds its
 * own index here and draws its own hone there, since a frame carries only
 * its own status's beats.
 * @param {readonly string[]} worn
 */
export const wardsOf = (worn) => CRIT_WARDS.filter((id) => worn.includes(id)).slice(0, HONES_MOST);

/** @param {number} S px per unit */
export const steelCritWardVocab = (S) => {
  const D = steelCritVocab(S);
  const { u, BODY, STEEL, SHADOW, rot, add, on, inBand } = D;

  // ---- the hone's place ---------------------------------------------------------------------

  /**
   * Down and to the right of the bottom, 0.45 rad off it: the near mirror of
   * Critical Eye's 0.65 rad left, pulled a little nearer the bottom so the
   * off-hand dagger at rest, which hangs at the lower right when she faces
   * right, crosses it less often.
   */
  const HONE_AT = Math.PI / 2 - 0.45;
  /** Each further hone sits this much further round, up the right side (7.5 u strokes at r+4.6 leave 1.3 u between). */
  const HONE_STEP = 0.5;
  /** How far off the rim the stroke's middle sits, u: past the renderer's enchantment ring, so the edge is never on brass. */
  const HONE_OUT = 4.6;
  /** The stroke, u: its length and the edge's width; the charcoal under it is wider. */
  const HONE_LEN = 7.5;
  const EDGE_W = 1.3;
  const CHAR_W = 2.6;

  /**
   * Where hone `i` of a body at `c` sits: its middle, the tangent along it
   * (clockwise, the leading end up the right side) and the outward normal.
   * Fixed: the frame names no neighbour, so nothing slides. A neighbour's
   * bars may cover a hone (`honeCovered`); it shows again when they part.
   * @param {Pt} c @param {number} i
   * @returns {{ p: Pt, t: Pt, n: Pt, a: number }}
   */
  const honePlace = (c, i = 0) => {
    const a = HONE_AT - i * HONE_STEP;
    const p = on(c, u(BODY + HONE_OUT), a);
    const n = /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
    const t = rot(n, -Math.PI / 2);
    return { p, t, n, a };
  };

  /**
   * Whether either end of the hone at `P` lies in the bar band of any of
   * `bodies` (the stances' band test): the measurement in the study script.
   * @param {{ p: Pt, t: Pt }} P @param {Pt[]} bodies
   */
  const honeCovered = (P, bodies) => {
    const ends = [add(P.p, P.t, u(HONE_LEN / 2)), add(P.p, P.t, -u(HONE_LEN / 2))];
    return bodies.some((b) => ends.some((e) => inBand(e, b, u(CHAR_W))));
  };

  // ---- the hone --------------------------------------------------------------------------------

  /** A stroke of `len` along `t` through `p`, pushed `out` along `n`. */
  const stroke = (
    /** @type {Pt} */ p,
    /** @type {Pt} */ t,
    /** @type {Pt} */ n,
    /** @type {number} */ len,
    /** @type {number} */ out,
    /** @type {string} */ fill,
    /** @type {number} */ w,
    a = 1,
  ) => {
    const m = add(p, n, u(out));
    return line([add(m, t, u(len / 2)), add(m, t, -u(len / 2))], fill, u(w), a);
  };

  /**
   * The hone: the worn mark of one ward at place `P`. `kind` says what sits
   * on the stroke, `elite` adds the hairline, `lit` 0..1 is the flare (the
   * edge gone to spark, a halo rising and going), `pulse` 0..1 the bright run
   * along the stroke, `dim` the stance's faded state.
   * @param {{ p: Pt, t: Pt, n: Pt }} P
   * @param {{ kind?: HoneKind, elite?: boolean, haste?: boolean, lit?: number, pulse?: number, dim?: number }} [o]
   */
  const hone = (P, o = {}) => {
    const { p, t, n } = P;
    const kind = o.kind ?? "edge";
    const elite = o.elite ?? false;
    const lit = o.lit ?? 0;
    const edge = lit > 0 ? STEEL.spark : STEEL.edge;
    const ew = EDGE_W + (lit > 0 ? 0.4 * Math.sin(lit * Math.PI) : 0);
    let s = "";
    // the glow of a flare, under everything: the stroke's own line, wide and soft
    if (lit > 0) {
      const gw = CHAR_W + 2.2 + 1.6 * Math.sin(lit * Math.PI);
      if (kind === "cross") {
        const m = add(p, n, -u(HONE_OUT - 1.4));
        s += line([m, add(m, n, u(HONE_LEN))], STEEL.edge, u(gw), 0.45 * (1 - lit * 0.6));
      } else s += stroke(p, t, n, HONE_LEN + 1, 0.5, STEEL.edge, gw, 0.45 * (1 - lit * 0.6));
    }
    if (kind === "cross") {
      // the edge turned out across the rim, from r+1.4 to r+8.9: the charcoal beside it, the edge radial
      const m = add(p, n, -u(HONE_OUT - 1.4));
      s += line(
        [add(m, t, u(0.9)), add(add(m, n, u(HONE_LEN)), t, u(0.9))],
        SHADOW.cast,
        u(CHAR_W),
        1,
      );
      s += line([m, add(m, n, u(HONE_LEN))], edge, u(ew + 0.2), 1);
      if (elite)
        s += line(
          [add(m, t, -u(0.8)), add(add(m, n, u(HONE_LEN)), t, -u(0.8))],
          STEEL.eliteGold,
          u(0.35),
          1,
        );
      return s;
    }
    // the charcoal under the stroke, pushed a little outward so it shows past the edge
    const chars = kind === "twin" ? [-0.1, 1.4] : [0.5];
    for (const c of chars) s += stroke(p, t, n, HONE_LEN + 0.6, c, SHADOW.cast, CHAR_W);
    if (kind === "dark") {
      // no edge: a thin dark stroke on the charcoal, the hairline its only light
      s += stroke(p, t, n, HONE_LEN, 0, STEEL.ironDark, EDGE_W + 0.2);
      if (lit > 0) s += stroke(p, t, n, HONE_LEN, 0, STEEL.spark, EDGE_W, 0.85);
    } else if (kind !== "haste") {
      s += stroke(p, t, n, HONE_LEN, 0, edge, ew);
      if (kind === "twin") s += stroke(p, t, n, HONE_LEN, 1.5, edge, ew);
    }
    if (kind === "haste" || o.haste) s += stroke(p, t, n, HONE_LEN - 1.2, -1.5, STEEL.motion, 1.1);
    if (kind === "drop") {
      const e = add(add(p, t, u(HONE_LEN / 2 + 0.9)), n, u(0.2));
      s += disc(e[0], e[1], u(0.95), STEEL.wound, 1) + disc(e[0], e[1], u(0.4), STEEL.stain, 1);
    }
    if (kind === "notch") {
      s += line([add(p, n, u(1.3)), add(p, n, -u(1.3))], edge, u(ew), 1);
    }
    if (elite) s += stroke(p, t, n, HONE_LEN, kind === "twin" ? 2.3 : 1.1, STEEL.eliteGold, 0.35);
    if (o.pulse !== undefined) {
      const k = o.pulse;
      const m = add(p, t, u(-HONE_LEN / 2 + HONE_LEN * k));
      s += line([add(m, t, -u(1.3)), add(m, t, u(1.3))], STEEL.spark, u(ew + 1), 1);
      s += line([add(m, t, -u(2.2)), add(m, t, u(2.2))], STEEL.spark, u(ew + 2.4), 0.35);
    }
    return o.dim !== undefined ? `<g opacity="${f(o.dim)}">${s}</g>` : s;
  };

  /**
   * A ward's hone on the body at `c`: place `i`, fixed. @param {Pt} c
   * @param {(typeof CRIT_WARDS)[number]} id
   * @param {{ i?: number, lit?: number, pulse?: number, dim?: number }} [o]
   */
  const ward = (c, id, o = {}) => {
    const P = honePlace(c, o.i ?? 0);
    return hone(P, { ...WARD_KIND[id], lit: o.lit, pulse: o.pulse, dim: o.dim });
  };

  /**
   * Every ward a body wears, in place order, the first three. @param {Pt} c
   * @param {readonly string[]} worn @param {{ lit?: string, pulse?: string }} [o]
   */
  const wards = (c, worn, o = {}) =>
    wardsOf(worn)
      .map((id, i) =>
        ward(c, id, {
          i,
          lit: o.lit === id ? 0.3 : undefined,
          pulse: o.pulse === id ? 0.5 : undefined,
        }),
      )
      .join("");

  // ---- the hex's mark ------------------------------------------------------------------------

  /** The seep's bead, u. */
  const SEEP_BEAD = 1.3;

  /**
   * Seeping Wound on the foe at `t`: the hone's charcoal alone on its lower
   * right rim, no edge; `conditioned` adds the bead of wound red at the
   * leading end; `k` 0..1 is the landing, the sliver drawn out from nothing.
   * @param {Pt} t @param {{ conditioned?: boolean, k?: number, elite?: boolean }} [o]
   */
  const seep = (t, o = {}) => {
    const P = honePlace(t, 0);
    const k = o.k ?? 1;
    const { p, t: tg, n } = P;
    const len = (HONE_LEN + 0.6) * Math.max(0.12, k);
    let s = stroke(p, tg, n, len, 0.3, SHADOW.cast, CHAR_W + 0.3);
    s += stroke(p, tg, n, len, 0.3, STEEL.ironDark, 0.6, 0.9);
    if (o.elite ?? true) s += stroke(p, tg, n, len, 1.9, STEEL.eliteGold, 0.35);
    if (o.conditioned && k >= 1) {
      const e = add(add(p, tg, u(HONE_LEN / 2 + 1)), n, u(0.3));
      s +=
        disc(e[0], e[1], u(SEEP_BEAD), STEEL.wound, 1) + disc(e[0], e[1], u(0.42), STEEL.stain, 1);
    }
    return s;
  };

  /** The renderer's hex halo over a body, as the study draws it: the open violet hexagon above the bar. @param {Pt} t */
  const hexHalo = (t) => {
    const cx = t[0],
      cy = t[1] - u(BODY + 13) - u(2.1);
    const rx = u(BODY),
      ry = u(BODY * 0.3);
    const pts = [0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      return /** @type {Pt} */ ([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    });
    const seg = (/** @type {number} */ i) =>
      line([pts[i], pts[(i + 1) % 6]], "#a77bff", u(1), 0.95);
    return seg(0) + seg(1) + seg(3) + seg(4);
  };

  return {
    ...D,
    HONE_AT,
    HONE_STEP,
    HONE_OUT,
    HONE_LEN,
    honePlace,
    honeCovered,
    hone,
    ward,
    wards,
    seep,
    hexHalo,
  };
};
