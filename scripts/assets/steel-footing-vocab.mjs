// The Steel footing vocabulary: Tactics board K (#5599, the stances and the
// blows) on top of board J's blocks (`steel-block-vocab.mjs`, which sits on
// H's sword, G's smashes, F's hammer, E's sweeps, D's axe, A's Steel and B's
// stance band) and board C's signets (`steel-signet-vocab.mjs`, for the
// gather and the breath). A's bite, stamp, fall, wound, glint and hairline,
// B's band, stride, teeth and plate, C's breath, E's crit mark, H's lead-in,
// vein and hamstring and J's guard marks are reused unchanged. K adds the one
// idea the rest of Tactics brings: the footing, the Warrior keeping its feet
// or spending them.
//
// - the footing mark (Balanced Stance, Steady Stance worn): an iron-outlined
//   steel sole lying along the bottom of B's band, ±0.38 rad round straight
//   down, r+0.2..r+2.4, with cleats under it to r+3.6. Balanced's sole has a
//   cleat at each end, two feet set apart; Steady's has one anchor in the
//   middle and A's gold hairline along the sole (the elite). One place only,
//   the bottom: never the diagonals (B's plate), never the flanks (J's
//   guards), never the top (Arcane's charms, Monk 4A's crescents). At game
//   zoom the two collapse to one look, the band weighted at its bottom, and
//   the status icon names the stance.
// - the drill (Soldier's Stance, Soldier's Speed worn): B's teeth and B's
//   stride, lit (a spark-white tick at each tip) while `worn` holds a shout or
//   chant, at 40% while it does not, as J's Soldier's Defense bars.
// - the fall, clamped: A's fall (the stamp at 2, a full ring, three iron
//   ticks thrown off its far side) with K's clamp on it. The ring is
//   flattened, then cut, and each tick turned toward level, then left out,
//   until nothing enters any body's bar band. The self-fall is this fall on
//   the Warrior's own body, its ticks thrown away from the foe it struck;
//   the shove's fall is the same on the foe.
// - the push (Shove): H's lead-in from the Warrior's hand to the foe's near
//   side, then a short blunt level ram ending on a flat palm pressed to the
//   near rim, two iron chevrons on the ram pointing in, A's gold hairline
//   along it (the elite). No fan, no hook, no slab, no crossing blade.
//
// The clamp: every K mark tests each body's bar band, measured to the
// dashed line's full width (r+8 up 16 u, r+7 either side), wider than H's
// 17 u so nothing crosses the line the board draws. The footing stays in
// the band (to r+3.6). The push rides H's slash line at the foe's chest,
// coming in from the Warrior's side, and steps to the waist and the knee
// when a neighbour's band covers the chest; the lead-in is H's, which steps
// round every band.

import { disc, line, poly, f } from "./skill-signature-study-lib.mjs";
import { steelBlockVocab } from "./steel-block-vocab.mjs";
import { steelSignetVocab } from "./steel-signet-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {"balanced" | "steady"} FootKind */

export const steelFootingVocab = (/** @type {number} */ S) => {
  const J = steelBlockVocab(S);
  const C2 = steelSignetVocab(S);
  const { u, BODY, STEEL, add, on, dir, star, slashLine, leadIn } = J;

  // K ships no new hex: the sole and the ram are A's steel, edge and iron,
  // the hairline A's elite gold, the drill's tick A's spark.

  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);

  // A body's bar band, measured to the dashed line the board draws: from its
  // r+8 line up 16 u, r+7 either side.
  const BAR_BAND = u(16);
  const HALF = u(BODY + 7);
  const lineOf = (/** @type {Pt} */ b) => b[1] - u(BODY + 8);
  const inBand = (/** @type {Pt} */ p, /** @type {number} */ hw, /** @type {Pt} */ b) =>
    Math.abs(p[0] - b[0]) <= HALF + hw && p[1] - hw < lineOf(b) && p[1] + hw > lineOf(b) - BAR_BAND;
  const clear = (/** @type {Pt[]} */ pts, /** @type {number} */ hw, /** @type {Pt[]} */ bodies) =>
    pts.every((p) => bodies.every((b) => !inBand(p, hw, b)));

  /** Iron-outlined steel, the sole's and the ram's skin. @param {Pt[]} pts */
  const skin = (pts, fill = STEEL.steel) =>
    poly(
      pts,
      fill,
      1,
      `stroke="${STEEL.iron}" stroke-width="${f(u(0.8))}" stroke-linejoin="round"`,
    );

  // ---- the footing mark --------------------------------------------------------------

  /** The sole's half span round straight down, rad: it ends where B's plate (π/4 ± 0.42) would begin. */
  const SOLE = 0.38;
  const DOWN = Math.PI / 2;
  /** The sole's inner and outer radius over the body's, and the cleats' reach. */
  const SOLE_IN = BODY + 0.2;
  const SOLE_OUT = BODY + 2.4;
  const CLEAT = BODY + 3.6;

  /**
   * The footing mark: Balanced (`balanced`) or Steady (`steady`) worn. A
   * steel sole along the band's bottom; Balanced's two cleats at its ends,
   * Steady's one anchor in its middle and the gold hairline. `a` fades it
   * (the end). @param {Pt} c @param {FootKind} kind @param {{ a?: number }} [o]
   */
  const footing = (c, kind, o = {}) => {
    /** @type {Pt[]} */
    const inner = [],
      outer = [];
    const n = 10;
    for (let i = 0; i <= n; i++) {
      const a = DOWN - SOLE + (i / n) * SOLE * 2;
      inner.push(on(c, u(SOLE_IN), a));
      outer.push(on(c, u(SOLE_OUT), a));
    }
    let s = skin([...inner, ...outer.slice().reverse()]);
    s += line(outer.slice(1, n), STEEL.edge, u(0.6), 1);
    /** A cleat under the sole at `a`, `w` rad wide at its root. @param {number} a @param {number} w */
    const cleat = (a, w) => {
      const pts = /** @type {Pt[]} */ ([
        on(c, u(SOLE_OUT - 0.2), a - w),
        on(c, u(CLEAT), a - w * 0.35),
        on(c, u(CLEAT), a + w * 0.35),
        on(c, u(SOLE_OUT - 0.2), a + w),
      ]);
      return skin(pts) + line([pts[1], pts[2]], STEEL.edge, u(0.5), 1);
    };
    if (kind === "balanced") {
      s += cleat(DOWN - SOLE + 0.07, 0.07) + cleat(DOWN + SOLE - 0.07, 0.07);
    } else {
      s += cleat(DOWN, 0.11);
      /** @type {Pt[]} */
      const hair = [];
      for (let i = 1; i < n; i++) hair.push(on(c, u(BODY + 1.3), DOWN - SOLE + (i / n) * SOLE * 2));
      s += line(hair, STEEL.eliteGold, u(0.5), 1);
    }
    return o.a !== undefined && o.a < 1 ? `<g opacity="${f(o.a)}">${s}</g>` : s;
  };

  // ---- the drill -------------------------------------------------------------------

  /** The drill's dim: the mark's opacity while `worn` holds no shout or chant, as J's bars. */
  const DIM = 0.4;

  /**
   * The drill: Soldier's Stance (`teeth`, B's three teeth, gold-haired) or
   * Soldier's Speed (`stride`, B's stride). `lit` while `worn` holds a shout
   * or chant: full, a spark-white tick at each tip; else at 40%. `moving` is
   * B's: the stride stands out long behind a moving body, folded otherwise.
   * @param {Pt} c @param {Pt} v the facing, or the way it moves
   * @param {"teeth" | "stride"} kind @param {{ lit?: boolean, moving?: boolean, a?: number }} [o]
   */
  const drill = (c, v, kind, o = {}) => {
    const lit = o.lit ?? true;
    let s;
    /** @type {Pt[]} */
    let tips;
    if (kind === "teeth") {
      s = J.teeth(c, v, { n: 3, kind: "tooth", elite: true });
      const a0 = ang(v);
      tips = [0, 1, 2].map((i) => on(c, u(BODY + 6.6), a0 - 0.3 + (i - 1) * 0.45));
    } else {
      const moving = o.moving ?? true;
      s = J.stride(c, v, { moving });
      tips = [add(add(c, v, -u(J.OUT + 0.5)), v, u(moving ? 3 : 1.8))];
    }
    if (lit) for (const p of tips) s += star(p, u(1.6), STEEL.spark, 1);
    const a = (o.a ?? 1) * (lit ? 1 : DIM);
    return a < 1 ? `<g opacity="${f(a)}">${s}</g>` : s;
  };

  // ---- the fall, clamped -------------------------------------------------------------

  /**
   * A's fall with K's clamp: the stamp at 2 (a full ring under the feet)
   * and three iron ticks thrown off its far side, away from `from`. The
   * ring is flattened (0.75, 0.55), then cut where it would enter a bar
   * band; each tick is turned toward level, then left out, until it clears
   * every band in `others` (and the fallen body's own). `t` the body that
   * falls, `from` the body that threw it (for the self-fall, the foe it
   * struck). @param {Pt} t @param {Pt} from @param {Rnd} rnd @param {Pt[]} [others]
   */
  const fall = (t, from, rnd, others = []) => {
    const bodies = [t, ...others];
    const d = dir(from, t);
    const a0 = ang(d);
    const feet = /** @type {Pt} */ ([t[0], t[1] + u(BODY) * 0.55]);
    const rx = u(BODY + 6) * 1.3;
    const w = u(3) * 1.3;
    const hw = u(0.8);
    const n = 36;
    /** @param {number} r @param {number} sq @param {number} i */
    const at = (r, sq, i) => {
      const a = (i / n) * Math.PI * 2;
      return /** @type {Pt} */ ([feet[0] + Math.cos(a) * r, feet[1] + Math.sin(a) * r * 0.42 * sq]);
    };
    const ring = (/** @type {number} */ sq) => {
      /** @type {Pt[]} */
      const outer = [],
        inner = [],
        rim = [];
      for (let i = 0; i <= n; i++) {
        outer.push(at(rx + w, sq, i));
        inner.push(at(rx, sq, i));
        rim.push(at(rx + w + u(0.9), sq, i));
      }
      return { outer, inner, rim };
    };
    let s = "";
    let sq = 1;
    let drawn = false;
    for (const k of [1, 0.75, 0.55]) {
      const R = ring(k);
      if (!clear(R.rim, hw, bodies)) continue;
      sq = k;
      s +=
        poly([...R.outer, ...R.inner.slice().reverse()], STEEL.ironDark, 0.95) +
        line(R.rim, STEEL.stance, u(1.6), 0.9);
      drawn = true;
      break;
    }
    if (!drawn) {
      // Cut: the flattest ring, drawn only in the runs that clear.
      sq = 0.55;
      const R = ring(sq);
      /** @type {Pt[][]} */
      const runs = [];
      /** @type {Pt[]} */
      let run = [];
      R.rim.forEach((p, i) => {
        const ok = clear([p, R.inner[i]], hw, bodies);
        if (ok) run.push(/** @type {Pt} */ ([i, 0]));
        if ((!ok || i === n) && run.length > 1) runs.push(run);
        if (!ok) run = [];
      });
      for (const r of runs) {
        const idx = r.map((q) => q[0]);
        const o2 = idx.map((i) => R.outer[i]);
        const i2 = idx.map((i) => R.inner[i]);
        s +=
          poly([...o2, ...i2.slice().reverse()], STEEL.ironDark, 0.95) +
          line(
            idx.map((i) => R.rim[i]),
            STEEL.stance,
            u(1.6),
            0.9,
          );
      }
    }
    for (let i = 0; i < 3; i++) {
      const jitter = (rnd() - 0.5) * 0.2;
      const len = u(4 + rnd() * 3);
      const aim = a0 + (i - 1) * 0.5 + jitter;
      const level = Math.cos(aim) >= 0 ? 0 : Math.PI;
      for (const flat of [0, 0.5, 0.8, 1]) {
        const a = aim + Math.atan2(Math.sin(level - aim), Math.cos(level - aim)) * flat;
        const way = /** @type {Pt} */ ([Math.cos(a), Math.sin(a) * 0.42 * sq]);
        const p0 = /** @type {Pt} */ ([
          feet[0] + Math.cos(a) * u(BODY + 10),
          feet[1] + Math.sin(a) * u(BODY + 10) * 0.42 * sq,
        ]);
        const p1 = add(p0, way, len);
        if (!clear([p0, p1], hw, bodies)) continue;
        s += line([p0, p1], STEEL.iron, u(1.6), 0.95);
        break;
      }
    }
    return s;
  };

  /**
   * The self-fall: Desperation Blow's and Drunken Blow's own knockdown, a
   * hit on the Warrior in the blow's own message. A's fall, clamped, on the
   * Warrior's feet, its ticks thrown away from the foe it struck; no lead-in
   * and nothing from the foe toward it. @param {Pt} c the Warrior @param {Pt} t the foe
   * @param {Rnd} rnd @param {Pt[]} [others]
   */
  const selfFall = (c, t, rnd, others = []) => fall(c, t, rnd, [t, ...others]);

  // ---- the push ----------------------------------------------------------------------

  /** The ram's length and half thickness, the palm's half height, u. */
  const RAM = 12;
  const RW = 2.4;
  const PALM = 5.5;

  /**
   * The push: Shove's hit. H's lead-in from the Warrior's hand to the near
   * side, then a short blunt level ram (12 u) ending on a flat palm pressed
   * to the near rim, two iron chevrons on it pointing in, the gold hairline
   * along it. At the foe's chest on H's slash line, from the Warrior's side,
   * raised 3 u when the palm would dip into the Warrior's band (the foe due north);
   * stepped to the waist, then the knee, when a band covers the chest; left
   * out if none clears (the fall and the float still carry it).
   * @param {Pt} c the Warrior @param {Pt} t the foe @param {{ others?: Pt[], elite?: boolean }} [o]
   */
  const push = (c, t, o = {}) => {
    const others = o.others ?? [];
    const bodies = [c, t, ...others];
    const L = slashLine(c, t, { others });
    const sx = L.s;
    const hw = u(1.5);
    for (const dy of [-3, -6, 3, 8]) {
      const y = t[1] + u(dy);
      const tip = /** @type {Pt} */ ([t[0] - sx * u(BODY - 1.5), y]);
      const root = /** @type {Pt} */ ([tip[0] - sx * u(RAM), y]);
      const palmTop = /** @type {Pt} */ ([tip[0], y - u(PALM)]);
      const palmBot = /** @type {Pt} */ ([tip[0], y + u(PALM)]);
      if (!clear([root, tip, palmTop, palmBot], hw, bodies)) continue;
      const lead = leadIn(c, t, root, others);
      const third = Math.round(lead.length / 3);
      let s = "";
      for (let j = 0; j < 3; j++) {
        const seg = lead.slice(j * third, j === 2 ? lead.length : (j + 1) * third + 1);
        s +=
          line(seg, STEEL.iron, u(2), 0.18 + j * 0.12) +
          line(seg, STEEL.motion, u(1), 0.3 + j * 0.2);
      }
      const back = /** @type {Pt} */ ([tip[0] - sx * u(1.8), y]);
      s += skin([
        [root[0], y - u(RW)],
        [back[0], y - u(RW)],
        [back[0], y + u(RW)],
        [root[0], y + u(RW)],
      ]);
      s += line(
        [
          [root[0] + sx * u(0.5), y - u(RW * 0.55)],
          [back[0], y - u(RW * 0.55)],
        ],
        STEEL.edge,
        u(0.6),
        1,
      );
      if (o.elite ?? true)
        s += line(
          [
            [root[0] + sx * u(1), y + u(0.3)],
            [back[0], y + u(0.3)],
          ],
          STEEL.eliteGold,
          u(0.5),
          1,
        );
      for (const k of [0.3, 0.62]) {
        const x = root[0] + sx * u(RAM) * k;
        s += line(
          [
            [x, y - u(1.8)],
            [x + sx * u(1.8), y],
            [x, y + u(1.8)],
          ],
          STEEL.iron,
          u(0.7),
          1,
        );
      }
      s += skin([
        [tip[0] - sx * u(2.2), palmTop[1]],
        [tip[0], palmTop[1] + u(0.6)],
        [tip[0], palmBot[1] - u(0.6)],
        [tip[0] - sx * u(2.2), palmBot[1]],
      ]);
      s += line(
        [
          [tip[0], palmTop[1] + u(1)],
          [tip[0], palmBot[1] - u(1)],
        ],
        STEEL.edge,
        u(0.6),
        1,
      );
      return s + disc(tip[0], y, u(0.9), STEEL.spark, 0.9);
    }
    return "";
  };

  return {
    ...J,
    gather: C2.gather,
    breath: C2.breath,
    shoutRing: C2.shoutRing,
    DIM,
    inBand,
    footing,
    drill,
    fall,
    selfFall,
    push,
  };
};
