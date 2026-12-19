// The Steel volleys vocabulary: the Ranger's volleys and flights for the
// #5273 study boards, first drawn for Marksmanship board C (#5491). It
// stacks on `steel-arrow-vocab.mjs` (board A, #5464): the same point, smear,
// strike and standing shaft, the same green vanes. Board A set the smear's
// length by the shot's speed; board C adds the one idea the ten share: THE
// ARROW ITSELF CHANGES. How many fly, how fast, on what path, and what
// happens when one is blocked. Every mark keys on the skill id plus what the
// frame really carries (`from`, `to`, `t`, `flightSeconds` on a projectile;
// `damage` as a count on a hit; a render-only `blocked`).
//
// The shapes, in the air:
//   the fanned smear  Barrage's and Volley's arrow: board A's smear whose tail
//                     frays into three tines, "one of a spread". Each foe's
//                     arrow is its own projectile, so the fan is the real
//                     arrows, none heavier than the rest.
//   the twin          Dual Shot: two shafts side by side under one smear. The
//                     count is the skill's constant, so the flight may say it.
//   the forked tail   Forked Arrow: one shaft, the smear's tail split in a V.
//                     It names the skill and promises no count; the count is
//                     not on the wire.
//   the call          Called Shot: a steel hairline ahead of the head to the
//                     mark it was called on, and a ring at the mark. Board A's
//                     x3 smear behind it.
//   the ghost         Quick Shot: a fainter arrow a head's length behind the
//                     real one, loosed too fast for the eye. Board A's x2
//                     smear, elite rim.
//   the cross         Crossfire: a second short streak crossing the smear
//                     behind the head. It says nothing about the ally.
//   the lob           Arcing Shot: the arrow lifted on a high arc over the
//                     sprite's straight line, its short smear along the arc,
//                     and a soft shadow on the line where the sprite flies.
// On the land:
//   the twin strike   two shafts standing side by side at two entries, one
//                     gold star (Dual Shot's `damage` 2).
//   the fork          two shafts standing from one entry in a V (Forked
//                     Arrow's `damage` 2).
//   the bullseye      two thin rings round the entry (Precision Shot).
//   the burst         Splinter Shot blocked: the shaft snapped at the foe's
//                     guard, steel slivers thrown out in a fan, no shaft
//                     standing and no gold.
//   the sliver        a splinter standing in a nearby foe the burst reached:
//                     a 5 u steel sliver and an iron dot, no shaft, no vanes.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelArrowVocab } from "./steel-arrow-vocab.mjs";

/** @typedef {[number, number]} Pt */

export const steelVolleyVocab = (/** @type {number} */ S) => {
  const V = steelArrowVocab(S);
  const {
    u,
    BODY,
    STEEL,
    ARROW,
    dir,
    rot,
    add,
    on,
    ang,
    chest,
    dist,
    smear,
    arrow,
    strike,
    stuck,
  } = V;

  /** The unit vector of `d` turned a quarter. @param {Pt} d */
  const sideOf = (d) => rot(d, Math.PI / 2);
  /** @param {Pt} v */
  const norm = (v) => {
    const l = Math.hypot(v[0], v[1]) || 1;
    return /** @type {Pt} */ ([v[0] / l, v[1] / l]);
  };

  // ---- in the air ----------------------------------------------------------------------

  /**
   * The fanned smear: board A's smear whose tail frays into three tines, the
   * arrow that is one of a spread. `elite` is Barrage's gold hairline.
   * Draw it under the arrow, as the smear. @param {Pt} p @param {Pt} d
   * @param {{ elite?: boolean }} [o]
   */
  const fannedSmear = (p, d, o = {}) => {
    const side = sideOf(d);
    const len = u(38);
    const head = add(p, d, -u(4));
    const root = add(head, d, -len * 0.55);
    let s = smear(p, d, { elite: o.elite });
    for (const sg of [-1, 0, 1]) {
      const end = add(add(head, d, -len * (sg === 0 ? 1.18 : 1.02)), side, sg * u(5.5));
      s += line([root, end], STEEL.iron, u(1.6), 0.5) + line([root, end], STEEL.steel, u(0.8), 0.8);
    }
    return s;
  };

  /** The fanned shot: the fanned smear under the arrow. @param {Pt} p @param {Pt} d
   * @param {{ elite?: boolean }} [o] */
  const fannedShot = (p, d, o = {}) => fannedSmear(p, d, o) + arrow(p, d);

  /**
   * The twin: Dual Shot's two shafts side by side under one smear, 2 u off
   * the line each way. @param {Pt} p @param {Pt} d
   */
  const twinShot = (p, d) => {
    const side = sideOf(d);
    return smear(p, d) + arrow(add(p, side, -u(2.1)), d) + arrow(add(p, side, u(2.1)), d);
  };

  /**
   * The forked tail: one arrow, the smear's tail split in a V behind it.
   * @param {Pt} p @param {Pt} d
   */
  const forkedShot = (p, d) => {
    const side = sideOf(d);
    const len = u(38);
    const head = add(p, d, -u(4));
    const root = add(head, d, -len * 0.62);
    let s = smear(p, d);
    for (const sg of [-1, 1]) {
      const end = add(add(root, d, -u(15)), side, sg * u(7));
      s += line([root, end], STEEL.iron, u(2), 0.55) + line([root, end], STEEL.edge, u(1), 0.85);
    }
    return s + arrow(p, d);
  };

  /**
   * The call: a steel hairline from the arrowhead at `p` ahead to the mark
   * at `t` (the frame's `to`), and a thin ring at the mark. Called Shot's
   * tell, drawn with board A's x3 smear. @param {Pt} p @param {Pt} t
   */
  const call = (p, t) => {
    const d = dir(p, t);
    const a = add(p, d, u(3));
    const b = add(t, d, -u(2.5));
    return (
      line([a, b], STEEL.iron, u(1.4), 0.5) +
      line([a, b], STEEL.edge, u(0.55), 0.9) +
      `<circle cx="${f(t[0])}" cy="${f(t[1])}" r="${f(u(2.6))}" fill="none" stroke="${STEEL.iron}" stroke-width="${f(u(1.6))}" stroke-opacity="0.7"/>` +
      `<circle cx="${f(t[0])}" cy="${f(t[1])}" r="${f(u(2.6))}" fill="none" stroke="${STEEL.edge}" stroke-width="${f(u(0.7))}"/>`
    );
  };

  /** The called shot in the air: the x3 smear, the arrow, the call ahead to `t`. @param {Pt} p @param {Pt} d @param {Pt} t */
  const calledShot = (p, d, t) => smear(p, d, { fast: 3 }) + arrow(p, d) + call(p, t);

  /**
   * The ghost: a fainter arrow a head's length behind the real one. Quick
   * Shot's tell on board A's x2 smear with the elite rim. @param {Pt} p @param {Pt} d
   */
  const quickShot = (p, d) =>
    smear(p, d, { fast: 2, elite: true }) + arrow(add(p, d, -u(9)), d, { a: 0.38 }) + arrow(p, d);

  /**
   * The cross: a second short streak crossing the smear behind the head.
   * Crossfire's tell, which says nothing about the ally. @param {Pt} p @param {Pt} d
   */
  const crossShot = (p, d) => {
    const side = sideOf(d);
    const x = add(p, d, -u(16));
    let s = smear(p, d);
    for (const sg of [-1, 1]) {
      const a = add(add(x, d, u(7)), side, sg * u(6));
      const b = add(add(x, d, -u(9)), side, -sg * u(6));
      s += line([a, b], STEEL.iron, u(2), 0.5) + line([a, b], STEEL.steel, u(1), 0.85);
    }
    return s + arrow(p, d);
  };

  /**
   * The lob's geometry: the arrow `k` of the way from `c`'s grip to `t`'s
   * chest, lifted on a parabola whose height is 0.18 of the distance. The
   * sprite flies the straight line below. @param {Pt} c @param {Pt} t
   */
  const lobAt = (c, t, k) => {
    const from = V.grip(c, t);
    const to = chest(t, c);
    const line0 = /** @type {Pt} */ ([
      from[0] + (to[0] - from[0]) * k,
      from[1] + (to[1] - from[1]) * k,
    ]);
    const H = dist(from, to) * 0.18;
    const lift = H * 4 * k * (1 - k);
    const p = /** @type {Pt} */ ([line0[0], line0[1] - lift]);
    const d = norm([to[0] - from[0], to[1] - from[1] - H * 4 * (1 - 2 * k)]);
    return { line0, p, d };
  };

  /**
   * The lob: Arcing Shot in the air. The arrow lifted on the arc with its
   * short smear (board A's at x0.5) along the tangent, and a soft shadow on
   * the straight line where the renderer's sprite flies. @param {Pt} c @param {Pt} t
   */
  const lob = (c, t, k = 0.5) => {
    const { line0, p, d } = lobAt(c, t, k);
    return (
      `<ellipse cx="${f(line0[0])}" cy="${f(line0[1])}" rx="${f(u(5))}" ry="${f(u(2))}" fill="${STEEL.ironDark}" fill-opacity="0.4"/>` +
      smear(p, d, { fast: 0.5 }) +
      arrow(p, d)
    );
  };

  /**
   * The arc's path, for the beat panel only: a dotted iron hairline over the
   * straight line, never drawn in play. @param {Pt} c @param {Pt} t
   */
  const arcPath = (c, t) => {
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 16; i++) pts.push(lobAt(c, t, i / 16).p);
    return line(pts, STEEL.iron, u(0.8), 0.6, ` stroke-dasharray="${f(u(2))} ${f(u(3))}"`);
  };

  // ---- on the land ---------------------------------------------------------------------

  /**
   * The twin strike: Dual Shot's two blows. Board A's star and sparks once,
   * two shafts standing side by side at two entries 2.2 u off the line.
   * @param {Pt} t @param {Pt} c
   */
  const twinStrike = (t, c) => {
    const d = dir(c, t);
    const side = sideOf(d);
    const e = chest(t, c);
    let s = strike(t, c, { noShaft: true });
    for (const sg of [-1, 1]) {
      const e2 = add(e, side, sg * u(2.2));
      s += stuck(e2, d) + disc(e2[0], e2[1], u(1.1), STEEL.ironDark, 1);
    }
    return s;
  };

  /**
   * The fork: Forked Arrow's two blows. One entry, two shafts standing from
   * it in a V, 13 degrees off the line each way. @param {Pt} t @param {Pt} c
   */
  const forkStrike = (t, c) => {
    const d = dir(c, t);
    const side = sideOf(d);
    const e = chest(t, c);
    let s = strike(t, c, { noShaft: true });
    for (const sg of [-1, 1]) {
      const e2 = add(e, side, sg * u(0.9));
      s += stuck(e2, rot(d, sg * 0.23));
    }
    return s + disc(e[0], e[1], u(1.3), STEEL.ironDark, 1);
  };

  /**
   * The bullseye: two thin rings round the entry, under board A's strike.
   * Precision Shot's land. @param {Pt} t @param {Pt} c
   */
  const bullseye = (t, c) => {
    const e = chest(t, c);
    let s = "";
    for (const r of [4.5, 7.5]) {
      s +=
        `<circle cx="${f(e[0])}" cy="${f(e[1])}" r="${f(u(r))}" fill="none" stroke="${STEEL.iron}" stroke-width="${f(u(1.8))}" stroke-opacity="0.6"/>` +
        `<circle cx="${f(e[0])}" cy="${f(e[1])}" r="${f(u(r))}" fill="none" stroke="${STEEL.edge}" stroke-width="${f(u(0.7))}" stroke-opacity="0.9"/>`;
    }
    return s;
  };

  /** The guard point: where a blocked arrow stops, 1.5 u outside the near rim on the line. @param {Pt} t @param {Pt} c */
  const guardOf = (t, c) => add(add(t, dir(t, c), u(BODY + 1.5)), [0, -1], u(3));

  /**
   * The burst: Splinter Shot blocked. The shaft snapped at the foe's guard,
   * its rear flung back along the flight with the vanes still on, seven
   * steel slivers thrown out in a fan from the break, and no shaft standing,
   * no gold. @param {Pt} t @param {Pt} c
   */
  const burst = (t, c) => {
    const d = dir(c, t);
    const g = guardOf(t, c);
    const side = sideOf(d);
    const back = ang(d) + Math.PI;
    let s = "";
    // the slivers
    const spread = [-1.35, -0.95, -0.55, 0, 0.55, 0.95, 1.35];
    spread.forEach((off, i) => {
      const a = back + off;
      const p0 = on(g, u(2.5), a);
      const p1 = on(g, u(7 + (i % 3) * 2.5), a);
      s += line([p0, p1], STEEL.iron, u(2.4), 0.95) + line([p0, p1], STEEL.edge, u(1.1), 1);
    });
    // the snapped rear, flung back and turned
    const rearD = rot(d, 0.75);
    const rear0 = add(add(g, d, -u(9)), side, u(5));
    const rear1 = add(rear0, rearD, -u(12));
    s += line([rear1, rear0], STEEL.iron, u(3), 1) + line([rear1, rear0], ARROW.shaft, u(1.6), 1);
    const rside = sideOf(rearD);
    for (const sg of [-1, 1]) {
      const a = add(rear1, rearD, u(1));
      const b = add(rear1, rearD, u(6));
      s += poly(
        [a, add(a, rside, sg * u(2.6)), add(b, rside, sg * u(1.1)), b],
        ARROW.fletch,
        0.95,
        `stroke="${ARROW.fletchDark}" stroke-width="${f(u(0.5))}"`,
      );
    }
    // the break
    s += V.star(g, u(3.2), STEEL.spark, 1, 6) + disc(g[0], g[1], u(1.2), STEEL.ironDark, 1);
    return s;
  };

  /**
   * The sliver: a splinter the burst reached, standing in a nearby foe at
   * its near rim toward the burst: a 5 u steel sliver and an iron dot, no
   * shaft, no vanes, no gold. @param {Pt} t the foe @param {Pt} g the burst
   */
  const sliver = (t, g) => {
    const d = dir(g, t);
    const e = add(add(t, dir(t, g), u(BODY - 2)), [0, -1], u(2));
    const tail = add(e, d, -u(5.5));
    return (
      line([tail, e], STEEL.iron, u(2.2), 1) +
      line([tail, e], STEEL.steel, u(1), 1) +
      disc(e[0], e[1], u(1.1), STEEL.ironDark, 1)
    );
  };

  /**
   * The fan: one shot per foe leaving one bow at once, `k` of the way to
   * each. Board A's shot on every line, the fanned smear on each; none is
   * heavier than the rest. @param {Pt} c @param {Pt[]} foes
   */
  const fan = (c, foes, k = 0.55, elite = false) =>
    foes.map((t) => fannedShot(V.flightAt(c, t, k), dir(c, t), { elite })).join("");

  return {
    ...V,
    fannedSmear,
    fannedShot,
    twinShot,
    forkedShot,
    call,
    calledShot,
    quickShot,
    crossShot,
    lobAt,
    lob,
    arcPath,
    twinStrike,
    forkStrike,
    bullseye,
    guardOf,
    burst,
    sliver,
    fan,
  };
};
