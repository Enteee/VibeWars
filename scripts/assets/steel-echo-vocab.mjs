// The Steel echo vocabulary: Leadership board E (#5925, the Paragon's three
// Leadership chants and six echoes) on top of board D's chants
// (`steel-chant-vocab.mjs`, and through it C's shouts and Warrior L's). D's
// held word, pair, double spine and break are reused unchanged. E adds the
// leader's own mark and the word that stays:
//
// - the crest: Leadership's shape on the chant plate, the Paragon's
//   spearhead, a filled iron diamond over the double spine where Command
//   cuts its strike in strokes. Bare for Anthem of Fury, hot-tipped for
//   Anthem of Flame, between two posts (a wall) for Defensive Anthem. One
//   glyph, three states.
// - the echo arc: an echo is the far word of the pair that never left. The
//   same short gold-spined steel arc, worn astern on the spear side, off the
//   rim, where D's refrain edge sits on the shield side. Closed for a gift
//   on an ally; cut open for a rhythm on the singer (Aggressive Refrain,
//   Soldier's Fury), who gives up armour for it. D's pulse runs along it on
//   a renewal.
// - the ember: the one Fire bit allowed on a Steel board. A small hot dot
//   on the ground at a burned foe's feet, 300 ms, where Blazing Finale or
//   Burning Refrain set it alight. Never a Fire impact; the Burning cue on
//   the body is the renderer's.
//
// No new hex: Steel's colours, A's Paragon gold, and the lib's §1 fire pair
// for the ember.

import { C, disc, line, poly } from "./skill-signature-study-lib.mjs";
import { ANTHEMS, steelChantVocab } from "./steel-chant-vocab.mjs";
import { plateOwner } from "./steel-command-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {"flame" | "fury" | "guard"} CrestKind */
/** @typedef {"rhythm" | "finale" | "brand" | "harmony" | "haste"} EchoKind */

/** The three Leadership chants, sorted by status id as `worn` is: the crest's bearing and whether each is elite. */
export const LEADERSHIP = /** @type {Array<[string, CrestKind, boolean]>} */ ([
  ["anthem-of-flame", "flame", false],
  ["anthem-of-fury", "fury", true],
  ["defensive-anthem", "guard", true],
]);

/** The six echoes, sorted by status id: the arc's kind and whether each is elite. Rhythms are the singer's own. */
export const ECHOES = /** @type {Array<[string, EchoKind, boolean]>} */ ([
  ["aggressive-refrain", "rhythm", false],
  ["blazing-finale", "finale", false],
  ["burning-refrain", "brand", false],
  ["enduring-harmony", "harmony", false],
  ["hasty-refrain", "haste", false],
  ["soldiers-fury", "rhythm", true],
]);

/** C's owner test with D's anthems and E's chants in the list: one plate a body. @param {string[]} worn */
export const leadOwner = (worn) =>
  plateOwner(worn, [...ANTHEMS.map(([id]) => id), ...LEADERSHIP.map(([id]) => id)]);

/** The echo arc's owner among `worn`: one arc a body, the first echo by id. @param {string[]} worn */
export const echoOwner = (worn) =>
  [...worn].sort().find((id) => ECHOES.some(([known]) => known === id));

export const steelEchoVocab = (/** @type {number} */ S) => {
  const D = steelChantVocab(S);
  const { u, on, BODY, STEEL, PARAGON, SPINE, RIM_IN, RIM_OUT, PLATE_HALF, rimArc } = D;
  const RIM_MID = (RIM_IN + RIM_OUT) / 2;

  // ---- the crest -------------------------------------------------------------------------

  /** The ember's two tones: the lib's §1 fire pair, the pool and the hot core. */
  const EMBER = { glow: C.pool, core: C.dangerHot };

  /**
   * Leadership's shape at a plate's middle `m`, `r` out from the body, `t`
   * along the rim, in L's glyph scale: the spearhead. `fury` is the bare head,
   * `flame` heats its tip, `guard` sets it between two posts.
   * @param {CrestKind} kind @param {Pt} m @param {Pt} r @param {Pt} t
   */
  const crest = (kind, m, r, t, a = 1) => {
    const p = (/** @type {number} */ x, /** @type {number} */ y) =>
      /** @type {Pt} */ ([
        m[0] + (t[0] * x + r[0] * y) * u(1),
        m[1] + (t[1] * x + r[1] * y) * u(1),
      ]);
    const w = u(0.75);
    let s = poly([p(0, 1.3), p(0.8, 0), p(0, -1.3), p(-0.8, 0)], STEEL.iron, a);
    if (kind === "flame") s += poly([p(0, 1.3), p(0.5, 0.5), p(-0.5, 0.5)], EMBER.glow, a);
    if (kind === "guard")
      s +=
        line([p(-1.6, -1.1), p(-1.6, 1.1)], STEEL.iron, w, a) +
        line([p(1.6, -1.1), p(1.6, 1.1)], STEEL.iron, w, a);
    return s;
  };

  /**
   * The Leadership plate: D's sung plate (C's plate, the double spine, the
   * edge line) with the crest for Command's shape. `elite` adds L's hairline.
   * @param {Pt} c @param {Pt} v the facing @param {CrestKind} kind
   * @param {{ elite?: boolean, a?: number }} [o]
   */
  const lead = (c, v, kind, o = {}) =>
    D.atPlaces(
      v,
      (/** @type {number} */ a0) => {
        const lo = a0 - PLATE_HALF,
          hi = a0 + PLATE_HALF;
        const r = /** @type {Pt} */ ([Math.cos(a0), Math.sin(a0)]);
        const t = /** @type {Pt} */ ([-Math.sin(a0), Math.cos(a0)]);
        let s = D.plateOf(c, lo, hi) + D.spine(c, lo + 0.03, hi - 0.03, 1, true);
        s += line(rimArc(c, u(RIM_OUT - 0.5), a0 - 0.19, a0 + 0.19, 6), STEEL.edge, u(0.5), 1);
        s += crest(kind, on(c, u(RIM_MID), a0), r, t);
        if (o.elite)
          s += line(
            rimArc(c, u(RIM_IN + 0.5), a0 - 0.19, a0 + 0.19, 6),
            STEEL.eliteGold,
            u(0.5),
            1,
          );
        return s;
      },
      o.a,
    );

  // ---- the echo arc ----------------------------------------------------------------------

  /** The arc's place: rad off the facing to the spear side, mirror of the edge's, and u out. */
  const ASTERN = 2.2;
  const ARC_AT = BODY + 4.8;
  /** Its half-span, rad; Enduring Harmony's is longer, as the words it holds are. */
  const ARC_SPAN = 0.34;
  const HARMONY = 1.5;
  /** The rhythm's cut: the half-gap in the steel, rad. */
  const CUT = 0.1;
  /** The health bar's side: this many rad each side of screen-up stay clear. */
  const TOP_FREE = 0.6;
  /** The ember on the arc: its radius, u, and how far off the arc's steel it sits. */
  const DOT = 1.2;

  /** The arc's middle angle for a body facing `v`: astern on the spear side, slid off the top. @param {Pt} v */
  const arcAngle = (v) => {
    const a = Math.atan2(v[1], v[0]) + ASTERN;
    const d = Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2));
    if (Math.abs(d) >= TOP_FREE) return a;
    return -Math.PI / 2 + (d < 0 ? -TOP_FREE : TOP_FREE);
  };

  /** The arc's steel between `a0` and `a1`: iron, steel. @param {Pt} c @param {number} a0 @param {number} a1 */
  const steelArc = (c, a0, a1, a = 1) =>
    line(rimArc(c, u(ARC_AT), a0, a1), STEEL.iron, u(3.4), a) +
    line(rimArc(c, u(ARC_AT), a0 + 0.02, a1 - 0.02), STEEL.steel, u(2.2), a);

  /**
   * The echo worn: the far word that stays, astern on the spear side. `kind`
   * sets its cut and its dots; `pulse` 0..1 is a renewal's run along the
   * spine, `lit` the whole spine held bright (reduced motion, or Soldier's
   * Fury under a word), `moving` Hasty Refrain's lit outer edge, `elite`
   * the hairline, `dim` Soldier's Fury with no chant or shout on the bearer.
   * @param {Pt} c @param {Pt} v the facing @param {EchoKind} kind
   * @param {{ pulse?: number, lit?: boolean, moving?: boolean, elite?: boolean, dim?: boolean }} [o]
   */
  const echo = (c, v, kind, o = {}) => {
    const a = arcAngle(v);
    const span = ARC_SPAN * (kind === "harmony" ? HARMONY : 1);
    const lo = a - span,
      hi = a + span;
    let s = "";
    if (kind === "rhythm") s += steelArc(c, lo, a - CUT) + steelArc(c, a + CUT, hi);
    else s += steelArc(c, lo, hi);
    s += line(rimArc(c, u(ARC_AT), lo + 0.05, hi - 0.05), PARAGON.gold, u(SPINE), 1);
    if (o.elite)
      s += line(rimArc(c, u(ARC_AT + 2.4), lo + 0.05, hi - 0.05), STEEL.eliteGold, u(0.5), 1);
    if (o.moving && kind === "haste")
      s += line(rimArc(c, u(ARC_AT + 1.4), lo, hi), STEEL.spark, u(0.9), 1);
    const dot = (/** @type {number} */ q) => {
      const m = on(c, u(ARC_AT), q);
      return (
        disc(m[0], m[1], u(DOT), EMBER.glow, 1) + disc(m[0], m[1], u(DOT * 0.45), EMBER.core, 1)
      );
    };
    if (kind === "brand") s += dot(lo + 0.06);
    if (kind === "finale") s += dot(lo + 0.06) + dot(hi - 0.06);
    if (o.lit) s += line(rimArc(c, u(ARC_AT), lo + 0.05, hi - 0.05), STEEL.spark, u(SPINE), 1);
    if (o.pulse !== undefined) {
      const q0 = lo + 0.05,
        q1 = hi - 0.05;
      const head = q0 + (q1 - q0) * Math.min(1, o.pulse + 0.2);
      const tail = q0 + (q1 - q0) * Math.max(0, o.pulse - 0.2);
      s += line(rimArc(c, u(ARC_AT), tail, head), STEEL.spark, u(SPINE + 0.7), 1);
    }
    return o.dim ? `<g opacity="0.5">${s}</g>` : s;
  };

  // ---- the ember -------------------------------------------------------------------------

  /** The ember's radius on the ground at a burned foe's feet, u, and how far it spreads as it dies. */
  const EMBER_R = 2.6;
  const EMBER_GROW = 1.6;
  /**
   * How far below the body's centre the ember sits, u, past the body's radius:
   * clear of the body (BODY) and of the stance and enchantment rings (BODY + 5),
   * so the hot core shows under the feet at its first size. The renderer's
   * `at` is the body's centre and carries no radius, so the offset is a
   * constant from `at`: ACTOR_RADIUS + EMBER_OFF, straight down the screen.
   */
  const EMBER_OFF = 8;

  /**
   * The fire beat: an ember on the ground just below a foe's feet, `t` the body's
   * centre, set by a finale or a refrain, `k` 0..1 over 300 ms: a hot core in a
   * glow, the glow spreading and going out. @param {Pt} t @param {number} k
   */
  const ember = (t, k) => {
    const y = t[1] + u(BODY + EMBER_OFF);
    const r = u(EMBER_R + EMBER_GROW * k);
    const a = 1 - k * 0.85;
    return (
      disc(t[0], y, r, EMBER.glow, a * 0.55) +
      disc(t[0], y, r * 0.55, EMBER.glow, a) +
      disc(t[0], y, r * 0.25, EMBER.core, a)
    );
  };

  /** A finale's ring of embers: one at each foe's feet, all at the same beat. @param {Pt[]} ts @param {number} k */
  const embers = (ts, k) => ts.map((t) => ember(t, k)).join("");

  return { ...D, EMBER, ARC_AT, crest, lead, echo, ember, embers, arcAngle };
};
