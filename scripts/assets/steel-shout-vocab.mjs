// The Steel shout vocabulary: Tactics board L (#5613, the shouts) on top of
// board K's footing (`steel-footing-vocab.mjs`, which sits on J's blocks,
// H's sword, G's smashes, F's hammer, E's sweeps, D's axe, A's Steel and B's
// stance band) and board C's signets (`steel-signet-vocab.mjs`, for the bark,
// the stitches, the pennant, the sight and the breath). A's fall, glint and
// hairline, B's band, teeth, stride and plate, C's bark, stitches, pennant
// and breath, F's smash, J's guard marks and flare and K's sole, drill and
// clamped fall are reused unchanged. L adds the one idea the shouts bring:
// the order heard.
//
// - the rally mark (Watch Yourself!, "Charge!", "Retreat!", "Shields Up!",
//   To the Limit!, "Fear Me!" worn): one small iron-outlined steel plate on
//   the body's own rim (C's rim band, r-4.5..r-0.5, inside the stance band),
//   ±0.24 rad wide, beside C2's stitches on the back of the rim: from 1.45
//   rad round the stitches' own centre, stepped round until it clears the
//   top (Arcane's), the stitches, C's yoke and sliver and C2's pennant. Each
//   status engraves its own small iron shape on the plate: an eye (Watch
//   Yourself!), a chevron out (Charge, with A's gold hairline, the elite), a
//   chevron in (Retreat), a bracket (Shields Up), a capped bar (To the
//   Limit), a sawtooth (Fear Me). At game zoom the six collapse to one
//   plate, "under a shout", and the status icon names the shout.
// - the stacking rule: one plate per body however many of the six it wears.
//   The owner is the first of them in `worn`, which the renderer sorts by
//   status id (`arena-scene.ts` sorts `wornIds`), as Arcane's burdens pick
//   the one that draws a shared ghost; the others paint nothing. C2's
//   stitches and pennant keep their own places beside it.
// - the moving read ("Charge!", "Retreat!"): the plate's outer edge lit
//   spark-white while `moving`, plain while the body stands. A state, never
//   the 33%.
// - the break (Watch Yourself! spent by its third attack, `spentBy` or
//   `endedBySwing`): the plate cracks across its middle and its two halves
//   slide apart along the rim and fade, 250 ms. No spark, no splinters (J's
//   guard flare), nothing thrown forward (B's spend).
// - the sweep ("None Shall Pass!"): K's clamped fall under each knocked foe,
//   its ticks thrown away from where the Warrior shouted. No bite, no edge,
//   no lead-in: nothing struck them.
// - the take (Victory Is Mine!): C's bark turned toward the foe it named,
//   with A's gold hairline; C's breath at the Warrior on `healed` and A's
//   glint on `energy`, each only when it came.
//
// L ships no new hex: the plate is A's steel, edge and iron, the hairline
// A's elite gold, the lit edge A's spark.

import { f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelFootingVocab } from "./steel-footing-vocab.mjs";
import { steelSignetVocab } from "./steel-signet-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {"watch" | "charge" | "retreat" | "shields" | "limit" | "fear"} RallyKind */

/** The six shout statuses with a rally mark, sorted by id as `worn` is, and each one's shape. */
export const RALLY = /** @type {Array<[string, RallyKind]>} */ ([
  ["charge", "charge"],
  ["fear-me", "fear"],
  ["retreat", "retreat"],
  ["shields-up", "shields"],
  ["to-the-limit", "limit"],
  ["watch-yourself", "watch"],
]);

/**
 * The plate's owner among the statuses a body wears: the first rally id in
 * `worn` (sorted by id), or `undefined` with none. @param {string[]} worn
 */
export const rallyOwner = (worn) => {
  const sorted = [...worn].sort();
  const hit = sorted.find((id) => RALLY.some(([r]) => r === id));
  return RALLY.find(([r]) => r === hit)?.[1];
};

export const steelShoutVocab = (/** @type {number} */ S) => {
  const K = steelFootingVocab(S);
  const C2 = steelSignetVocab(S);
  const { u, BODY, STEEL, on, dir, fall, glint } = K;
  const { RIM_IN, RIM_OUT, arc } = C2;

  // ---- where the plate sits ----------------------------------------------------------

  const UP = -Math.PI / 2;
  /** C's free top: this many rad each side of screen-up stay Arcane's. */
  const TOP_FREE = 0.5;
  /** C2's stitches' half-span and the pennant's, rad, and the pennant's lowest root. */
  const THREAD_SPAN = 0.9;
  const POLE_HALF = 0.35;
  const SHOULDER = Math.PI / 2 - 0.25;
  /** C's front sliver: its half-span and its turn off the facing to the shield side, rad. */
  const SLIVER = 0.5;
  /** Endure Pain's wide yoke's half-span, rad: the widest mark on the back. */
  const YOKE = 1.05;
  const SHIELD_SIDE = 0.2;
  /** The plate: its half-width, rad, and how far round from the stitches' centre it sits. */
  const HALF = 0.24;
  const OFF = 1.45;

  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  const wrap = (/** @type {number} */ a) => Math.atan2(Math.sin(a), Math.cos(a));
  /** C's slide off the top, the nearer way. @param {number} a @param {number} half */
  const offTop = (a, half) => {
    const d = wrap(a - UP);
    const keep = TOP_FREE + half;
    if (Math.abs(d) >= keep) return a;
    return UP + (d > -1e-9 ? keep : -keep);
  };
  /** C's back place. @param {Pt} v @param {number} half */
  const backOf = (v, half) => offTop(ang(v) + Math.PI, half);
  /** Where C2's pennant roots, rad. @param {Pt} v */
  const pennantAt = (v) => {
    let back = backOf(v, POLE_HALF);
    const d = wrap(back - UP);
    if (Math.abs(d) > SHOULDER) back = UP + (d > -1e-9 ? SHOULDER : -SHOULDER);
    return back;
  };
  /**
   * The plate's centre, rad. It starts 1.45 rad round from C2's stitches'
   * centre, beside them on the back, and steps round the rim by 0.05 rad,
   * on or back, until it is free: clear of the top (Arcane's), of the stitches, of
   * Endure Pain's wide yoke (C, 1.05 rad), of C's front sliver (facing -
   * 0.2, ±0.5) and of the pennant's root, each where C slides it. Both ways
   * are tried at each step, the side farther from the pennant first; the
   * first free place wins. @param {Pt} v the facing
   */
  const rallyAngle = (v) => {
    const mid = backOf(v, THREAD_SPAN);
    const yoke = backOf(v, YOKE);
    const p = pennantAt(v);
    const front = offTop(ang(v) - SHIELD_SIDE, SLIVER);
    const away = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(wrap(a - b));
    const free = (/** @type {number} */ a) =>
      away(a, UP) >= TOP_FREE + HALF &&
      away(a, mid) >= THREAD_SPAN + HALF &&
      away(a, yoke) >= YOKE + HALF &&
      away(a, front) >= SLIVER + HALF &&
      away(a, p) >= POLE_HALF + HALF;
    const sides = away(mid + OFF, p) >= away(mid - OFF, p) ? [1, -1] : [-1, 1];
    for (let step = 0; step <= 60; step++) {
      for (const side of sides) {
        for (const d of step === 0 ? [0] : [step, -step]) {
          const a = mid + side * (OFF + d * 0.05);
          if (free(a)) return a;
        }
      }
    }
    return mid + OFF;
  };

  /** Iron-outlined steel, the plate's skin. @param {Pt[]} pts */
  const skin = (pts, a = 1) =>
    poly(
      pts,
      STEEL.steel,
      a,
      `stroke="${STEEL.iron}" stroke-width="${f(u(0.8))}" stroke-linejoin="round"`,
    );

  /** The plate between `a0` and `a1`, rad, on the rim round `c`. @param {Pt} c @param {number} a0 @param {number} a1 */
  const plateOf = (c, a0, a1, a = 1) =>
    skin([...arc(c, u(RIM_IN), a0, a1, 6), ...arc(c, u(RIM_OUT), a1, a0, 6)], a);

  /**
   * The engraved shape at the plate's middle `m`, `r` out from the body,
   * `t` along the rim. @param {RallyKind} kind @param {Pt} m @param {Pt} r @param {Pt} t
   */
  const glyph = (kind, m, r, t, a = 1) => {
    const p = (/** @type {number} */ x, /** @type {number} */ y) =>
      /** @type {Pt} */ ([
        m[0] + (t[0] * x + r[0] * y) * u(1),
        m[1] + (t[1] * x + r[1] * y) * u(1),
      ]);
    const w = u(0.75);
    const iron = (/** @type {Pt[]} */ pts) => line(pts, STEEL.iron, w, a);
    if (kind === "watch") {
      const ring = [];
      for (let i = 0; i <= 12; i++) {
        const q = (i / 12) * Math.PI * 2;
        ring.push(p(Math.cos(q) * 1.35, Math.sin(q) * 1.0));
      }
      return (
        iron(ring) +
        poly([p(-0.35, -0.35), p(0.35, -0.35), p(0.35, 0.35), p(-0.35, 0.35)], STEEL.iron, a)
      );
    }
    if (kind === "charge") return iron([p(-1.5, -1.0), p(0, 1.0), p(1.5, -1.0)]);
    if (kind === "retreat") return iron([p(-1.5, 1.0), p(0, -1.0), p(1.5, 1.0)]);
    if (kind === "shields") return iron([p(-1.5, -1.1), p(-1.5, 0.7), p(1.5, 0.7), p(1.5, -1.1)]);
    if (kind === "limit") return iron([p(0, -1.3), p(0, 1.0)]) + iron([p(-1.5, 1.0), p(1.5, 1.0)]);
    return iron([p(-1.8, -0.7), p(-0.9, 0.9), p(0, -0.7), p(0.9, 0.9), p(1.8, -0.7)]);
  };

  /**
   * The rally mark: the plate on the rim at `rallyAngle(v)` with `kind`'s
   * shape. Charge carries the gold hairline along its inner edge (the
   * elite). `moving` lights the outer edge spark-white for Charge and
   * Retreat. `a` fades it (the end).
   * @param {Pt} c @param {Pt} v the facing @param {RallyKind} kind
   * @param {{ moving?: boolean, a?: number }} [o]
   */
  const rally = (c, v, kind, o = {}) => {
    const a0 = rallyAngle(v);
    let s = plateOf(c, a0 - HALF, a0 + HALF);
    s += line(arc(c, u(RIM_OUT - 0.5), a0 - HALF * 0.8, a0 + HALF * 0.8, 6), STEEL.edge, u(0.5), 1);
    const mid = on(c, u((RIM_IN + RIM_OUT) / 2), a0);
    const r = /** @type {Pt} */ ([Math.cos(a0), Math.sin(a0)]);
    const t = /** @type {Pt} */ ([-Math.sin(a0), Math.cos(a0)]);
    s += glyph(kind, mid, r, t);
    if (kind === "charge")
      s += line(
        arc(c, u(RIM_IN + 0.5), a0 - HALF * 0.8, a0 + HALF * 0.8, 6),
        STEEL.eliteGold,
        u(0.5),
        1,
      );
    if (o.moving && (kind === "charge" || kind === "retreat"))
      s += line(arc(c, u(RIM_OUT - 0.2), a0 - HALF, a0 + HALF, 6), STEEL.spark, u(0.9), 1);
    return o.a !== undefined && o.a < 1 ? `<g opacity="${f(o.a)}">${s}</g>` : s;
  };

  /**
   * The rally mark the stacking rule draws for a body wearing `worn`: the
   * owner's plate once, or nothing. @param {Pt} c @param {Pt} v @param {string[]} worn
   * @param {{ moving?: boolean, a?: number }} [o]
   */
  const rallyFor = (c, v, worn, o = {}) => {
    const kind = rallyOwner(worn);
    return kind === undefined ? "" : rally(c, v, kind, o);
  };

  /**
   * The rejected alternative: a plate per worn shout in fixed slots, 0.55
   * rad apart round from the rally place. Drawn only to show its cost.
   * @param {Pt} c @param {Pt} v @param {RallyKind[]} kinds
   */
  const slots = (c, v, kinds) => {
    const a0 = rallyAngle(v);
    const side = Math.sign(wrap(a0 - backOf(v, THREAD_SPAN))) || 1;
    let s = "";
    kinds.forEach((kind, i) => {
      const a = a0 + side * i * 0.55;
      s += plateOf(c, a - HALF, a + HALF);
      const mid = on(c, u((RIM_IN + RIM_OUT) / 2), a);
      s += glyph(kind, mid, [Math.cos(a), Math.sin(a)], [-Math.sin(a), Math.cos(a)]);
    });
    return s;
  };

  /**
   * The break: Watch Yourself! spent by the attack that used its last
   * count. The plate cracks across its middle; the halves slide apart along
   * the rim by up to 0.2 rad and fade, 250 ms; `t` 0..1. No spark, no
   * splinter, nothing thrown off the body. @param {Pt} c @param {Pt} v @param {number} t
   */
  const rallyBreak = (c, v, t) => {
    const a0 = rallyAngle(v);
    const gap = 0.04 + 0.2 * t;
    const a = 1 - t * 0.8;
    let s = plateOf(c, a0 - HALF - gap, a0 - gap, a) + plateOf(c, a0 + gap, a0 + HALF + gap, a);
    if (t < 0.5) {
      const crack = [
        on(c, u(RIM_IN - 0.6), a0 - 0.03),
        on(c, u(BODY - 2.5), a0 + 0.03),
        on(c, u(RIM_OUT + 0.6), a0 - 0.02),
      ];
      s += line(crack, STEEL.ironDark, u(0.9), 1 - t);
    }
    return s;
  };

  // ---- the sweep and the take --------------------------------------------------------

  /**
   * The sweep: "None Shall Pass!"'s knockdown on one moving foe. K's
   * clamped fall under the foe `t`, its ticks thrown away from `from`, where
   * the Warrior shouted; nothing struck it, so no bite, no edge and no lead-in.
   * @param {Pt} from @param {Pt} t @param {Rnd} rnd @param {Pt[]} [others]
   */
  const sweep = (from, t, rnd, others = []) => fall(t, from, rnd, [from, ...others]);

  /**
   * The take's bark: C's bark turned toward the foe Victory Is Mine! named,
   * with A's gold hairline (the elite). On the ground, with the ring.
   * @param {Pt} c @param {Pt} t @param {number} k the ring's age
   */
  const takeBark = (c, t, k) => C2.bark(c, dir(c, t), k, { elite: true });

  /**
   * The take's payoff at the Warrior: C's breath on `healed`, A's glint on
   * `energy`, each only when it came. @param {Pt} c @param {Pt} t
   * @param {{ healed?: boolean, energy?: boolean, k?: number }} [o]
   */
  const take = (c, t, o = {}) =>
    (o.healed ? C2.breath(c, t, o.k ?? 0.5) : "") + (o.energy ? glint(c, t) : "");

  return {
    ...K,
    RIM_IN,
    RIM_OUT,
    SHOUT: C2.SHOUT,
    bark: C2.bark,
    shoutChevron: C2.shoutChevron,
    sight: C2.sight,
    stitches: C2.stitches,
    pennant: C2.pennant,
    yoke: C2.yoke,
    rallyAngle,
    rally,
    rallyFor,
    slots,
    rallyBreak,
    sweep,
    takeBark,
    take,
  };
};
