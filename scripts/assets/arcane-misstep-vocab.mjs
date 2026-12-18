// The Arcane marks of Illusion Magic, board B: the misstep. Mesmer slice 4
// of #5273, built on board A's `arcane-illusion-vocab.mjs` (the phantasm,
// the silvered pane, the dispel) and the hex board's kit under it.
//
// Board A's phantasm stands behind the body and feeds on it. This board's
// stands **ahead**: the image is where the foe acts, and what the foe does,
// it does to the image. The attack hexes (Clumsiness, Ineptitude, Wandering
// Eye) are the misstep proper: the swing passes through the ghost ahead, the
// ghost shatters, the pane with it, and the damage is the spark at the head.
// The hexes that stay (Frustration, Fragility, Fevered Dreams, Calculated
// Risk) make the ghost flinch at their trigger and stand again. The passive
// ones (Arcane Conundrum, Confusing Images, Sum of All Fears, Air of
// Disenchantment) only slow the foe or thin its brass, and the ghost ahead
// is the whole tell. Signet of Clumsiness is the one strike here: the hex
// board's strike pane with this board's glyph, no ghost of its own.
import { disc, f, line } from "./skill-signature-study-lib.mjs";
import { arcaneIllusionVocab } from "./arcane-illusion-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {import("./arcane-illusion-vocab.mjs").IllusionMarkOpts} MarkOpts */
/** @typedef {import("./arcane-illusion-vocab.mjs").IllusionGlyph} IllusionGlyph */
/**
 * @typedef {"clumsiness" | "ineptitude" | "signet" | "wandering" | "frustration" | "fragility" | "conundrum" | "confusing" | "fevered" | "sum" | "risk" | "disenchant"} MisstepGlyph
 */

export const arcaneMisstepVocab = (/** @type {number} */ S) => {
  const K = arcaneIllusionVocab(S);
  const { u, BODY, TAU, ARCANE, head, feet, standAt, phantasm, fig, gstroke, gdot, gat, shards } =
    K;
  const R = BODY * S;

  // ---- the twelve glyphs: the phantasm mid-act --------------------------------------

  /** @type {Record<MisstepGlyph, (c: Pt, s: number, a: number) => string>} */
  const GLYPH = {
    // clumsiness: the figure over a step it did not see
    clumsiness: (c, s, a) =>
      fig(c, s, a, 0.2, -0.5) +
      gstroke(
        gat(c, s, [
          [-2.0, 1.9],
          [-0.7, 1.9],
          [-0.3, 1.2],
          [0.1, 1.9],
          [2.0, 1.9],
        ]),
        a,
      ),
    // ineptitude: the figure with a bar across its eyes
    ineptitude: (c, s, a) =>
      fig(c, s, a) +
      gstroke(
        gat(c, s, [
          [-1.7, -1.5],
          [1.7, -1.3],
        ]),
        a,
      ),
    // signet of clumsiness: a small figure inside the signet's diamond
    signet: (c, s, a) =>
      gstroke(
        gat(c, s, [
          [0, -2.5],
          [2.3, 0],
          [0, 2.5],
          [-2.3, 0],
        ]),
        a,
        true,
      ) + fig(c, s * 0.6, a, 0, 0.2),
    // wandering eye: the figure with an eye beside its head
    wandering: (c, s, a) =>
      fig(c, s, a, -0.5, 0.3) +
      gstroke(
        gat(c, s, [
          [0.7, -1.5],
          [1.6, -2.2],
          [2.5, -1.5],
          [1.6, -0.8],
        ]),
        a,
        true,
      ) +
      gdot(/** @type {Pt} */ ([c[0] + u(1.6) * s, c[1] - u(1.5) * s]), 0.35, a),
    // frustration: the figure with a bolt snapped off at its hand
    frustration: (c, s, a) =>
      fig(c, s, a, -0.4, 0.2) +
      gstroke(
        gat(c, s, [
          [0.9, 0.6],
          [1.6, -0.5],
          [1.2, -0.3],
          [2.1, -1.5],
        ]),
        a,
      ),
    // fragility: the figure with two cracks across its chest
    fragility: (c, s, a) =>
      fig(c, s, a) +
      gstroke(
        gat(c, s, [
          [-1.0, 0.5],
          [-0.4, 0.9],
          [-0.7, 1.5],
        ]),
        a,
      ) +
      gstroke(
        gat(c, s, [
          [0.4, 0.3],
          [0.9, 0.8],
          [0.5, 1.4],
        ]),
        a,
      ),
    // arcane conundrum: the figure under a hook, the question without its dot
    conundrum: (c, s, a) =>
      fig(c, s, a, 0, 0.6) +
      gstroke(
        gat(c, s, [
          [-0.9, -2.3],
          [0, -2.9],
          [0.9, -2.3],
          [0.9, -1.7],
          [0, -1.3],
        ]),
        a,
      ),
    // confusing images: two figures side by side, neither the real one
    confusing: (c, s, a) => fig(c, s * 0.85, a * 0.55, -0.9, 0) + fig(c, s * 0.85, a, 0.9, 0),
    // fevered dreams: the figure under heat
    fevered: (c, s, a) =>
      fig(c, s, a, 0, 0.7) +
      gstroke(
        gat(c, s, [
          [-1.6, -1.9],
          [-0.8, -2.6],
          [0, -1.9],
          [0.8, -2.6],
          [1.6, -1.9],
        ]),
        a,
      ),
    // sum of all fears: the figure hunched, three fears round it
    sum: (c, s, a) =>
      fig(c, s * 0.75, a, 0, 0.5) +
      gdot(/** @type {Pt} */ ([c[0] - u(1.9) * s, c[1] - u(0.5) * s]), 0.4, a) +
      gdot(/** @type {Pt} */ ([c[0], c[1] - u(2.3) * s]), 0.4, a) +
      gdot(/** @type {Pt} */ ([c[0] + u(1.9) * s, c[1] - u(0.5) * s]), 0.4, a),
    // calculated risk: the figure with a die in its hand
    risk: (c, s, a) =>
      fig(c, s, a, -0.5, 0) +
      gstroke(
        gat(c, s, [
          [1.0, -0.3],
          [2.2, -0.3],
          [2.2, 0.9],
          [1.0, 0.9],
        ]),
        a,
        true,
      ) +
      gdot(/** @type {Pt} */ ([c[0] + u(1.6) * s, c[1] + u(0.3) * s]), 0.3, a),
    // air of disenchantment: the figure inside a ring broken open
    disenchant: (c, s, a) => {
      const r = u(2.4) * s;
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const ang = -TAU * 0.1 + (i / 10) * TAU * 0.7;
        pts.push(/** @type {Pt} */ ([c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r]));
      }
      return fig(c, s * 0.7, a) + gstroke(pts, a);
    },
  };
  Object.assign(K.GLYPH, GLYPH);

  /**
   * The silvered pane with a misstep glyph: board A's mark, the glyph from
   * this board's twelve. @param {Pt} b @param {MisstepGlyph} glyph @param {MarkOpts} [o]
   */
  const mark = (b, glyph, o = {}) => K.mark(b, /** @type {any} */ (glyph), o);

  // ---- the beats ------------------------------------------------------------------------

  /**
   * The cast: the hex board's cast (glyph ring at the hand, thread to the
   * slot) and the phantasm forming ahead of the target, `k` of the way.
   * @param {Pt} c @param {Pt} t @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const castMisstep = (c, t, rnd, k = 0.6, a = 1) =>
    K.castHex(c, t, rnd, a) + phantasm(t, "ahead", { k, a });

  /**
   * The misstep: the foe's swing (the steel arc at its hand toward `toward`)
   * passes through the ghost ahead, which shatters (`k` 1 the burst, 1.5
   * the shards falling); the damage is the pink spark at the head.
   * @param {Pt} b @param {Pt} toward @param {Rnd} rnd @param {number} [k] @param {number} [a] @param {boolean} [spark]
   */
  const misstep = (b, toward, rnd, k = 1, a = 1, spark = true) =>
    K.swing(b, toward, a * Math.max(0.3, 1.3 - k)) +
    K.dispel(b, "ahead", rnd, k, a) +
    (spark ? K.spark(head(b), 2.4 * Math.max(0.5, 1.5 - k), a * Math.min(1, 2 - k)) : "");

  /**
   * The swing that never lands: the arc begun, faint, and the snap over the
   * hand (`attack-interrupted`). @param {Pt} b @param {Pt} toward @param {number} [a]
   */
  const cancelled = (b, toward, a = 1) => K.swing(b, toward, 0.35 * a) + K.snap(b, toward, a);

  /**
   * The flinch: a hex that stays triggers, and the ghost ahead loses a few
   * shards and dims, but stands. `k` 0 whole, 1 the shards gone.
   * @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const flinch = (b, rnd, k = 0.5, a = 1) => {
    const c = standAt(b, "ahead");
    return shards(c, R * 0.9, 4, rnd, 0.8 + k * 0.7, 0.9 * a * (1 - k * 0.5));
  };

  /**
   * The drag bar: the foe's cast is `m` times as long, so a lilac bar the
   * width the cast would have had stands above the blue one, fading right:
   * the cast is behind where it should be. @param {Pt} b @param {number} k @param {number} [m] @param {number} [Z]
   */
  const dragBar = (b, k, m = 2, Z = S) => {
    const r = BODY * Z,
      top = b[1] - r - 19 * Z - 4 * Z,
      w = 34 * Z,
      h = 2 * Z;
    const ahead = Math.min(1, k * m);
    return (
      `<rect x="${f(b[0] - w / 2)}" y="${f(top)}" width="${f(w * ahead)}" height="${f(h)}" fill="${ARCANE.pane}" fill-opacity="0.55"/>` +
      `<rect x="${f(b[0] - w / 2 + w * k)}" y="${f(top)}" width="${f(Math.max(0, w * ahead - w * k))}" height="${f(h)}" fill="${ARCANE.plum}" fill-opacity="0.8"/>`
    );
  };

  /**
   * Blind's cue standing in: a dark band across the head. In game
   * `body-conditions.ts` draws it; the board shows where it lands.
   * @param {Pt} b @param {number} [a] @param {number} [Z]
   */
  const blind = (b, a = 1, Z = S) => {
    const r = BODY * Z;
    const y = b[1] - r * 0.42;
    return (
      line(
        [
          [b[0] - r * 0.75, y],
          [b[0] + r * 0.75, y],
        ],
        "#17131c",
        2.6 * Z,
        0.9 * a,
      ) +
      line(
        [
          [b[0] - r * 0.75, y],
          [b[0] + r * 0.75, y],
        ],
        ARCANE.weary,
        0.6 * Z,
        0.5 * a,
      )
    );
  };

  /**
   * Fevered Dreams' spread: the condition the bearer just gained walks to
   * every foe in the area, a thread from head to head with the pink gain
   * `k` of the way along it. @param {Pt} b @param {Pt[]} foes @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const fever = (b, foes, rnd, k = 0.6, a = 1) => {
    const from = head(b);
    let s = "";
    for (const t of foes) {
      const to = head(t);
      s += K.thread(from, to, 0.5 * a);
      const c = K.along(from, to, k, -u(2.5) * Math.sin(k * Math.PI));
      c[0] += (rnd() - 0.5) * u(1.2);
      s += disc(c[0], c[1], u(2.2), ARCANE.plum, 0.8 * a);
      s += disc(c[0], c[1], u(1.2), ARCANE.pink, 0.95 * a);
    }
    return s;
  };

  /**
   * The strip: the brass enchantment ring broken, `k` 0 whole, 1 its pieces
   * flung clear and faded. Drawn where the renderer's ring sits, r+3.25.
   * @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a] @param {number} [Z]
   */
  const brassBreak = (b, rnd, k = 0.6, a = 1, Z = S) => {
    const r0 = BODY * Z + 3.25 * Z;
    let s = "";
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * TAU + (rnd() - 0.5) * 0.4,
        a1 = a0 + TAU / 6 - 0.35;
      const r = r0 * (1 + 0.55 * k) + (rnd() - 0.5) * 2 * Z * k;
      const pts = /** @type {Pt[]} */ ([]);
      for (let j = 0; j <= 4; j++) {
        const ang = a0 + ((a1 - a0) * j) / 4;
        pts.push([b[0] + Math.cos(ang) * r, b[1] + Math.sin(ang) * r]);
      }
      s += line(pts, ARCANE.brass, 1.5 * Z, 0.95 * a * (1 - 0.7 * k));
    }
    return s;
  };

  /**
   * Brass thinning: the enchantment ring dashed, the enchantments under
   * Air of Disenchantment running out 2.7 times as fast.
   * @param {Pt} b @param {number} [a] @param {number} [Z]
   */
  const brassFast = (b, a = 1, Z = S) => {
    const r = BODY * Z + 3.25 * Z;
    return `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(r)}" fill="none" stroke="${ARCANE.brass}" stroke-width="${f(1.5 * Z)}" stroke-opacity="${f(0.9 * a)}" stroke-dasharray="${f(3 * Z)} ${f(2.2 * Z)}"/>`;
  };

  /**
   * Signet of Clumsiness' strike: the hex board's pane round the head
   * point, 20 u wide, with the signet glyph on it; not silvered, it does not
   * stay. @param {Pt} b @param {number} [k] @param {number} [a] @param {Rnd} [rnd]
   */
  const signetPane = (b, k = 1, a = 1, rnd = () => 0.5) => {
    const hd = head(b);
    return K.pane(hd, 20, 16, k, a, 0.25, rnd) + GLYPH.signet(hd, 2.2 * Math.min(1, k), a);
  };

  /**
   * The knockdown's dust: the hex board's dust at the feet, wider.
   * @param {Pt} b @param {Rnd} rnd @param {number} [a]
   */
  const knockDust = (b, rnd, a = 1) => K.dust(feet(b), R * 1.4, rnd, a);

  return {
    ...K,
    // the one glyph table every board on this kit draws from: board A's with this board's added
    GLYPH:
      /** @type {Record<MisstepGlyph | IllusionGlyph, (c: Pt, s: number, a: number) => string>} */ (
        K.GLYPH
      ),
    mark,
    castMisstep,
    misstep,
    cancelled,
    flinch,
    dragBar,
    blind,
    fever,
    brassBreak,
    brassFast,
    signetPane,
    knockDust,
  };
};
