// The Steel signet vocabulary: the Warrior's worn buffs, signets, shouts and
// breaths for the #5273 study boards, first drawn for Strength board C
// (#5493, the signets, shouts and skills). It chains on
// `steel-stance-vocab.mjs` (board B, the stances), itself on
// `steel-study-vocab.mjs` (board A, the blows), and adds four places:
// - the buckle: the band's low arc, screen-down, whatever the facing. Each
//   worn buff and worn shout hangs one small emblem there, on the rim where
//   the stance band runs (r+0.1..r+2.6), so a stance's marks (from r+2.5 out)
//   never cross it. Emblems sit side by side in the order they were taken.
// - the seal: a signet held in the weapon, a square steel seal on the blade
//   (Signet of Strength) or at its guard (Signet of Stamina). It breaks on
//   the hit that spends it.
// - the voice: a shout's steel, three short wedges flung from the band
//   along the facing inside the renderer's shout ring, never a second ring.
// - the breath: a steel ring drawn in over a cast and let go at the skill
//   (Lion's Comfort), or a full sweep of the blade round the body (Flourish).

import { f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelStanceVocab } from "./steel-stance-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {"dolyak" | "endure" | "cunning" | "ntouka" | "survive" | "avenge"} Worn */

export const steelSignetVocab = (/** @type {number} */ S) => {
  const V = steelStanceVocab(S);
  const { u, BODY, TAU, STEEL, add, rot, on, star, dir, hand, lerp } = V;
  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  /** The renderer's shout ring and chevron colour (shout-marks.ts), drawn here, never painted. */
  const SHOUT = "#9fdcff";
  /** The buckle's centre line, on the band, and its slot spacing in radians. */
  const BUCKLE = BODY + 1.35;
  const SLOT = 0.36;
  const ELITE_W = 0.5;

  /** A tangent frame at angle `a` on radius `r`: x along the rim, y outward. */
  const frame = (/** @type {Pt} */ c, /** @type {number} */ r, /** @type {number} */ a) => {
    const at = on(c, u(r), a);
    const out = /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
    const along = rot(out, Math.PI / 2);
    return (/** @type {number} */ x, /** @type {number} */ y) =>
      add(add(at, along, u(x)), out, u(y));
  };

  /** A shape iron-outlined: every emblem's skin. @param {Pt[]} pts @param {string} fill */
  const skin = (pts, fill, a = 1, w = 0.6) =>
    poly(pts, fill, a, `stroke="${STEEL.iron}" stroke-width="${f(u(w))}" stroke-linejoin="round"`);

  /**
   * One emblem at slot `i` of `n` on the buckle. `conditions` is how many
   * conditions the body wears (I Will Survive's stitches, at most three; none
   * draws the empty stitch). `facing` turns Warrior's Cunning's point.
   * @param {Pt} c @param {Worn} kind @param {number} i @param {number} n
   * @param {{ facing?: Pt, conditions?: number, a?: number }} [o]
   */
  const emblem = (c, kind, i, n, o = {}) => {
    const a = Math.PI / 2 + (i - (n - 1) / 2) * SLOT;
    const p = frame(c, BUCKLE, a);
    const alpha = o.a ?? 1;
    let s = "";
    if (kind === "dolyak") {
      // An iron block with a yoke bar across its top: the weight that keeps you up.
      s += skin([p(-2, -1.2), p(2, -1.2), p(2, 1.5), p(-2, 1.5)], STEEL.ironDark, alpha, 0.7);
      s += line([p(-2.6, 1.9), p(2.6, 1.9)], STEEL.steel, u(0.9), alpha);
      s += line([p(-1.6, -1.2), p(1.6, -1.2)], STEEL.edge, u(0.35), 0.8 * alpha);
    } else if (kind === "endure") {
      // A steel boss with a red core: more to lose.
      const at = p(0, 0.2);
      s += `<circle cx="${f(at[0])}" cy="${f(at[1])}" r="${f(u(1.9))}" fill="${STEEL.steel}" fill-opacity="${f(alpha)}" stroke="${STEEL.iron}" stroke-width="${f(u(0.6))}"/>`;
      s += `<circle cx="${f(at[0])}" cy="${f(at[1])}" r="${f(u(0.85))}" fill="${STEEL.wound}" fill-opacity="${f(alpha)}"/>`;
    } else if (kind === "cunning") {
      // A slim point turned to the facing, through a broken bar: past the block.
      const at = p(0, 0.2);
      const v = o.facing ?? [1, 0];
      const q = rot(v, Math.PI / 2);
      const tip = add(at, v, u(2.4));
      const back = add(at, v, -u(1.6));
      s += skin(
        [tip, add(back, q, u(1.1)), add(at, v, -u(0.9)), add(back, q, -u(1.1))],
        STEEL.steel,
        alpha,
      );
      s += line([p(-2, -1.4), p(-0.7, -1.4)], STEEL.iron, u(0.7), alpha);
      s += line([p(0.7, -1.4), p(2, -1.4)], STEEL.iron, u(0.7), alpha);
      s += line([tip, add(back, q, u(1.1))], STEEL.edge, u(0.35), alpha);
    } else if (kind === "ntouka") {
      // An iron-dark horn, lit on its curve: the beast's rage.
      s += skin(
        [
          p(-1.9, -1),
          p(-0.6, 1.6),
          p(1.2, 2.3),
          p(2.2, 1.6),
          p(0.9, 1.1),
          p(0, -0.2),
          p(-0.4, -1.2),
        ],
        STEEL.ironDark,
        alpha,
      );
      s += line([p(-0.6, 1.6), p(1.2, 2.3), p(2.2, 1.6)], STEEL.edge, u(0.4), alpha);
      s += line([p(-1.4, -0.6), p(-0.3, 1.3)], STEEL.eliteGold, u(ELITE_W), alpha);
    } else if (kind === "survive") {
      // Stitches: one steel staple for each condition worn, at most three; none
      // worn, one empty staple outline. A shout's voice tick stands outside.
      const k = Math.min(o.conditions ?? 0, 3);
      const xs = k === 0 ? [0] : k === 1 ? [0] : k === 2 ? [-0.9, 0.9] : [-1.6, 0, 1.6];
      for (const x of xs) {
        const pts = [p(x - 0.6, -1), p(x - 0.6, 1.3), p(x + 0.6, 1.3), p(x + 0.6, -1)];
        s += line(pts, STEEL.iron, u(1.2), alpha * (k === 0 ? 0.5 : 1));
        s += line(pts, k === 0 ? STEEL.iron : STEEL.steel, u(0.6), alpha * (k === 0 ? 0.5 : 1));
      }
      s += line([p(0, 2.3), p(0, 3.2)], SHOUT, u(0.7), alpha);
    } else {
      // Two short crossed blades: the fallen answered. A voice tick outside.
      for (const side of [-1, 1]) {
        const pts = [p(-1.6 * side, -1.2), p(1.6 * side, 1.6)];
        s += line(pts, STEEL.iron, u(1.4), alpha);
        s += line(pts, STEEL.steel, u(0.7), alpha);
      }
      s += line([p(0, 2.3), p(0, 3.2)], SHOUT, u(0.7), alpha);
    }
    return s;
  };

  /** The worn row: every emblem, side by side in the order taken. @param {Pt} c @param {Worn[]} kinds */
  const buckle = (c, kinds, /** @type {{ facing?: Pt, conditions?: number }} */ o = {}) =>
    kinds.map((k, i) => emblem(c, k, i, kinds.length, o)).join("");

  /**
   * Rage of the Ntouka's flick: the horn's slot nudged by a short iron hook
   * over it, 200 ms, when an adrenal skill's recharge was lengthened.
   * @param {Pt} c @param {number} i @param {number} n
   */
  const flick = (c, i, n) => {
    const a = Math.PI / 2 + (i - (n - 1) / 2) * SLOT;
    const p = frame(c, BUCKLE, a);
    return (
      line([p(-2.4, 3.4), p(0, 4.6), p(2.4, 3.4)], STEEL.iron, u(1.4), 1) +
      line([p(-2.4, 3.4), p(0, 4.6), p(2.4, 3.4)], STEEL.steel, u(0.6), 1)
    );
  };

  /** Where the blade is, as `weapon` poses it: `k` 0 the hand, 1 the tip. */
  const bladeAt = (
    /** @type {Pt} */ c,
    /** @type {Pt} */ t,
    /** @type {"wind" | "strike" | "rest"} */ pose,
    /** @type {number} */ k,
  ) => {
    const d = dir(c, t);
    const a = pose === "wind" ? rot(d, -2.2) : pose === "strike" ? rot(d, -0.42) : rot(d, -1.0);
    return { at: add(hand(c, t), a, u(17 * k)), a };
  };

  /**
   * The seal: a signet held in the weapon, a square steel seal on the blade,
   * iron-outlined, set square to it. `strength` sits two thirds up the blade,
   * gold-rimmed with the edge lit from guard to tip; `stamina` sits at the
   * guard with a red core. `scale` and `alpha` are the cast's press.
   * @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} pose
   * @param {"strength" | "stamina"} kind
   */
  const seal = (c, t, pose, kind, scale = 1, alpha = 1) => {
    const { at, a } = bladeAt(c, t, pose, kind === "strength" ? 0.62 : 0.2);
    const q = rot(a, Math.PI / 2);
    const h = u(1.9 * scale);
    const pts = /** @type {Pt[]} */ ([
      add(add(at, a, h), q, h),
      add(add(at, a, h), q, -h),
      add(add(at, a, -h), q, -h),
      add(add(at, a, -h), q, h),
    ]);
    let s = "";
    if (kind === "strength" && scale === 1) {
      const g = bladeAt(c, t, pose, 0.18).at;
      const tip = bladeAt(c, t, pose, 0.9).at;
      s += line([g, tip], STEEL.edge, u(1.1), 0.9 * alpha);
    }
    s += skin(pts, STEEL.steel, alpha, 0.8);
    s += line([pts[0], pts[1]], STEEL.edge, u(0.4), alpha);
    if (kind === "strength") s += line([...pts, pts[0]], STEEL.brass, u(0.4), alpha);
    else
      s += poly(
        [
          lerp(pts[0], at, 0.55),
          lerp(pts[1], at, 0.55),
          lerp(pts[2], at, 0.55),
          lerp(pts[3], at, 0.55),
        ],
        STEEL.wound,
        alpha,
      );
    return s;
  };

  /**
   * The signet's cast: the seal pressed into the weapon over the cast bar,
   * from twice its size to its own, steel-pale, at `beat` 0..1. At 1 it
   * stamps: a four-point spark where it lands.
   * @param {Pt} c @param {Pt} t @param {"strength" | "stamina"} kind @param {number} beat
   */
  const press = (c, t, kind, beat) => {
    let s = seal(c, t, "rest", kind, 2.2 - 1.2 * beat, 0.35 + 0.6 * beat);
    if (beat >= 1) {
      const { at } = bladeAt(c, t, "rest", kind === "strength" ? 0.62 : 0.2);
      s += star(at, u(3.6), STEEL.spark, 0.9, 4);
    }
    return s;
  };

  /**
   * The break: a seal spent by the hit, thrown off the blade along `facing`
   * with board B's six-point spark where it sat, 250 ms; `t` 0..1.
   * @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} pose
   * @param {"strength" | "stamina"} kind @param {number} k
   */
  const sealBreak = (c, t, pose, kind, k) => {
    const v = dir(c, t);
    const d = add([0, 0], v, u(2 + 6 * k));
    const { at } = bladeAt(c, t, pose, kind === "strength" ? 0.62 : 0.2);
    let s = `<g transform="translate(${f(d[0])} ${f(d[1])}) " opacity="${f(1 - k * 0.85)}">${seal(c, t, pose, kind)}</g>`;
    s += star(at, u(3.4 * (1 - k * 0.4)), STEEL.spark, 1 - k * 0.5, 6);
    return s;
  };

  /**
   * The renderer's shout ring (shout-marks.ts): pale blue, from the body's
   * edge out to earshot over 0.3 s, `k` 0..1; drawn so a panel shows the
   * voice inside it. `reach` is earshot in units.
   * @param {Pt} c @param {number} k
   */
  const shoutRing = (c, k, reach = 60) =>
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(BODY + (reach - BODY) * k))}" fill="none" stroke="${SHOUT}" stroke-width="${f(u(1))}" stroke-opacity="${f(0.9 * (1 - k))}"/>`;

  /** The renderer's shout chevron over a body, above its bar (r+14). @param {Pt} c */
  const shoutChevron = (c) => {
    const y = c[1] - u(BODY + 14);
    return line(
      [
        [c[0] - u(4), y],
        [c[0], y - u(5)],
        [c[0] + u(4), y],
      ],
      SHOUT,
      u(1),
      0.9,
    );
  };

  /**
   * The voice: three short steel wedges flung off the band along `v`, the
   * middle one leading, `k` 0..1 of their 300 ms; iron-outlined like the
   * spurs, lit on the leading edge. Inside the renderer's ring, never a ring.
   * @param {Pt} c @param {Pt} v @param {number} k
   */
  const voice = (c, v, k) => {
    let s = "";
    const a = 1 - Math.max(0, k - 0.6) / 0.4;
    for (const side of [-1, 0, 1]) {
      const w = rot(v, side * 0.42);
      const at = add(c, w, u(BODY + 4 + 14 * k + (side === 0 ? 2 : 0)));
      const q = rot(w, Math.PI / 2);
      const tip = add(at, w, u(2.6));
      const l = add(add(at, w, -u(1.2)), q, u(1.8));
      const r = add(add(at, w, -u(1.2)), q, -u(1.8));
      s += skin([tip, l, at, r], STEEL.steel, a, 0.7);
      s += line([l, tip, r], STEEL.edge, u(0.4), a);
    }
    return s;
  };

  /**
   * You Will Die's mark: a steel wedge stood in the targeted foe at the
   * chest, point in, iron-outlined, 400 ms. Always the same: the 90% is the
   * server's. @param {Pt} t the foe @param {Pt} c the Warrior
   */
  const doom = (t, c, a = 1) => {
    const v = dir(c, t);
    const q = rot(v, Math.PI / 2);
    const at = V.chest(t, c);
    const tip = add(at, v, u(3));
    const back = add(at, v, -u(4));
    let s = skin(
      [tip, add(back, q, u(2.2)), add(at, v, -u(2.2)), add(back, q, -u(2.2))],
      STEEL.steel,
      a,
      0.8,
    );
    s += line([add(back, q, u(2.2)), tip, add(back, q, -u(2.2))], STEEL.edge, u(0.45), a);
    s += line([add(at, q, u(3.6)), add(at, q, -u(3.6))], STEEL.wound, u(0.9), a);
    return s;
  };

  /**
   * I Will Avenge You's threads: a thin steel line from the band to each
   * fallen ally in compass range, lit where it meets it, `k` 0..1 of their
   * 400 ms. @param {Pt} c @param {Pt[]} fallen
   */
  const threads = (c, fallen, k) =>
    fallen
      .map((d) => {
        const v = dir(c, d);
        const from = add(c, v, u(BODY + 2));
        const to = lerp(from, d, Math.min(1, k * 1.6));
        const a = 1 - Math.max(0, k - 0.6) / 0.4;
        return (
          line([from, to], STEEL.iron, u(1.1), 0.8 * a) +
          line([from, to], STEEL.steel, u(0.5), a) +
          (k >= 0.6 ? star(d, u(2.6), STEEL.edge, a, 4) : "")
        );
      })
      .join("");

  /**
   * I Meant to Do That's rise: two steel chevrons standing off the floor
   * under a fallen Warrior, pointing up, iron-outlined, 400 ms. Standing,
   * one small chevron at the band's front instead. @param {Pt} c @param {boolean} down
   */
  const rise = (c, down, k = 0.5) => {
    let s = "";
    const n = down ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const y = c[1] + u(down ? 8 - i * 4.2 - 3 * k : BODY + 3);
      const w = down ? 6 : 3.4;
      const pts = /** @type {Pt[]} */ ([
        [c[0] - u(w), y + u(w * 0.5)],
        [c[0], y - u(w * 0.15)],
        [c[0] + u(w), y + u(w * 0.5)],
      ]);
      s += line(pts, STEEL.iron, u(2.4), 1 - i * 0.2);
      s += line(pts, STEEL.steel, u(1.2), 1 - i * 0.2);
      s += line(pts, STEEL.edge, u(0.4), 1 - i * 0.2);
    }
    return s;
  };

  /**
   * The breath in: a steel ring drawn in round the body over a cast, from
   * r+9 to r+4.5, firming as it comes, `beat` 0..1 (Lion's Comfort and
   * Flourish). @param {Pt} c @param {number} beat
   */
  const breathIn = (c, beat) =>
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(BODY + 9 - 4.5 * beat))}" fill="none" stroke="${STEEL.steel}" stroke-width="${f(u(0.7 + 0.5 * beat))}" stroke-opacity="${f(0.25 + 0.55 * beat)}" stroke-dasharray="${f(u(3))} ${f(u(2.2))}"/>`;

  /**
   * Lion's Comfort's breath out: the ring let go, settling into the body's
   * rim and gone, 300 ms, `k` 0..1; under the renderer's heal float.
   * @param {Pt} c @param {number} k
   */
  const breathOut = (c, k) =>
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(BODY + 4.5 - 3 * k))}" fill="none" stroke="${STEEL.edge}" stroke-width="${f(u(1.4 - k))}" stroke-opacity="${f(0.9 * (1 - k))}"/>`;

  /**
   * Flourish's sweep: the blade's lit edge carried once round the body,
   * r+6, from the facing back to it, `k` 0..1 of 300 ms; its trail steel.
   * @param {Pt} c @param {Pt} v @param {number} k
   */
  const flourish = (c, v, k) => {
    const a0 = ang(v);
    const span = TAU * 0.92 * Math.min(1, k * 1.4);
    const fade = 1 - Math.max(0, k - 0.7) / 0.3;
    /** @type {Pt[]} */
    const trail = [];
    for (let i = 0; i <= 28; i++) trail.push(on(c, u(BODY + 6), a0 + (i / 28) * span));
    const head = trail[trail.length - 1] ?? on(c, u(BODY + 6), a0);
    return (
      line(trail, STEEL.iron, u(2.2), 0.6 * fade) +
      line(trail, STEEL.steel, u(1.1), 0.8 * fade) +
      line(trail.slice(-8), STEEL.edge, u(0.8), fade) +
      line(
        trail.slice(-6),
        STEEL.eliteGold,
        u(ELITE_W),
        fade,
        ` transform="translate(0 ${f(u(0.9))})"`,
      ) +
      star(head, u(2.6), STEEL.spark, fade, 4)
    );
  };

  return {
    ...V,
    SHOUT,
    BUCKLE,
    emblem,
    buckle,
    flick,
    bladeAt,
    seal,
    press,
    sealBreak,
    shoutRing,
    shoutChevron,
    voice,
    doom,
    threads,
    rise,
    breathIn,
    breathOut,
    flourish,
  };
};
