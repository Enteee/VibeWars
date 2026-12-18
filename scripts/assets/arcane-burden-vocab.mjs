// The Arcane marks of Illusion Magic, board C: the burden and the mask.
// Mesmer slice 4 of #5273, built on board B's `arcane-misstep-vocab.mjs`
// (the drag bar, the glyph helpers) and board A's vocabulary under it (the
// phantasm, the silvered pane, the dispel).
//
// Board A's phantasm stands behind the body and feeds on it; board B's stands
// ahead and takes the blow. This board uses the last two stands. **Trailing**:
// the burden, a ghost heel to heel behind the body on a glass chain, dragged
// wherever the foe walks (Imagined, Ethereal, Kitah's and Shared Burden).
// **Over**: the mask, a larger ghost worn on the body itself with a small
// silvered pane for a face (the Visages, Illusion of Haste, Illusion of
// Weakness, Illusionary Weaponry, and Soothing Images, a mask put on a foe).
// Distortion is the mask split out of register under the renderer's stance
// hoop; Signet of Illusions is the hex board's seal with three glass pips.
import { f, line, poly } from "./skill-signature-study-lib.mjs";
import { arcaneMisstepVocab } from "./arcane-misstep-vocab.mjs";
import { arcaneLockVocab } from "./arcane-lock-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {import("./arcane-illusion-vocab.mjs").IllusionMarkOpts} MarkOpts */
/** @typedef {import("./arcane-illusion-vocab.mjs").IllusionGlyph} IllusionGlyph */
/** @typedef {import("./arcane-misstep-vocab.mjs").MisstepGlyph} MisstepGlyph */
/**
 * @typedef {"imagined" | "ethereal" | "kitah" | "shared" | "soothing" | "sympathetic" | "ancestors" | "haste" | "weakness" | "weaponry" | "distortion" | "illusions"} BurdenGlyph
 */
/** @typedef {{ k?: number, a?: number, elite?: boolean, rnd?: Rnd, lit?: boolean, glyph?: BurdenGlyph }} MaskOpts */

export const arcaneBurdenVocab = (/** @type {number} */ S) => {
  const M = arcaneMisstepVocab(S);
  const L = arcaneLockVocab(S);
  const {
    u,
    BODY,
    TAU,
    ARCANE,
    GOLD,
    head,
    hand,
    feet,
    standAt,
    ghostHead,
    phantasm,
    fig,
    gstroke,
    gdot,
    gat,
    flashAt,
    thread,
    along,
    sheet,
    seal,
    pane,
  } = M;
  const R = BODY * S;
  const MASK_W = 4.6;

  // ---- the twelve glyphs: the phantasm burdened, and the mask ------------------------

  /** The mask: an oval face with two eye dots, the glyph of the worn illusions. @param {Pt} c @param {number} s @param {number} a */
  const maskFace = (c, s, a) =>
    gstroke(
      gat(c, s, [
        [0, -2.4],
        [1.6, -1.2],
        [1.3, 0.9],
        [0, 1.9],
        [-1.3, 0.9],
        [-1.6, -1.2],
      ]),
      a,
      true,
    ) +
    gdot(/** @type {Pt} */ ([c[0] - u(0.6) * s, c[1] - u(0.8) * s]), 0.35, a) +
    gdot(/** @type {Pt} */ ([c[0] + u(0.6) * s, c[1] - u(0.8) * s]), 0.35, a);

  /** @type {Record<BurdenGlyph, (c: Pt, s: number, a: number) => string>} */
  const GLYPH = {
    // imagined burden: the figure bent under a sack on its back
    imagined: (c, s, a) =>
      fig(c, s, a, 0.3, 0.4) +
      gstroke(
        gat(c, s, [
          [-2.1, -0.6],
          [-1.4, -2.2],
          [-0.3, -1.0],
        ]),
        a,
        true,
      ),
    // ethereal burden: the bent figure, three beads rising off it (the energy comes back)
    ethereal: (c, s, a) =>
      fig(c, s, a, 0, 0.5) +
      gdot(/** @type {Pt} */ ([c[0] - u(0.7) * s, c[1] - u(2.6) * s]), 0.32, a) +
      gdot(/** @type {Pt} */ ([c[0] + u(0.2) * s, c[1] - u(3.1) * s]), 0.32, a) +
      gdot(/** @type {Pt} */ ([c[0] + u(1.1) * s, c[1] - u(2.4) * s]), 0.32, a),
    // kitah's burden: the figure dragging a weight on a cord
    kitah: (c, s, a) =>
      fig(c, s, a, -0.4, 0.2) +
      gstroke(
        gat(c, s, [
          [0.7, 0.3],
          [1.7, 1.6],
        ]),
        a,
      ) +
      gdot(/** @type {Pt} */ ([c[0] + u(1.9) * s, c[1] + u(2.0) * s]), 0.55, a),
    // shared burden: two small figures under one yoke
    shared: (c, s, a) =>
      fig(c, s * 0.7, a, -1.15, 0.5) +
      fig(c, s * 0.7, a, 1.15, 0.5) +
      gstroke(
        gat(c, s, [
          [-2.0, -0.6],
          [2.0, -0.6],
        ]),
        a,
      ),
    // soothing images: the figure under a slow wave, nothing rising in it
    soothing: (c, s, a) =>
      fig(c, s, a, 0, 0.5) +
      gstroke(
        gat(c, s, [
          [-1.8, -2.6],
          [-0.9, -3.1],
          [0, -2.6],
          [0.9, -3.1],
          [1.8, -2.6],
        ]),
        a,
      ),
    // sympathetic visage: the mask with a tear
    sympathetic: (c, s, a) =>
      maskFace(c, s, a) + gdot(/** @type {Pt} */ ([c[0] + u(0.7) * s, c[1] + u(0.5) * s]), 0.3, a),
    // ancestor's visage: the mask under three strokes, the elders' crown
    ancestors: (c, s, a) =>
      maskFace(c, s * 0.9, a) +
      gstroke(
        gat(c, s, [
          [-1.3, -3.3],
          [-1.0, -2.5],
        ]),
        a,
      ) +
      gstroke(
        gat(c, s, [
          [0, -3.6],
          [0, -2.7],
        ]),
        a,
      ) +
      gstroke(
        gat(c, s, [
          [1.3, -3.3],
          [1.0, -2.5],
        ]),
        a,
      ),
    // illusion of haste: the figure leaning forward, three speed lines behind it
    haste: (c, s, a) =>
      fig(c, s, a, 0.6, 0) +
      gstroke(
        gat(c, s, [
          [-2.3, -1.2],
          [-1.2, -1.2],
        ]),
        a,
      ) +
      gstroke(
        gat(c, s, [
          [-2.3, -0.2],
          [-1.4, -0.2],
        ]),
        a,
      ) +
      gstroke(
        gat(c, s, [
          [-2.3, 0.8],
          [-1.2, 0.8],
        ]),
        a,
      ),
    // illusion of weakness: the figure with a hollow at the chest
    weakness: (c, s, a) =>
      fig(c, s, a, 0, 0.2) +
      gstroke(
        gat(c, s, [
          [0, 0.1],
          [0.6, 0.7],
          [0, 1.3],
          [-0.6, 0.7],
        ]),
        a,
        true,
      ),
    // illusionary weaponry: the figure with an arm raised to strike, and the arm's ghost beside it
    weaponry: (c, s, a) =>
      fig(c, s, a, -0.3, 0.3) +
      gstroke(
        gat(c, s, [
          [0.8, 0.4],
          [1.6, -0.6],
          [1.3, -1.9],
        ]),
        a,
      ) +
      gstroke(
        gat(c, s, [
          [1.3, 0.6],
          [2.1, -0.4],
          [1.8, -1.7],
        ]),
        a * 0.5,
      ),
    // distortion: the figure with a ripple through it
    distortion: (c, s, a) =>
      fig(c, s, a) +
      gstroke(
        gat(c, s, [
          [-2.1, 0.3],
          [-1.1, 0.9],
          [0, 0.3],
          [1.1, 0.9],
          [2.1, 0.3],
        ]),
        a,
      ),
    // signet of illusions: the signet's diamond with a small mask in it
    illusions: (c, s, a) =>
      gstroke(
        gat(c, s, [
          [0, -2.5],
          [2.3, 0],
          [0, 2.5],
          [-2.3, 0],
        ]),
        a,
        true,
      ) + maskFace(c, s * 0.5, a),
  };
  Object.assign(M.GLYPH, GLYPH);

  /** The hex board's pane with this board's glyph, in the hex's silhouette. @param {Pt} b @param {BurdenGlyph} glyph @param {MarkOpts} [o] */
  const mark = (b, glyph, o = {}) => M.mark(b, /** @type {any} */ (glyph), o);

  // ---- the burden: the trailing ghost on its chain ----------------------------------

  /**
   * The glass chain from the body's heels to the trailing ghost's: a taut
   * plum cord with glass links on it, `k` of it laid from the body outward.
   * @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const chain = (b, rnd, k = 1, a = 1) => {
    const on = Math.min(1, Math.max(0, k));
    const from = feet(b);
    const g = standAt(b, "trailing");
    const to = feet(g);
    const end = along(from, to, on);
    let s = line([from, end], ARCANE.plum, u(1.1), 0.8 * a);
    s += line([from, end], ARCANE.glass, u(0.4), 0.7 * a);
    const n = 3;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      if (t > on) break;
      const c = along(from, to, t, (i % 2 === 0 ? 1 : -1) * u(0.6));
      const r = u(1.3) + rnd() * u(0.2);
      s += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(r)}" ry="${f(r * 0.7)}" fill="none" stroke="${ARCANE.plum}" stroke-width="${f(u(1.2))}" stroke-opacity="${f(0.85 * a)}"/>`;
      s += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(r)}" ry="${f(r * 0.7)}" fill="none" stroke="${ARCANE.glass}" stroke-width="${f(u(0.5))}" stroke-opacity="${f(0.9 * a)}"/>`;
    }
    return s;
  };

  /**
   * The burden worn: the ghost trailing, heel to heel, and the chain. The
   * pane at the slot is `mark`'s; this is what goes under the body.
   * @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const trail = (b, rnd, k = 1, a = 1) => phantasm(b, "trailing", { k, a }) + chain(b, rnd, k, a);

  /**
   * The cast of a burden: the hex board's cast (glyph ring at the hand,
   * thread to the slot) and the ghost forming at the target's heels, `k` of
   * the way. @param {Pt} c @param {Pt} t @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const castBurden = (c, t, rnd, k = 0.6, a = 1) => M.castHex(c, t, rnd, a) + trail(t, rnd, k, a);

  /**
   * Shared Burden's splash: the lilac ellipse of in-the-area (109 u) round
   * the target, the first Illusion ground; it lasts the cast's beat only.
   * @param {Pt} c @param {number} [a]
   */
  const splash = (c, a = 1) => {
    const rx = u(109),
      ry = rx * 0.5;
    return (
      `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="${ARCANE.plum}" fill-opacity="${f(0.14 * a)}"/>` +
      `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${ARCANE.pane}" stroke-width="${f(u(1))}" stroke-opacity="${f(0.55 * a)}"/>` +
      `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx * 0.97)}" ry="${f(ry * 0.97)}" fill="none" stroke="${ARCANE.glass}" stroke-width="${f(u(0.4))}" stroke-opacity="${f(0.5 * a)}"/>`
    );
  };

  /**
   * The chain breaking at the end: its links fly off as board A's dispel
   * shards along the cord, `k` 1 the burst, 1.5 falling.
   * @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const chainBreak = (b, rnd, k = 1, a = 1) => {
    const from = feet(b);
    const to = feet(standAt(b, "trailing"));
    let s = "";
    for (let i = 0; i < 4; i++) {
      const c0 = along(from, to, (i + 0.5) / 4);
      const ang = -TAU / 4 + (rnd() - 0.5) * 1.6;
      const d = u(3) * Math.min(k, 1) + u(2) * Math.max(0, k - 1) * 2;
      const fall = Math.max(0, k - 1) * u(5);
      const c = /** @type {Pt} */ ([c0[0] + Math.cos(ang) * d, c0[1] + Math.sin(ang) * d + fall]);
      const r = u(1.1);
      s += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(r)}" ry="${f(r * 0.7)}" fill="none" stroke="${ARCANE.glass}" stroke-width="${f(u(0.6))}" stroke-opacity="${f((k > 1 ? 1.5 - k : 1) * 0.9 * a)}"/>`;
    }
    return s;
  };

  /**
   * The energy coming back: Ethereal and Kitah's Burden's end pays the
   * caster. `n` motes on a thread from the ghost's head to the caster's
   * hand, `k` of the way: the hex board's steal, but from the image, not
   * the foe. @param {Pt} foe @param {Pt} caster @param {Rnd} rnd @param {number} [k] @param {number} [n] @param {number} [a]
   */
  const returnMotes = (foe, caster, rnd, k = 0.5, n = 4, a = 1) => {
    const from = ghostHead(foe, "trailing"),
      to = hand(caster, foe);
    let s = thread(to, from, 0.45 * a);
    for (let i = 0; i < n; i++) {
      const t = Math.max(0, Math.min(1, k - i * 0.13));
      const c = along(from, to, t, -u(3) * Math.sin(t * Math.PI));
      c[0] += (rnd() - 0.5) * u(1.5);
      s += poly(sheet(c, u(2.8), u(2.8), 0, 1), ARCANE.plum, 0.7 * a);
      s += poly(sheet(c, u(2.8), u(2.8), 0, 0.7), ARCANE.mote, 0.95 * a);
    }
    return s;
  };

  // ---- the mask: the ghost worn ------------------------------------------------------

  /**
   * The mask's face: a small silvered pane at the over-ghost's head with
   * the worn illusion's glyph. Hexes hang their pane at the slot; a worn
   * illusion wears it as a face. `elite` adds the gold edge, `lit` the
   * trigger's flash. @param {Pt} b @param {BurdenGlyph} glyph @param {MaskOpts} [o]
   */
  const maskPane = (b, glyph, o = {}) => {
    const { k = 1, a = 1, elite = false, rnd = () => 0.5, lit = false } = o;
    const on = Math.min(k, 1);
    const sc = 0.3 + 0.7 * on;
    const p = ghostHead(b, "over");
    let s = pane(p, MASK_W, MASK_W, on, a, 0.08, rnd);
    const q = sheet(p, u(MASK_W), u(MASK_W), 0.08, sc * 0.86);
    s += line([q[2], q[3]], ARCANE.glass, u(0.7), 0.85 * a * on);
    if (elite)
      s += poly(
        sheet(p, u(MASK_W), u(MASK_W), 0.08, sc * 1.14),
        "none",
        0,
        ` stroke="${GOLD}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(0.8 * a)}" stroke-linejoin="round"`,
      );
    s += GLYPH[glyph](p, sc * 0.72, a * on);
    if (lit) s += flashAt(p, 4.5, 0.7 * a);
    return s;
  };

  /**
   * The mask worn: the over-ghost, faceless, and the pane for a face, both
   * over the body. The body keeps its own ring and bars; the brass
   * enchantment ring is the renderer's, outside this mark.
   * @param {Pt} b @param {BurdenGlyph} glyph @param {MaskOpts} [o]
   */
  const mask = (b, glyph, o = {}) => {
    const { k = 1, a = 1 } = o;
    return /** @type {Mark} */ ({
      under: "",
      over: phantasm(b, "over", { k, a, face: false }) + maskPane(b, glyph, o),
    });
  };

  /**
   * The cast of a mask on another body: the hex board's cast, its thread to
   * the head rather than the slot (nothing hangs); the mask forming is `mask`
   * at `k`. @param {Pt} c @param {Pt} t @param {Rnd} rnd @param {number} [a]
   */
  const castMask = (c, t, rnd, a = 1) => M.handRing(c, t, rnd, a) + thread(hand(c, t), head(t), a);

  /**
   * Health crossing between the body and its mask: board A's feed stood
   * up. `dirn` 1 rises from the chest into the face (Illusion of Weakness
   * paying), -1 falls back from the face into the chest (the heal at its
   * end). @param {Pt} b @param {number} n @param {Rnd} rnd @param {number} [k] @param {number} [dirn] @param {number} [a]
   */
  const offer = (b, n, rnd, k = 0.6, dirn = 1, a = 1) => {
    const chest = /** @type {Pt} */ ([b[0], b[1] + R * 0.35]);
    const face = ghostHead(b, "over");
    const from = dirn > 0 ? chest : face,
      to = dirn > 0 ? face : chest;
    let s = "";
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n + k) % 1;
      const p = along(from, to, t, (rnd() - 0.5) * u(4));
      const sz = u(1.7) * (1 - t * 0.3);
      s += poly(
        [
          [p[0] - sz, p[1] - sz],
          [p[0] + sz, p[1] - sz],
          [p[0] + sz, p[1] + sz],
          [p[0] - sz, p[1] + sz],
        ],
        ARCANE.mote,
        (0.95 - t * 0.35) * a,
        ` stroke="${ARCANE.plum}" stroke-width="${f(u(0.4))}" stroke-opacity="${f(0.8 * a)}"`,
      );
    }
    return s;
  };

  /**
   * The mask sliding off: Illusion of Haste's end. The over-ghost drops
   * `k` of a radius down the body and thins; past the half the hex board's
   * dust rises at the feet. @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const maskOff = (b, rnd, k = 0.5, a = 1) => {
    const on = Math.min(1, Math.max(0, k));
    const bb = /** @type {Pt} */ ([b[0], b[1] + R * 0.8 * on]);
    let s = phantasm(bb, "over", { a: (1 - on * 0.8) * a, face: false });
    if (on > 0.4) s += M.dust(feet(b), R * 1.1, rnd, (on - 0.4) * 1.6 * a);
    return s;
  };

  /**
   * Crippled's cue standing in: a pink hobble, a short bar under one heel.
   * In game `body-conditions.ts` draws the condition; the board shows where
   * it lands. @param {Pt} b @param {number} [a]
   */
  const hobble = (b, a = 1) => {
    const ft = feet(b);
    return line(
      [
        [ft[0] - u(5), ft[1] + u(1.5)],
        [ft[0] - u(1), ft[1] + u(1.5)],
      ],
      ARCANE.pink,
      u(1.8),
      0.9 * a,
    );
  };

  /**
   * The mask's blow: Illusionary Weaponry's swing is the image's arm, not
   * the body's. The hex board's steel arc at the hand in glass and lilac,
   * and the arm's ghost a half-beat behind it. @param {Pt} b @param {Pt} toward @param {number} [a]
   */
  const ghostBlow = (b, toward, a = 1) => {
    const h = hand(b, toward);
    const arc = (/** @type {number} */ dx, /** @type {number} */ aa) =>
      `<path d="M ${f(h[0] - u(5) + dx)} ${f(h[1] + u(2))} A ${f(u(6))} ${f(u(6))} 0 0 1 ${f(h[0] + u(4) + dx)} ${f(h[1] - u(4))}" fill="none" stroke="${ARCANE.pane}" stroke-width="${f(u(1.8))}" stroke-opacity="${f(0.85 * aa)}" stroke-linecap="round"/>` +
      `<path d="M ${f(h[0] - u(5) + dx)} ${f(h[1] + u(2))} A ${f(u(6))} ${f(u(6))} 0 0 1 ${f(h[0] + u(4) + dx)} ${f(h[1] - u(4))}" fill="none" stroke="${ARCANE.glass}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(0.9 * aa)}" stroke-linecap="round"/>`;
    return arc(-u(2.2), 0.4 * a) + arc(0, a);
  };

  /**
   * The Visage's beat: the bearer was hit in melee, the mask flares, and
   * each adjacent foe loses Energy, three motes off its head. The
   * adrenaline it loses with them has no mark: nothing on the wire names it.
   * @param {Pt} b @param {Pt[]} foes @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const visageBeat = (b, foes, rnd, k = 0.6, a = 1) =>
    flashAt(ghostHead(b, "over"), 5, 0.8 * a) +
    foes.map((fo) => M.drain(fo, 3, rnd, k, a)).join("");

  // ---- distortion and the signet ----------------------------------------------------

  /**
   * Distortion: the renderer's stance hoop (Hex Breaker's band) and the
   * over-ghost split in two, out of register by `t` (1 worn, 2 at a block),
   * faceless. @param {Pt} b @param {{ k?: number, a?: number, t?: number, lit?: boolean }} [o]
   */
  const distort = (b, o = {}) => {
    const { k = 1, a = 1, t = 1, lit = false } = o;
    const dx = u(2.2) * t,
      dy = u(0.8) * t;
    return (
      L.band(b, { k, a, lit }).over +
      phantasm(/** @type {Pt} */ ([b[0] - dx, b[1] + dy]), "over", {
        k,
        a: 0.55 * a,
        face: false,
      }) +
      phantasm(/** @type {Pt} */ ([b[0] + dx, b[1] - dy]), "over", { k, a: 0.55 * a, face: false })
    );
  };

  /**
   * Distortion's block: the attacker's steel arc at its hand toward the
   * bearer, the split image jumping apart (`t` 2), and the price: two motes
   * rising off the bearer's head. @param {Pt} b @param {Pt} attacker @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const distortBlock = (b, attacker, rnd, k = 0.6, a = 1) =>
    M.swing(attacker, b, a) + distort(b, { a, t: 2, lit: true }) + M.drain(b, 2, rnd, k, a);

  /**
   * Signet of Illusions worn: the hex board's seal at the chest carrying
   * three pips in a row across its lower half, as Ether's glyph carries its
   * charges, `n` of them still lit (plum under glass); a spent pip is a
   * plum ring. @param {Pt} b @param {number} [n] @param {number} [a]
   */
  const sigil = (b, n = 3, a = 1) => {
    let s = seal(b, a);
    for (let i = 0; i < 3; i++) {
      const c = /** @type {Pt} */ ([b[0] + (i - 1) * u(3.2), b[1] - u(5) + u(2.4)]);
      if (i < n) s += gdot(c, 0.9, a);
      else
        s += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(0.8))}" fill="none" stroke="${ARCANE.plum}" stroke-width="${f(u(0.6))}" stroke-opacity="${f(0.8 * a)}"/>`;
    }
    return s;
  };

  return {
    ...M,
    GLYPH:
      /** @type {Record<BurdenGlyph | MisstepGlyph | IllusionGlyph, (c: Pt, s: number, a: number) => string>} */ (
        M.GLYPH
      ),
    MASK_W,
    mark,
    chain,
    trail,
    castBurden,
    splash,
    chainBreak,
    returnMotes,
    maskPane,
    mask,
    castMask,
    offer,
    maskOff,
    hobble,
    ghostBlow,
    visageBeat,
    distort,
    distortBlock,
    sigil,
    band: L.band,
  };
};
