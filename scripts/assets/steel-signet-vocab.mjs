// The Steel signet vocabulary: the Warrior's Strength signets, shouts and
// skills for the #5273 study boards, first drawn for Strength board C (#5493).
// It chains on `steel-stance-vocab.mjs` (board B, the stances) and
// `steel-study-vocab.mjs` (board A, the blows) and adds the four grammars the
// rest of Strength needs:
//
// - the worn steel: a buff that is not a stance has no band (body-rings.ts
//   draws a band for `stance` and brass for `enchantment` only), so it is a
//   mark ON THE BODY'S OWN RIM, inside the band's radius (r-4.5..r-0.5), and
//   a stance's band can be worn outside it. The back of the rim is the guard
//   (the yoke: Dolyak, Endure Pain), the rim's front, 0.2 rad above the
//   facing, is the swing (the sliver: Warrior's Cunning, Rage of the Ntouka),
//   as board B's back and front. Back and front marks slide round the rim to
//   keep the top clear: the rim's top is Arcane's, in screen space.
// - the charge: a signet held in the weapon, a spark-white bead in an iron
//   collar on the blade, at the tip (Signet of Strength, the +5 on attacks)
//   or at the hilt (Signet of Stamina, the body's health). It forms over the
//   cast (the gather) and breaks on the attack that spends it (board B's
//   spend, thrown off the blade): Strength's thirteenth swing, hit, miss or
//   block; Stamina's first hit.
// - the bark: a shout is the renderer's cool ring leaving the body, and
//   Steel's is a hard steel edge riding that ring, in front of the body or
//   toward the foe it named. Never a second ring.
// - the breath: Lion's Comfort's steel drawn in to the chest, Flourish's edge
//   re-lit along the blade.
//
// The top of the rim and the band's top are left free: they are Arcane's.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelStanceVocab } from "./steel-stance-vocab.mjs";

/** @typedef {[number, number]} Pt */

export const steelSignetVocab = (/** @type {number} */ S) => {
  const V = steelStanceVocab(S);
  const { u, BODY, STEEL, TAU, on, add, dir, rot, hand, star, lerp } = V;
  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  const ELITE_W = 0.5;
  /** The rim band the worn steel rides: inside the body's edge, under the band. 4 u, so 4 px at game zoom. */
  const RIM_IN = BODY - 4.5;
  const RIM_OUT = BODY - 0.5;
  /** The rim's top, in screen space, is Arcane's: this many rad each side of screen-up stay free. */
  const TOP_FREE = 0.5;
  /** The pennant's tip never stands higher than this over the centre, u: under the bar at r+8. */
  const PENNANT_TOP = BODY + 5;
  /** Screen-up, in a y-down canvas. */
  const UP = -Math.PI / 2;
  /** A signed angle wrapped to (-π, π]. @param {number} a */
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  /**
   * Where a rim mark of half-width `half` centred on `a` sits: slid round
   * the rim until its whole width clears the top sector, the nearer way.
   * @param {number} a the mark's own place, rad @param {number} half the mark's half-width, rad
   */
  const offTop = (a, half) => {
    const d = wrap(a - UP);
    const keep = TOP_FREE + half;
    if (Math.abs(d) >= keep) return a;
    return UP + (d > -1e-9 ? keep : -keep); // a dead tie goes screen-right
  };
  /**
   * Where a back mark sits: opposite the facing, slid off the top. A body
   * facing the camera carries its back marks to the side, screen-right, not
   * over the badge. @param {Pt} v the way the body faces @param {number} half rad
   */
  const backOf = (v, half) => offTop(ang(v) + Math.PI, half);
  /**
   * Where a front mark sits: 0.2 rad off the facing to the shield side, clear
   * of the weapon hand, slid off the top the same way. A body facing screen-up
   * wears its sliver on the shoulder, not over the badge.
   * @param {Pt} v the way the body faces @param {number} half rad
   */
  const frontOf = (v, half) => offTop(ang(v) - 0.2, half);
  /**
   * The pennant's root never sits lower on the rim than this, rad from
   * screen-up: its pole rises screen-up, and from lower down it would cross
   * the body. A north-facer's climbs to the shoulder, screen-right.
   */
  const SHOULDER = Math.PI / 2 - 0.25;
  /** The renderer's shout ring: cool, 2 px, leaving the body's edge over 0.3 s (shout-marks.ts). */
  const SHOUT = "#9fdcff";

  /** An arc of points on the circle round `c`. @param {Pt} c @param {number} r @param {number} a0 @param {number} a1 */
  const arc = (c, r, a0, a1, n = 8) => {
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push(on(c, r, a0 + ((a1 - a0) * i) / n));
    return pts;
  };
  /** A filled ring segment, iron, with a steel face. @param {Pt} c @param {number} rIn @param {number} rOut @param {number} a0 @param {number} a1 */
  const segment = (c, rIn, rOut, a0, a1, fill = STEEL.steel, a = 1, stroke = STEEL.iron) =>
    poly(
      [...arc(c, u(rIn), a0, a1), ...arc(c, u(rOut), a1, a0)],
      fill,
      a,
      `stroke="${stroke}" stroke-width="${f(u(stroke === STEEL.iron ? 0.8 : 1.1))}" stroke-linejoin="round"`,
    );

  // ---- the worn steel ------------------------------------------------------------

  /**
   * The yoke: a steel arc on the back of the body's rim, where the body does
   * not face, inside the band. `heavy` is Dolyak's: iron, with two steel
   * pegs down to the floor behind it, the body rooted. Otherwise Endure
   * Pain's: steel, wide, lit along its outer edge, the extra body carried.
   * @param {Pt} c @param {Pt} v the way it faces
   */
  const yoke = (c, v, heavy = false) => {
    const span = heavy ? 0.75 : 1.05;
    const back = backOf(v, span);
    let s = segment(
      c,
      RIM_IN,
      RIM_OUT,
      back - span,
      back + span,
      heavy ? STEEL.iron : STEEL.steel,
      1,
      heavy ? STEEL.steel : STEEL.iron,
    );
    if (heavy) {
      for (const k of [-0.45, 0.45]) {
        const top = on(c, u(RIM_OUT - 0.4), back + k);
        const foot = on(c, u(BODY + 4.2), back + k * 0.9);
        s += line([top, foot], STEEL.iron, u(2.6), 1);
        s += line([top, foot], STEEL.steel, u(1.1), 1);
        s += disc(foot[0], foot[1], u(1.5), STEEL.iron, 1);
      }
      s += line(
        arc(c, u(RIM_OUT - 0.6), back - span * 0.8, back + span * 0.8),
        STEEL.steel,
        u(0.6),
        0.9,
      );
    } else {
      s += line(
        arc(c, u(RIM_OUT - 0.5), back - span * 0.9, back + span * 0.9),
        STEEL.edge,
        u(0.6),
        0.95,
      );
    }
    return s;
  };

  /**
   * The sliver: a lit steel sliver on the rim at the weapon hand's side, the
   * swing that nothing stops. `o.elite` is Rage of the Ntouka's, with the
   * gold hairline and three iron ticks trailing it round the rim, the
   * recharge its uses lengthen. @param {Pt} c @param {Pt} v the way it faces
   * @param {{ elite?: boolean }} [o]
   */
  const sliver = (c, v, o = {}) => {
    const span = 0.5;
    const a = frontOf(v, span);
    /** The teeth trail away from the top, in screen space, so they never reach into Arcane's sector. */
    const trail = wrap(a - UP) >= 0 ? 1 : -1;
    let s = segment(c, RIM_IN + 0.4, RIM_OUT, a - span, a + span, STEEL.steel);
    s += line(arc(c, u(RIM_OUT - 0.5), a - span * 0.9, a + span * 0.9), STEEL.edge, u(0.7), 1);
    if (o.elite) {
      s += line(
        arc(c, u(RIM_IN + 1.3), a - span * 0.8, a + span * 0.8),
        STEEL.eliteGold,
        u(ELITE_W),
        1,
      );
      for (let k = 1; k <= 3; k++) {
        const b = a + trail * (span + 0.28 * k);
        s += line([on(c, u(RIM_IN + 0.8), b), on(c, u(RIM_OUT - 0.2), b)], STEEL.iron, u(1.2), 1);
      }
    }
    return s;
  };

  /**
   * The flick: Rage of the Ntouka's per-use beat, a grey pane the size of the
   * lock layer's flicked open at the hand slot and shut, 200 ms, from the
   * trigger's `recharge-lengthened`. `t` 0..1. @param {Pt} c @param {Pt} t
   */
  const flick = (c, t, k = 0.5) => {
    const h = hand(c, t);
    const at = add(h, [0, -1], u(5));
    const w = u(3.2) * (1 - Math.abs(k - 0.5) * 1.2);
    const hgt = u(4.2);
    return poly(
      [
        [at[0] - w, at[1] - hgt],
        [at[0] + w, at[1] - hgt],
        [at[0] + w, at[1] + hgt],
        [at[0] - w, at[1] + hgt],
      ],
      "#8d939b",
      0.9,
      `stroke="${STEEL.ironDark}" stroke-width="${f(u(0.6))}"`,
    );
  };

  // ---- the charge ----------------------------------------------------------------

  /**
   * Where the charge sits on the blade: the tip (Signet of Strength) or the
   * hilt (Signet of Stamina), for a weapon at `rest` as `weapon()` poses it.
   * @param {Pt} c @param {Pt} t @param {"tip" | "hilt"} where
   */
  const heldAt = (c, t, where) => {
    const h = hand(c, t);
    const a = rot(dir(c, t), -1.0);
    return where === "tip" ? add(h, a, u(15)) : add(h, a, u(4.5));
  };

  /**
   * The charge: a spark-white bead in an iron collar held on the blade, the
   * signet worn. `elite` is never true here; the hairline is kept for a later
   * board. @param {Pt} c @param {Pt} t @param {"tip" | "hilt"} where
   */
  const held = (c, t, where, k = 1) => {
    const at = heldAt(c, t, where);
    const r = u(2.6) * k;
    let s = disc(at[0], at[1], r * 1.25, STEEL.iron, 1);
    s += disc(at[0], at[1], r, STEEL.spark, 1);
    s += star(at, r * 1.9, STEEL.spark, 0.7 * k, 4);
    return s;
  };

  /**
   * The gather: a signet's cast, a steel ring tightening onto the blade where
   * the charge will sit, over the cast bar (`CastFrame.beat`). `k` 0..1.
   * The renderer's own cast glow at the weapon plays under it.
   * @param {Pt} c @param {Pt} t @param {"tip" | "hilt"} where @param {number} k
   */
  const gather = (c, t, where, k) => {
    const at = heldAt(c, t, where);
    const r = u(9 - 6 * k);
    let s = `<circle cx="${f(at[0])}" cy="${f(at[1])}" r="${f(r)}" fill="none" stroke="${STEEL.steel}" stroke-width="${f(u(0.9))}" stroke-opacity="${f(0.5 + 0.5 * k)}"/>`;
    s += disc(at[0], at[1], u(1.2 + 1.4 * k), STEEL.spark, 0.4 + 0.6 * k);
    return s;
  };

  /**
   * The break: the charge spent by the hit, thrown off the blade along the
   * swing with board B's spark, 250 ms; `k` 0..1. `spentBy` or the
   * render-only `endedBySwing` names the hit. @param {Pt} c @param {Pt} t
   * @param {"tip" | "hilt"} where @param {number} k
   */
  const breakHeld = (c, t, where, k) => {
    const at = heldAt(c, t, where);
    const d = dir(c, t);
    const thrown = add(at, d, u(3 + 8 * k));
    let s = star(thrown, u(4.2 * (1 - k * 0.4)), STEEL.spark, 1 - k * 0.6, 6);
    for (const side of [-1, 1]) {
      const p = add(add(at, d, u(2 + 5 * k)), rot(d, (side * Math.PI) / 2), u(2 + 3 * k));
      s += disc(p[0], p[1], u(1.1 * (1 - k * 0.5)), STEEL.steel, 1 - k * 0.6);
    }
    s += disc(at[0], at[1], u(2.6) * (1 - k), STEEL.iron, 1 - k);
    return s;
  };

  // ---- the bark ------------------------------------------------------------------

  /**
   * The renderer's shout ring: one thin cool ring leaving the body's edge and
   * growing to earshot over 0.3 s. `k` 0..1 is its age. @param {Pt} c @param {number} k
   */
  const shoutRing = (c, k) =>
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(BODY + 2 + 40 * k))}" fill="none" stroke="${SHOUT}" stroke-width="${f(u(2))}" stroke-opacity="${f(0.9 * (1 - k * 0.6))}"/>`;

  /**
   * The renderer's shout chevron over an ally it helped: a cool V rising
   * over the body, 1 s. @param {Pt} c
   */
  const shoutChevron = (c, k = 0.3) => {
    const top = add(c, [0, -1], u(BODY + 19 + 4 * k));
    return line(
      [add(top, [-1, 0.9], u(4)), top, add(top, [1, 0.9], u(4))],
      SHOUT,
      u(1.8),
      0.9 - k * 0.5,
    );
  };

  /**
   * The bark: Steel's hard edge riding the renderer's ring, a short iron-
   * outlined steel arc on the ring's front toward `v`, lit on its leading
   * edge, leaving with the ring; `k` 0..1 is the ring's age. `rise` is I
   * Meant to Do That from the floor: the bark stands up off the ground as a
   * wedge instead of riding the front. @param {Pt} c @param {Pt} v @param {number} k
   * @param {{ rise?: boolean, elite?: boolean }} [o]
   */
  const bark = (c, v, k, o = {}) => {
    const r = BODY + 2 + 40 * k;
    const a = ang(v);
    const span = 0.42 - 0.12 * k;
    const alpha = 1 - k * 0.4;
    if (o.rise) {
      const base = on(c, u(r), a);
      const tip = add(base, [0, -1], u(10 + 5 * k));
      const s1 = poly(
        [add(base, [1, 0], u(3.2)), tip, add(base, [-1, 0], u(3.2))],
        STEEL.steel,
        alpha,
        `stroke="${STEEL.iron}" stroke-width="${f(u(0.8))}" stroke-linejoin="round"`,
      );
      return s1 + line([add(base, [v[0] > 0 ? 1 : -1, 0], u(2.4)), tip], STEEL.edge, u(0.8), alpha);
    }
    let s = segment(c, r - 2.2, r + 2.2, a - span, a + span, STEEL.steel, alpha);
    s += line(arc(c, u(r + 1.6), a - span * 0.9, a + span * 0.9), STEEL.edge, u(0.9), alpha);
    if (o.elite)
      s += line(
        arc(c, u(r - 0.9), a - span * 0.8, a + span * 0.8),
        STEEL.eliteGold,
        u(ELITE_W),
        alpha,
      );
    return s;
  };

  /**
   * The sight: You Will Die's mark on the foe it named, a steel V pointing
   * down over the foe's badge, under its bar, the shout's own chevron turned
   * on a foe. 1 s, always the same. @param {Pt} t
   */
  const sight = (t, k = 0.3) => {
    const tip = add(t, [0, -1], u(BODY + 1.5 + k));
    const l = add(tip, [-1, -0.9], u(5.5));
    const r = add(tip, [1, -0.9], u(5.5));
    return (
      line([l, tip, r], STEEL.iron, u(3.4), 1 - k * 0.5) +
      line([l, tip, r], STEEL.steel, u(1.7), 1 - k * 0.5) +
      line([lerp(l, tip, 0.2), tip], STEEL.edge, u(0.6), 1 - k * 0.5)
    );
  };

  /**
   * The stitches: I Will Survive worn, steel stitches across the back of the
   * rim, one per condition the body wears (`worn`), up to four; with none, a
   * single bare thread, nothing to mend. @param {Pt} c @param {Pt} v @param {number} count
   */
  const stitches = (c, v, count) => {
    const back = backOf(v, 0.9);
    const n = Math.min(4, count);
    let s = line(
      arc(c, u(RIM_IN + 1.5), back - 0.9, back + 0.9),
      STEEL.steel,
      u(0.6),
      n === 0 ? 0.6 : 0.9,
    );
    for (let i = 0; i < n; i++) {
      const b = back + (i - (n - 1) / 2) * 0.42;
      s += line(
        [on(c, u(RIM_IN - 0.4), b - 0.09), on(c, u(RIM_OUT + 0.4), b + 0.09)],
        STEEL.iron,
        u(1.8),
        1,
      );
      s += line(
        [on(c, u(RIM_IN - 0.4), b - 0.09), on(c, u(RIM_OUT + 0.4), b + 0.09)],
        STEEL.steel,
        u(0.8),
        1,
      );
    }
    return s;
  };

  /**
   * The threads: I Will Avenge You's shout, a thin steel thread from the
   * body to each dead ally within compass range, lit at the body's end,
   * with the ring; `k` 0..1. @param {Pt} c @param {Pt[]} dead @param {number} k
   */
  const threads = (c, dead, k) => {
    let s = "";
    for (const d of dead) {
      const end = lerp(c, d, Math.min(1, 0.25 + k));
      s += line([c, end], STEEL.iron, u(1.6), 0.9 - k * 0.4);
      s += line([c, end], STEEL.steel, u(0.6), 1 - k * 0.4);
      s += disc(end[0], end[1], u(1.4), STEEL.edge, 1 - k * 0.5);
    }
    return s;
  };

  /**
   * The pennant: I Will Avenge You worn, a steel strip on a pole standing
   * screen-up off the back of the rim, iron-edged and lit at its tip,
   * streaming out away from the body. The pole is 12 u but never tops r+5
   * over the centre, so it stays under the bar whichever way the body
   * faces; its root never sits below the shoulder, and from the shoulder
   * the pole leans out, so it never crosses the body either. One size
   * however many fell. @param {Pt} c @param {Pt} v
   */
  const pennant = (c, v) => {
    let back = backOf(v, 0.35);
    const d = wrap(back - UP);
    if (Math.abs(d) > SHOULDER) back = UP + (d > -1e-9 ? SHOULDER : -SHOULDER);
    const root = on(c, u(RIM_OUT), back);
    // Screen-up, leaning out by up to 0.3 rad as the root nears the shoulder (none for a south-facer's at 0.85 rad).
    const lean = (0.3 * Math.max(0, Math.abs(wrap(back - UP)) - 0.9)) / (SHOULDER - 0.9);
    const up = /** @type {Pt} */ ([Math.sign(Math.cos(back)) * Math.sin(lean), -Math.cos(lean)]);
    const rise = Math.min(u(12), (root[1] - (c[1] - u(PENNANT_TOP))) / Math.cos(lean));
    const pole = add(root, up, rise);
    const out = /** @type {Pt} */ ([Math.cos(back) >= 0 ? 1 : -1, 0]);
    const tip = add(add(pole, out, u(7.5)), up, -u(1.5));
    const low = add(pole, up, -u(5));
    return (
      line([root, pole], STEEL.iron, u(1.6), 1) +
      poly(
        [pole, tip, low],
        STEEL.steel,
        1,
        `stroke="${STEEL.iron}" stroke-width="${f(u(0.7))}" stroke-linejoin="round"`,
      ) +
      line([pole, tip], STEEL.edge, u(0.6), 1)
    );
  };

  // ---- the breath ----------------------------------------------------------------

  /**
   * The breath: Lion's Comfort's heal, three short steel strokes drawn in to
   * the chest from the shield side, the one place on the body the blows have
   * not used, over the renderer's green float; `k` 0..1. @param {Pt} c @param {Pt} t @param {number} k
   */
  const breath = (c, t, k) => {
    const side = rot(dir(c, t), -0.9);
    let s = "";
    for (const off of [-0.35, 0, 0.35]) {
      const way = rot(side, off);
      const far = add(c, way, u(BODY + 9 - 6 * k));
      const near = add(c, way, u(BODY + 3 - 3 * k));
      s += line([far, near], STEEL.iron, u(2), 0.9 - k * 0.4);
      s += line([far, near], STEEL.edge, u(0.8), 1 - k * 0.4);
    }
    return s + disc(c[0], c[1], u(2.5 + 2 * k), STEEL.edge, 0.6 * (1 - k));
  };

  /**
   * The reload: Flourish's edge re-lit along the blade from hilt to tip, a
   * bright steel run with a spark at its head, over `k` 0..1; with `energy`
   * (an attack skill was recharging), board A's glint at the hand follows.
   * @param {Pt} c @param {Pt} t @param {number} k
   */
  const reload = (c, t, k, energy = false) => {
    const h = hand(c, t);
    const a = rot(dir(c, t), -1.0);
    const head = add(h, a, u(3 + 13 * k));
    let s = line([add(h, a, u(2)), head], STEEL.edge, u(1.4), 1);
    s += star(head, u(3.6), STEEL.spark, 0.95, 4);
    if (energy && k > 0.6) s += V.glint(c, t);
    return s;
  };

  return {
    ...V,
    RIM_IN,
    RIM_OUT,
    SHOUT,
    TAU,
    arc,
    frontOf,
    yoke,
    sliver,
    flick,
    heldAt,
    held,
    gather,
    breakHeld,
    shoutRing,
    shoutChevron,
    bark,
    sight,
    stitches,
    threads,
    pennant,
    breath,
    reload,
  };
};
