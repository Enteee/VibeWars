// The Steel slash vocabulary: Swordsmanship board I (#5590, the sword
// slashes) on top of board H's sword (`steel-sword-vocab.mjs`), which sits
// on G's smashes, F's hammer, E's sweeps, D's axe and A's Steel. H's slash,
// A's bite, stamp, parry and hairline and E's crit mark are reused
// unchanged; C's rim band (`steel-signet-vocab.mjs`) is where the worn look
// rides. I adds the one idea the rest of the sword brings: the clean cut.
// These eleven leave nothing on the body; the stroke is the whole read. So
// I adds no wound and no mark on the foe, only what the stroke itself does:
//
// - the twin pass (Sun and Moon Slash, `damage` counting two): H's slash,
//   then a second blade crossing back the other way through the body,
//   from the far waist to the near shoulder (about 20 degrees), with A's bite at 0.8 at the
//   far rim where it went in. One `damage` draws the plain slash.
// - the blade ring (Hundred Blades worn): six small steel teeth on the
//   Warrior's own rim, inside C's rim band, all leaning the same way round,
//   the top sector left free. It closes in from outside the rim on the
//   cast and stays for the 15 s.
// - the splash cut (each foe its splash hits): one short thin blade across
//   the foe's near rim, aimed from the Warrior, flattened toward level, with
//   no lead-in, no bite and no stamp: light enough to repeat every swing.
//
// What the marks stay apart from: H's slash is one long level line with a
// lead-in; the twin pass is two, crossed in an X on the body, where E's
// Triple Chop is three steep short fans and A's edge one wide fan round the
// Warrior. The blade ring is many separate teeth all round, where C's yoke
// is one arc at the back, C's sliver one at the front, B's stance band a
// ring outside the rim and the renderer's enchantment ring brass. The
// splash cut is short and has no fan, ring or floor mark, where E's sweeps
// are wide fans and the renderer's AoE rings lie on the floor.
//
// The clamp: every stroke here runs at chest height, held out of every bar
// band (r+8 up 16 u, the bar's half width either side) as H's slash is.
// The return stroke's run-out toward the Warrior stops short of the
// Warrior's own band and any neighbour's; the splash cut steps down to the
// waist, then the knee, when its chest line would cross one. The blade
// ring lies inside the rim and never in the top sector.

import { f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelSignetVocab } from "./steel-signet-vocab.mjs";
import { steelSwordVocab } from "./steel-sword-vocab.mjs";

/** @typedef {[number, number]} Pt */

export const steelSlashVocab = (/** @type {number} */ S) => {
  const H = steelSwordVocab(S);
  const { u, BODY, STEEL, rot, add, dir, on, slashLine, levelFrom } = H;
  const { RIM_IN, RIM_OUT } = steelSignetVocab(S);

  // I ships no new hex: the strokes are A's steel, edge and iron; the teeth
  // are the same, so a worn Hundred Blades reads as steel on the rim.

  // A body's bar band, as H holds it: from its r+8 line up 16 u, the bar's
  // half width (17 u) either side.
  const BAND = u(16);
  const HALF = u(17);
  const lineOf = (/** @type {Pt} */ b) => b[1] - u(BODY + 8);
  const inBand = (/** @type {Pt} */ p, /** @type {number} */ hw, /** @type {Pt} */ b) =>
    Math.abs(p[0] - b[0]) <= HALF + hw && p[1] - hw < lineOf(b) && p[1] + hw > lineOf(b) - BAND;

  /** Screen-up, in a y-down canvas, and the top sector kept free each side of it (C's). */
  const UP = -Math.PI / 2;
  const TOP_FREE = 0.5;

  /**
   * A tapered stroke along `pts`, H's blade drawn short: thin at the heel,
   * widest at `peak`, a needle at the end; iron outline, steel face, a lit
   * edge along the top. @param {Pt[]} pts
   */
  const stroke = (pts, wMax = u(3.2), peak = 0.3) => {
    const m = pts.length - 1;
    const width = (/** @type {number} */ i) => {
      const k = i / m;
      return k < peak ? wMax * (0.3 + 0.7 * (k / peak)) : wMax * ((1 - k) / (1 - peak)) ** 0.85;
    };
    const up = pts.map((_, i) => {
      const a = pts[Math.max(i - 1, 0)],
        b = pts[Math.min(i + 1, m)];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nv = /** @type {Pt} */ ([(b[1] - a[1]) / d, -(b[0] - a[0]) / d]);
      return nv[1] > 0 ? /** @type {Pt} */ ([-nv[0], -nv[1]]) : nv;
    });
    const top = pts.map((p, i) => add(p, up[i], width(i) / 2));
    const bot = pts.map((p, i) => add(p, up[i], -width(i) / 2));
    return (
      poly(
        [...top, ...bot.slice().reverse()],
        STEEL.steel,
        1,
        `stroke="${STEEL.iron}" stroke-width="${f(u(0.8))}" stroke-linejoin="round"`,
      ) + line(top.slice(Math.round(m * 0.08), Math.round(m * 0.88)), STEEL.edge, u(0.8), 1)
    );
  };

  // ---- the twin pass ---------------------------------------------------------------

  /**
   * The return stroke's geometry: in at the far rim, r+9 out, low; across
   * the body from the far waist to the near shoulder, 18 u, about 20 degrees off
   * H's level slash so the X reads at game zoom, crossing it a little past
   * the centre; out past the near rim toward the Warrior to r+11, the run-out cut short at
   * the Warrior's band or a neighbour's. @param {Pt} c @param {Pt} t
   * @param {{ others?: Pt[] }} [o]
   */
  const returnLine = (c, t, o = {}) => {
    const L = slashLine(c, t);
    const s = L.s;
    const x0 = t[0] + s * u(BODY + 9),
      x1 = t[0] - s * u(BODY + 11);
    const y0 = L.y + u(9),
      y1 = L.y - u(9);
    const n = 20;
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      pts.push([x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]);
    }
    const bands = [c, t, ...(o.others ?? [])];
    let last = n;
    for (let i = Math.round(n / 2); i <= n; i++) {
      if (bands.some((b) => inBand(pts[i], u(1.5), b))) {
        last = i - 1;
        break;
      }
    }
    const kAt = (x0 - (t[0] + s * u(BODY - 3))) / (x0 - x1);
    const at = /** @type {Pt} */ ([t[0] + s * u(BODY - 3), y0 + (y1 - y0) * kAt]);
    return { s, pts: pts.slice(0, last + 1), at };
  };

  /**
   * The twin pass: H's slash is drawn by the caller; this is the second
   * blade, crossing back. `both` false (one `damage`) draws nothing.
   * @param {Pt} c @param {Pt} t @param {{ others?: Pt[] }} [o]
   */
  const twinPass = (c, t, o = {}) => stroke(returnLine(c, t, o).pts, u(3), 0.28);

  /** A's bite at 0.8 at the far rim, pointing back along the return. @param {Pt} c @param {Pt} t */
  const twinBite = (c, t, o = {}) => {
    const R = returnLine(c, t, o);
    return H.bite(t, levelFrom(R.at, -R.s), 0.8, R.at);
  };

  /** E's crit mark on the return's bite. @param {Pt} c @param {Pt} t */
  const twinCrit = (c, t, o = {}) => {
    const R = returnLine(c, t, o);
    return H.crit(t, levelFrom(R.at, -R.s), 1, R.at);
  };

  // ---- the blade ring --------------------------------------------------------------

  const TEETH = 6;
  /**
   * The teeth's angles: spread round the rim from just past the top sector
   * on one side to the other, so none sits in C's free top.
   */
  const toothAngles = () => {
    const from = UP + TOP_FREE + 0.35,
      to = UP + 2 * Math.PI - TOP_FREE - 0.35;
    return Array.from({ length: TEETH }, (_, i) => from + ((to - from) * i) / (TEETH - 1));
  };

  /**
   * One tooth: a small steel blade on the rim at angle `a`, its root on the
   * rim band's inner edge and its point leaning round the rim (clockwise on
   * screen), lit along its outer edge. `out` pushes it outward, the cast's
   * closing in. @param {Pt} c @param {number} a
   */
  const tooth = (c, a, out = 0, alpha = 1) => {
    const rIn = u(RIM_IN + out),
      rOut = u(RIM_OUT + out);
    const root0 = on(c, rIn, a - 0.16),
      root1 = on(c, rIn, a + 0.16);
    const tip = on(c, rOut, a + 0.34);
    const edge = on(c, rOut - u(0.4), a + 0.1);
    return (
      poly(
        [root0, edge, tip, root1],
        STEEL.steel,
        alpha,
        `stroke="${STEEL.iron}" stroke-width="${f(u(0.7))}" stroke-linejoin="round"`,
      ) + line([edge, tip], STEEL.edge, u(0.6), alpha)
    );
  };

  /**
   * The blade ring worn: Hundred Blades on the Warrior for the 15 s, six
   * teeth on the rim inside C's band, the top left free. Not tied to the
   * facing: the splash goes every way. @param {Pt} c
   */
  const bladeRing = (c) => toothAngles().reduce((s, a) => s + tooth(c, a), "");

  /**
   * The cast: the teeth closing in from 6 u outside the rim to their place
   * as `k` goes 0..1, fading in, under the renderer's cast glow. @param {Pt} c
   */
  const ringCast = (c, k = 0.5) =>
    toothAngles().reduce(
      (s, a) => s + tooth(c, a - (1 - k) * 0.6, 6 * (1 - k), 0.35 + 0.65 * k),
      "",
    );

  // ---- the splash cut ------------------------------------------------------------

  /**
   * The splash cut's geometry: through the foe's near rim, at the chest,
   * aimed from the Warrior but flattened to at most 0.45 off level, 14 u
   * long, the needle inside the disc. When its line would cross the
   * Warrior's band or a neighbour's, it steps down to the waist, then the
   * knee. @param {Pt} c @param {Pt} t @param {{ others?: Pt[] }} [o]
   */
  const splashLine = (c, t, o = {}) => {
    const d = dir(c, t);
    const s =
      Math.abs(t[0] - c[0]) > u(BODY) ? Math.sign(d[0]) : Math.sign(t[0] - H.hand(c, t)[0]) || 1;
    const e = Math.max(-0.45, Math.min(0.45, d[1]));
    const a = /** @type {Pt} */ ([s * Math.sqrt(1 - e * e), e]);
    const bands = [c, ...(o.others ?? [])];
    /** @type {Pt[]} */
    let pts = [];
    for (const drop of [-3, 4, 8]) {
      const mid = /** @type {Pt} */ ([t[0] - s * u(BODY - 2), t[1] + u(drop)]);
      pts = [];
      for (let i = 0; i <= 10; i++) pts.push(add(mid, a, u(-7 + 1.4 * i)));
      if (!pts.some((p) => bands.some((b) => inBand(p, u(1.5), b)))) break;
    }
    return pts;
  };

  /** The splash cut on one foe the splash hit. @param {Pt} c @param {Pt} t */
  const splashCut = (c, t, o = {}) => stroke(splashLine(c, t, o), u(2.2), 0.35);

  return {
    ...H,
    lineOf,
    inBand,
    returnLine,
    twinPass,
    twinBite,
    twinCrit,
    toothAngles,
    bladeRing,
    ringCast,
    splashLine,
    splashCut,
    rot,
  };
};
