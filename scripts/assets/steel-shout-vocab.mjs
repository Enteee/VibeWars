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
//   ±0.24 rad wide, in the middle of the free run of the rim just past C's
//   front place, clear of the top (Arcane's), the stitches, C's yoke and
//   sliver and C2's pennant; where that run closes it crossfades into the
//   run behind the front, so it moves with the facing alone and changes sides
//   only where C's own marks do (`rallyPlaces`). Each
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
  /** The plate: its half-width, rad. */
  const HALF = 0.24;
  /** The place search: its step, how far round it looks, and the run width the fade starts at, rad. */
  const STEP = 0.01;
  const REACH = 1.9;
  const FADE = 0.25;

  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  const wrap = (/** @type {number} */ a) => Math.atan2(Math.sin(a), Math.cos(a));
  const away = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(wrap(a - b));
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
   * Whether the plate's centre may sit at `a` for a body facing `v`: clear of
   * the top (Arcane's), of C2's stitches, of Endure Pain's wide yoke (C, 1.05
   * rad), of C's front sliver (facing - 0.2, ±0.5) and of the pennant's root,
   * each where C slides it. @param {Pt} v the facing
   */
  const freeFor = (v) => {
    const mid = backOf(v, THREAD_SPAN);
    const yoke = backOf(v, YOKE);
    const p = pennantAt(v);
    const front = offTop(ang(v) - SHIELD_SIDE, SLIVER);
    return (/** @type {number} */ a) =>
      away(a, UP) >= TOP_FREE + HALF &&
      away(a, mid) >= THREAD_SPAN + HALF &&
      away(a, yoke) >= YOKE + HALF &&
      away(a, front) >= SLIVER + HALF &&
      away(a, p) >= POLE_HALF + HALF;
  };
  /**
   * The free run of the rim next to C's front place, going `dir` from it:
   * the first free centre within REACH, then on while it stays free. Its
   * middle and its width, rad, or null when nothing is free within reach.
   * @param {(a: number) => boolean} free @param {number} front @param {number} dir
   * @returns {{ mid: number, width: number } | null}
   */
  const runBeside = (free, front, dir) => {
    let a = front;
    while (!free(a)) {
      a += dir * STEP;
      if (Math.abs(a - front) > REACH) return null;
    }
    const first = a;
    while (free(a + dir * STEP) && Math.abs(a - first) < Math.PI * 2) a += dir * STEP;
    return { mid: (first + a) / 2, width: Math.abs(a - first) };
  };
  /**
   * Where the plate sits, rad, and how much of it, 0..1. It keeps to the
   * middle of the free run just past C's front place, round the rim the
   * positive way, and slides with it as the body turns. When that run
   * narrows under FADE it crossfades, by the run's width alone, into the
   * middle of the run on the other side of the front place. Both
   * places are free throughout the fade. So the place is a function of the facing alone, continuous
   * everywhere except where C's own marks change sides: the back marks
   * at a back straight up (facing 90° on screen), the pennant at a back
   * straight down (270°), and the sliver at a front straight up (281.5°).
   * There the plate moves with them. No other place exists: with all five keep-outs, every
   * continuous path round the facing needs two more jumps (row 15).
   * @param {Pt} v the facing @returns {{ a: number, w: number }[]}
   */
  const rallyPlaces = (v) => {
    const free = freeFor(v);
    const front = offTop(ang(v) - SHIELD_SIDE, SLIVER);
    const ahead = runBeside(free, front, 1);
    const behind = runBeside(free, front, -1);
    const x = Math.min(1, (ahead?.width ?? 0) / FADE);
    const w = behind === null ? 1 : x * x * (3 - 2 * x);
    /** @type {{ a: number, w: number }[]} */
    const out = [];
    if (ahead !== null && w > 0) out.push({ a: ahead.mid, w });
    if (behind !== null && w < 1) out.push({ a: behind.mid, w: 1 - w });
    return out;
  };
  /** The plate's main place, the one it mostly sits at. @param {Pt} v */
  const rallyAngle = (v) => rallyPlaces(v).reduce((m, p) => (p.w > m.w ? p : m)).a;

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
   * Draws `at` at each of `rallyPlaces(v)`, faded by its share: one plate, or
   * two halves of one across a crossfade. @param {Pt} v
   * @param {(a0: number) => string} at @param {number} [a] a further fade
   */
  const atPlaces = (v, at, a = 1) =>
    rallyPlaces(v)
      .map(({ a: a0, w }) => (w * a < 1 ? `<g opacity="${f(w * a)}">${at(a0)}</g>` : at(a0)))
      .join("");

  /**
   * The rally mark: the plate on the rim at `rallyPlaces(v)` with `kind`'s
   * shape. Charge carries the gold hairline along its inner edge (the
   * elite). `moving` lights the outer edge spark-white for Charge and
   * Retreat. `a` fades it (the end).
   * @param {Pt} c @param {Pt} v the facing @param {RallyKind} kind
   * @param {{ moving?: boolean, a?: number }} [o]
   */
  const rally = (c, v, kind, o = {}) => atPlaces(v, (a0) => plateAt(c, a0, kind, o), o.a);
  /** One plate at `a0`. @param {Pt} c @param {number} a0 @param {RallyKind} kind @param {{ moving?: boolean }} o */
  const plateAt = (c, a0, kind, o) => {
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
    return s;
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
  const rallyBreak = (c, v, t) => atPlaces(v, (a0) => breakAt(c, a0, t));
  /** The break at `a0`. @param {Pt} c @param {number} a0 @param {number} t */
  const breakAt = (c, a0, t) => {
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
    sliver: C2.sliver,
    rallyAngle,
    rallyPlaces,
    rallyFree: freeFor,
    PLATE_HALF: HALF,
    plateOf,
    glyph,
    atPlaces,
    breakAt,
    rimArc: arc,
    rally,
    rallyFor,
    slots,
    rallyBreak,
    sweep,
    takeBark,
    take,
  };
};
