// The Steel sweep vocabulary: Axe Mastery board E (#5527, the crits, pierces
// and sweeps) on top of board D's axe shapes (`steel-axe-vocab.mjs`), which
// sit on board A's Steel (`steel-study-vocab.mjs`). D's chop, wedge and stamp
// are reused unchanged. E adds two grammars nothing before has: the crit
// chop, the chop landing true, one pale flash at the wedge keyed on the
// hit's `critical`; and the sweep, one swing that finds several bodies,
// drawn from the struck hits and never from an area radius. Between them sit
// the pierce (the wedge driven deeper), the axe interrupt (the chop that
// breaks a cast, apart from D's wrench in a wound) and the stance breaker
// (the foe's pale ring knocked off in pieces).
//
// What the marks stay apart from: D's headsman's line is a level cut at the
// neck under the same flash; the crit mark is the flash at the wedge with no
// line, lower, on the chop. D's wrench levers a lodged haft; the axe
// interrupt has no lodged head, only the spark at the foe's hand and what
// fell from it. Board B's stance end is a plain fade of the ring; the
// breaker is three pieces of the ring thrown along the chop.
//
// Two clamps keep every mark under r+8, the health bar line, over any body
// and in any direction: the whirl's height is capped at BODY+2 u above the
// Warrior's centre, and the breaker's throw never rises more than 0.15 of
// its length. The renderer's area flash (a team-coloured disc at
// AREA_ADJACENT under Cyclone Axe and Triple Chop) is drawn for context.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelAxeVocab } from "./steel-axe-vocab.mjs";

/** @typedef {[number, number]} Pt */

export const steelSweepVocab = (/** @type {number} */ S) => {
  const D = steelAxeVocab(S);
  const { u, BODY, STEEL, AXE, TAU, dir, rot, add, on, hand, chest, star, shoulder } = D;

  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  /**
   * The crit mark: the chop landing true. D's `#fffbe8` six-point flash,
   * the one Decapitate draws at its neck line, moved to the wedge's tip
   * and given a four-point lit core; no line. Keyed on `hit.critical`, one
   * per critted body. `k` follows the notch's. @param {Pt} t @param {Pt} c
   */
  const crit = (t, c, k = 1, at = chest(t, c)) => {
    const d = dir(shoulder(c), at);
    const tipP = add(at, d, u(3) * k);
    return (
      star(tipP, u(8) * k, STEEL.iron, 0.8, 6) +
      star(tipP, u(6.5) * k, AXE.crit, 0.95, 6) +
      star(tipP, u(2.8) * k, STEEL.edge, 1, 4)
    );
  };

  /**
   * The pierce (the two Penetrating skills): the wedge driven deeper. A
   * second, longer wedge from the same base, dark, running past the body's
   * centre, its upper face lit the whole way, and the rim parted either side
   * of the base by two short lit ticks. Drawn over the notch; from the skill
   * id, never from an amount. @param {Pt} t @param {Pt} c
   */
  const drive = (t, c, at = chest(t, c)) => {
    const d = dir(shoulder(c), at);
    const side = rot(d, Math.PI / 2);
    const base = add(at, d, -u(4));
    const deep = add(at, d, u(12));
    const b1 = add(base, side, u(2.8));
    const b2 = add(base, side, -u(2.8));
    return (
      poly(
        [b1, deep, b2],
        STEEL.ironDark,
        1,
        `stroke="${STEEL.iron}" stroke-width="${f(u(0.9))}" stroke-linejoin="round"`,
      ) +
      line([b2, deep], STEEL.edge, u(1.2), 1) +
      line([add(b1, side, u(1)), add(add(b1, side, u(4.5)), d, -u(2))], STEEL.edge, u(1.1), 0.95) +
      line([add(b2, side, -u(1)), add(add(b2, side, -u(4.5)), d, -u(2))], STEEL.edge, u(1.1), 0.95)
    );
  };

  /**
   * The axe interrupt (Disrupting Chop, and Critical Chop's crit rider):
   * the chop broke what the foe was doing. Board A's six-point spark at the
   * foe's hand, the family's interrupt tell (D's wrench ends in the same
   * spark), and two iron shards falling from the hand, what it held. No
   * lodged head, no lever, no crossed blades. @param {Pt} t @param {Pt} c
   */
  const breakCast = (t, c) => {
    const h = hand(t, c);
    const down = /** @type {Pt} */ ([0, 1]);
    let s = star(h, u(6.5), STEEL.iron, 0.9, 6) + star(h, u(5.5), STEEL.spark, 1, 6);
    s += star(h, u(2.4), STEEL.edge, 1, 4);
    for (let i = 0; i < 2; i++) {
      const p0 = add(add(h, down, u(6 + i * 5)), [1, 0], u(i ? -3 : 2.5));
      const p1 = add(add(p0, down, u(3.2)), [1, 0], u(i ? 1.4 : -1.2));
      s += line([p0, p1], STEEL.iron, u(2.4), 0.95) + line([p0, p1], STEEL.steel, u(1.1), 1);
    }
    return s;
  };

  /**
   * The stance breaker (Whirling Axe's `status-removed`, category stance):
   * the foe's pale ring in pieces. Three arcs of the ring, thrown off along
   * the chop on the far side, each a little further and fainter; the rest of
   * the ring is the renderer's own fade (board B), not drawn here. Keyed on
   * `removedIds` holding a stance. @param {Pt} t @param {Pt} c
   */
  const unstance = (t, c) => {
    // The clamp: pieces thrown along a chop aimed up the screen would rise
    // over the foe's r+8, so the throw keeps at most 0.15 of upward
    // component and the pieces skid sideways instead (row 13).
    const raw = dir(c, t);
    const d =
      raw[1] < -0.15
        ? /** @type {Pt} */ ([(Math.sign(raw[0]) || 1) * Math.sqrt(1 - 0.15 * 0.15), -0.15])
        : raw;
    const a0 = ang(d);
    const r = u(BODY) + u(5);
    let s = "";
    for (let i = 0; i < 3; i++) {
      const centre = add(t, rot(d, (i - 1) * 0.3), u(7 + i * 6));
      const from = a0 - 0.55 + i * 0.4,
        to = from + 0.36;
      const pts = /** @type {Pt[]} */ ([]);
      for (let j = 0; j <= 6; j++) pts.push(on(centre, r, from + ((to - from) * j) / 6));
      s +=
        line(pts, STEEL.iron, u(2.8), 0.75 - i * 0.1) +
        line(pts, STEEL.stance, u(1.4), 0.95 - i * 0.2);
    }
    return s;
  };

  /**
   * The carry (Cleave): the chop lands on the target and carries on, a
   * lower, thinner arc from the target's chest to each splashed foe, ending
   * in the wedge at 0.75 over the renderer's star (every struck body of an
   * attack skill gets the star, body-impacts.ts). One per `targeted: false`
   * hit. @param {Pt} t the target @param {Pt} s the splashed foe @param {Pt} c
   */
  const carry = (t, s, c) => {
    const from = chest(t, c);
    const to = chest(s, c);
    const chord = dir(from, to);
    // The bow: 5 u off the chord, to the side that puts it further from the
    // target's centre. The clamp: when the splashed foe stands behind the
    // target the chord would run up through the target and across its bar,
    // so the bow widens, 4 u at a time, until the whole curve clears the
    // target's bar line (r+8, the body's width) and its disc by 2 u, and
    // the carry reads as the blade going round the target (row 13).
    const side0 = rot(chord, -Math.PI / 2);
    const mid0 = /** @type {Pt} */ ([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]);
    const side =
      dist(add(mid0, side0, u(5)), t) >= dist(add(mid0, side0, -u(5)), t)
        ? side0
        : /** @type {Pt} */ ([-side0[0], -side0[1]]);
    const curve = (/** @type {number} */ bow) => {
      const mid = add(mid0, side, bow);
      const pts = /** @type {Pt[]} */ ([]);
      for (let i = 0; i <= 10; i++) {
        const k = i / 10;
        const a = 1 - k,
          b = k;
        pts.push([
          a * a * from[0] + 2 * a * b * mid[0] + b * b * to[0],
          a * a * from[1] + 2 * a * b * mid[1] + b * b * to[1],
        ]);
      }
      return pts;
    };
    const barY = t[1] - u(BODY + 8);
    // The curve starts at the target's chest, inside its disc, so the disc
    // test skips the first third; the bar test runs the whole way.
    const clear = (/** @type {Pt[]} */ pts) =>
      pts.slice(1, 10).every((q, i) => {
        const overBar = Math.abs(q[0] - t[0]) <= u(BODY + 2) && Math.abs(q[1] - barY) <= u(4);
        return !overBar && (i < 2 || dist(q, t) >= u(BODY - 1));
      });
    let bow = u(5);
    let pts = curve(bow);
    while (!clear(pts) && bow < u(70)) {
      bow += u(4);
      pts = curve(bow);
    }
    return (
      line(pts, STEEL.iron, u(3.4), 0.9) +
      line(pts, STEEL.steel, u(2), 1) +
      line(pts.slice(3), STEEL.edge, u(0.9), 1) +
      D.notch(s, c, 0.75)
    );
  };

  /**
   * The whirl (Cyclone Axe): one swing turned round the Warrior. A flat
   * ellipse arc (0.45) at chest height round the caster, drawn in the chop's
   * weights, its radius the mean reach to the struck foes' chests so it
   * passes through each, from a little before the first through the last,
   * its beard hooked at the end; one wedge on each foe where the arc passes
   * it. Drawn from the hits: the arc runs to the last foe, never to a
   * radius. `part` splits it for 2.5D: "back" is the half behind the
   * Warrior (drawn under the body), "front" the rest and the wedges. All of
   * it stays under r+8 of the Warrior. @param {Pt} c @param {Pt[]} foes
   * @param {"all" | "back" | "front"} [part]
   */
  const whirl = (c, foes, part = "all") => {
    const FLAT = 0.45;
    const centre = /** @type {Pt} */ ([c[0], c[1] - u(3)]);
    const polar = foes.map((t) => {
      const q = chest(t, c);
      const dx = q[0] - centre[0],
        dy = (q[1] - centre[1]) / FLAT;
      return { a: Math.atan2(dy, dx), r: Math.hypot(dx, dy) };
    });
    const reach = polar.reduce((m, q) => m + q.r, 0) / polar.length;
    // The clamp: the arc's top is 3 u above the centre plus ry, and its
    // stroke is 2.3 u each side, so ry is capped at BODY+2 u and every
    // pixel stays under the Warrior's r+8, the health bar line. A foe due
    // north would otherwise pull the arc through its own chest and over
    // the bar; capped, the arc skims under that foe and its wedge stays
    // where it bit (the board's row 13).
    const ry = Math.min(reach * FLAT, u(BODY + 2));
    const ro = ry / FLAT;
    const angles = polar.map((q) => q.a);
    // The shortest clockwise span that covers every struck foe.
    let start = angles[0] ?? 0,
      span = 0;
    angles.forEach((s0, i) => {
      let e = 0;
      for (const a of angles) {
        let dd = a - s0;
        while (dd < 0) dd += TAU;
        e = Math.max(e, dd);
      }
      if (i === 0 || e < span) {
        start = s0;
        span = e;
      }
    });
    const a0 = start - 0.55;
    const a1 = start + span + 0.25;
    const n = 28;
    const outer = /** @type {Pt[]} */ ([]);
    const inner = /** @type {Pt[]} */ ([]);
    const back = /** @type {boolean[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      outer.push([centre[0] + Math.cos(a) * ro, centre[1] + Math.sin(a) * ry]);
      inner.push([centre[0] + Math.cos(a) * ro * 0.84, centre[1] + Math.sin(a) * ry * 0.84]);
      back.push(Math.sin(a) < 0);
    }
    const keep = (/** @type {number} */ i) =>
      part === "all" ? true : part === "back" ? back[i] : !back[i];
    /** @type {Pt[][]} */
    const runs = [];
    let run = /** @type {number[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      if (keep(i)) run.push(i);
      else if (run.length > 0) {
        runs.push(run.map((j) => outer[j]));
        run = [];
      }
    }
    if (run.length > 0) runs.push(run.map((j) => outer[j]));
    let s = "";
    for (const r of runs) {
      if (r.length < 2) continue;
      const idx = r.map((q) => outer.indexOf(q));
      const fan = [...idx.map((j) => inner[j]), ...r.slice().reverse()];
      const last = idx[idx.length - 1] === n;
      const end = outer[n];
      const beard = add(end, dir(end, centre), u(4));
      const hook = add(beard, rot(dir(centre, end), -Math.PI / 2), u(2.2));
      const stroke = last ? [...r, beard, hook] : r;
      s +=
        poly(
          fan,
          STEEL.steel,
          0.22,
          `stroke="${STEEL.iron}" stroke-width="${f(u(0.7))}" stroke-opacity="0.6" stroke-linejoin="round"`,
        ) +
        line(stroke, STEEL.iron, u(4.6), 0.95) +
        line(stroke, STEEL.steel, u(3), 1) +
        line(stroke.slice(idx[0] < 2 ? 2 - idx[0] : 0), STEEL.edge, u(1.2), 1);
    }
    if (part !== "back") for (const t of foes) s += D.notch(t, c, 0.9);
    return s;
  };

  /**
   * The fan (Triple Chop): one chop widened across the target and its
   * neighbours. D's chop from the raised shoulder, its angular span opened
   * from the first struck foe to the last, hooked at the end, and a wedge on
   * each body. One swing, read against Cleave's carry (lands, then goes on)
   * and the whirl (round the Warrior). @param {Pt} c @param {Pt[]} foes the target first
   */
  const fan = (c, foes) => {
    const p = shoulder(c);
    const aims = foes.map((t) => chest(t, c));
    const angles = aims.map((a) => ang(dir(p, a)));
    const lo = Math.min(...angles),
      hi = Math.max(...angles);
    const R1 = aims.reduce((m, a) => m + dist(p, a), 0) / aims.length + u(3);
    const R0 = R1 * 0.42;
    const heel = lo - 0.45;
    const tip = hi + 0.18;
    const n = 18;
    const outer = /** @type {Pt[]} */ ([]);
    const inner = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      const a = heel + (tip - heel) * (i / n);
      outer.push(on(p, R1, a));
      inner.push(on(p, R0 + (R1 - R0) * 0.5 * (i / n), a));
    }
    const fanPts = [...inner, ...outer.slice().reverse()];
    const end = outer[n];
    const beard = add(end, dir(end, p), u(4.5));
    const hook = add(beard, rot(dir(p, end), -Math.PI / 2), u(2.5));
    let s =
      poly(
        fanPts,
        STEEL.steel,
        0.26,
        `stroke="${STEEL.iron}" stroke-width="${f(u(0.8))}" stroke-opacity="0.7" stroke-linejoin="round"`,
      ) +
      line([...outer, beard, hook], STEEL.iron, u(5), 0.95) +
      line([...outer, beard, hook], STEEL.steel, u(3.2), 1) +
      line(outer.slice(2), STEEL.edge, u(1.3), 1);
    foes.forEach((t, i) => {
      s += D.notch(t, c, i === 0 ? 1 : 0.9);
    });
    return s;
  };

  /** The renderer's crit slide, for context: the body nudged 2 u away from the caster. @param {Pt} t @param {Pt} c */
  const slid = (t, c) => add(t, dir(c, t), u(2));

  /** The renderer's lock layer, for context: a small iron padlock over the foe's hand. @param {Pt} t @param {Pt} c */
  const locked = (t, c) => {
    const h = add(hand(t, c), [0, -1], u(6));
    return (
      `<rect x="${f(h[0] - u(2.6))}" y="${f(h[1] - u(1.2))}" width="${f(u(5.2))}" height="${f(u(4))}" rx="${f(u(0.6))}" fill="${STEEL.ironDark}" stroke="${STEEL.steel}" stroke-width="${f(u(0.8))}"/>` +
      `<path d="M ${f(h[0] - u(1.6))} ${f(h[1] - u(1.2))} v ${f(-u(1.6))} a ${f(u(1.6))} ${f(u(1.6))} 0 0 1 ${f(u(3.2))} 0 v ${f(u(1.6))}" fill="none" stroke="${STEEL.steel}" stroke-width="${f(u(0.9))}"/>` +
      disc(h[0], h[1] + u(0.9), u(0.6), STEEL.steel, 1)
    );
  };

  /**
   * The renderer's area flash, for context: on any message with an `area`
   * (combat-feedback.ts:786-799) a disc at the area's centre and radius,
   * AREA_ADJACENT = RANGE_MELEE = 40 u for Cyclone Axe (centre the caster)
   * and Triple Chop (centre the target), in the caster's side's colour,
   * filled at 0.12 and stroked 2 px, gone in 0.4 s (arena-scene.ts:2673-
   * 2678). Cleave has no `area` and gets none. Drawn as ground, under the
   * bodies. @param {Pt} c
   */
  const areaFlash = (c, fill = "#59c2ff") =>
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(40))}" fill="${fill}" fill-opacity="0.12" stroke="${fill}" stroke-width="${f(Math.max(1.4, u(1.4)))}"/>`;

  /** The study's measure: a body's r+8, where the health bar sits, as a dashed amber line. @param {Pt} t */
  const barLine = (t) => {
    const y = t[1] - u(BODY + 8);
    const w = u(BODY + 7);
    return `<line x1="${f(t[0] - w)}" y1="${f(y)}" x2="${f(t[0] + w)}" y2="${f(y)}" stroke="#ffd166" stroke-width="1" stroke-dasharray="3 2" stroke-opacity="0.9"/>`;
  };

  return {
    ...D,
    areaFlash,
    barLine,
    crit,
    drive,
    breakCast,
    unstance,
    carry,
    whirl,
    fan,
    slid,
    locked,
  };
};
