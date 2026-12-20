// The Steel hammer vocabulary: Hammer Mastery board F (#5545, the knockdowns
// and adjacent smashes) on top of board E's sweep shapes
// (`steel-sweep-vocab.mjs`), which sit on D's axe (`steel-axe-vocab.mjs`)
// and A's Steel (`steel-study-vocab.mjs`). A's stamp, fall (`slam`) and
// through, and E's crit mark, area flash and bar line are reused unchanged.
// F adds two grammars nothing before has: the smash, the hammer's blow, a
// level run that whips over at the end and lands low on the near rim as a
// head-print, not a bite; and the
// quake, one smash that drops several bodies, flat cracks on the floor from
// the target's fall to each knocked neighbour, drawn from the hits. Between
// them sit the round smash (E's turn round the Warrior, heavier, with a
// print on each struck body) and the dulling (the Weakness going on, three
// dull flakes off the foe's weapon hand).
//
// What the marks stay apart from: A's edge sweeps flat past the body at
// chest height and D's chop comes down round the shoulder and hooks at the
// beard; the smash drops almost straight, thick, and ends blunt, with no
// hook and no fan. D's wedge is a triangle driven in and E's crit mark a
// six-point flash; the head-print is a flat iron slab lying on the near rim,
// its top edge lit, with two short cracks off its corners.
//
// Two clamps keep every mark under r+8, the health bar line, over any body
// and in any direction: the smash's run stays under the Warrior's r+8 line
// and its hook is held out of every bar band (r+8 up 16 u, the bar's width),
// stepping round a band when a body stands in its way, so it comes in on the
// Warrior's side of the foe and never from over its head; the round smash is
// E's whirl geometry, capped at BODY+2 u above the Warrior. The quake lies on the
// floor and never rises.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelSweepVocab } from "./steel-sweep-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

export const steelHammerVocab = (/** @type {number} */ S) => {
  const E = steelSweepVocab(S);
  const { u, BODY, STEEL, AXE, TAU, dir, rot, add, on, hand, chest, star, enchantRing } = E;

  // The hammer's own colours. `head` is the iron of the hammer's head, a
  // shade warmer than `STEEL.iron` so the slab reads as a thing and not an
  // outline; `face` its lit striking face; `print` the head-print's slab,
  // A's `ironDark`; `crack` the quake's cracks, the stamp's pale rim.
  const HAMMER = {
    head: "#5a5a60",
    face: "#d9dee6",
    print: STEEL.iron,
    crack: STEEL.stance,
  };

  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  /**
   * The hammer in the hand, the study's stand-in for weapon-pose.ts's
   * hammer: a long brown haft, iron-outlined, and a blocky iron head on its
   * far end, the striking face lit. `wind` holds it up and back over the
   * shoulder (the pose's rot 12, dx -8), `strike` down onto the foe (rot
   * -10), `rest` the diagonal hold, `low` down onto a body on the floor.
   * @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest" | "low"} pose
   */
  const hammerHead = (
    /** @type {Pt} */ c,
    /** @type {Pt} */ t,
    /** @type {"wind" | "strike" | "rest" | "low"} */ pose,
  ) => {
    const h = hand(c, t);
    const d = dir(c, t);
    const side = Math.sign(d[0] || 1);
    const a =
      pose === "wind"
        ? rot(/** @type {Pt} */ ([0, -1]), -0.55 * side)
        : pose === "strike"
          ? rot(d, -0.55)
          : pose === "low"
            ? rot(d, 0.35)
            : rot(d, -1.1);
    const L = u(pose === "wind" ? 15 : 17);
    const end = add(h, a, L);
    const across = rot(a, Math.PI / 2);
    const hw = u(4),
      hl = u(2.8);
    const headPts = /** @type {Pt[]} */ ([
      add(add(end, across, hw), a, -hl),
      add(add(end, across, hw), a, hl),
      add(add(end, across, -hw), a, hl),
      add(add(end, across, -hw), a, -hl),
    ]);
    return { h, side, a, end, across, hw, hl, headPts };
  };

  const hammer = (
    /** @type {Pt} */ c,
    /** @type {Pt} */ t,
    /** @type {"wind" | "strike" | "rest" | "low"} */ pose,
    dim = false,
  ) => {
    const { h, side, a, end, across, hw, hl, headPts } = hammerHead(c, t, pose);
    const faceSide = pose === "wind" ? -side : 1;
    const face = [
      add(add(end, across, hw * faceSide), a, -hl * 0.8),
      add(add(end, across, hw * faceSide), a, hl * 0.8),
    ];
    return (
      line([h, end], STEEL.iron, u(3.2), 1) +
      line([h, end], dim ? STEEL.foeSteel : AXE.haft, u(1.8), 1) +
      poly(
        headPts,
        dim ? STEEL.foeSteel : HAMMER.head,
        1,
        `stroke="${STEEL.iron}" stroke-width="${f(u(1.1))}" stroke-linejoin="round"`,
      ) +
      (dim ? "" : line(face, HAMMER.face, u(1), 0.95)) +
      disc(h[0], h[1], u(1.6), STEEL.iron, 1)
    );
  };

  // ---- the smash ---------------------------------------------------------------------

  /**
   * The smash: the hammer's blow, drawn once. A level run from above the
   * Warrior's shoulder, just under its r+8 line, out to the edge of its bar
   * column, then the hook: the head whips up past the foe's near rim and
   * drops onto it, low. A thick iron trail with the lit edge on its
   * outside, thickest at the end and square there, no fan. Every point is
   * held out of both bodies' bar bands, stepping round one if it must, so
   * it comes in from the Warrior's side and never crosses a bar. `heavy`
   * thickens it (the elites), `elite` runs the gold hairline, `stop` ends
   * it early, the blow caught on a guard. @param {Pt} c @param {Pt} t
   * @param {{ heavy?: boolean, elite?: boolean, stop?: number, low?: boolean, at?: Pt }} [o]
   */
  const smash = (c, t, o = {}) => {
    // The landing: the near rim, low (3 u under the centre), where A's bite
    // and D's wedge sit high at the chest. The hammer lands low.
    const aim =
      o.at ?? (o.low ? add(t, [0, 1], u(7)) : add(add(t, dir(t, c), u(BODY - 3)), [0, 1], u(3)));
    const d = dir(c, aim);
    const side = Math.sign(d[0] || 1);
    const w = u(o.heavy ? 9 : 7);
    // The trail's outer stroke reaches w/2 + 2.5 u past its centre line.
    const reach = w / 2 + u(2.5);
    const lineC = c[1] - u(BODY + 7);
    // The level run: from above the shoulder out to the edge of the
    // Warrior's bar column, just under its r+8 line. Then the hook: a
    // quadratic that whips up past the foe's near rim and drops onto it.
    const heel = /** @type {Pt} */ ([c[0] + side * u(11), lineC + reach + u(0.5)]);
    const runEnd = /** @type {Pt} */ ([c[0] + side * (u(BODY + 7) + reach + u(1)), heel[1]]);
    const lift = /** @type {Pt} */ ([aim[0] - side * u(5), aim[1] - u(o.low ? 14 : 20)]);
    const stop = o.stop ?? 1;
    const half = u(BODY + 7) + reach;
    // A body's bar band: from its r+8 line up past the bar and the cast bar.
    const BAND = u(16);
    const hold = (/** @type {Pt} */ p) => {
      let x = p[0];
      for (const [b, out] of /** @type {Array<[Pt, number]>} */ ([
        [c, side],
        [t, -side],
      ])) {
        const lineY = b[1] - u(BODY + 7);
        if (Math.abs(x - b[0]) <= half && p[1] - reach < lineY && p[1] + reach > lineY - BAND)
          x = b[0] + out * (half + u(1));
      }
      return /** @type {Pt} */ ([x, p[1]]);
    };
    const nRun = 4,
      nHook = 14,
      n = nRun + nHook;
    /** @type {Pt[]} */
    const path = [];
    for (let i = 0; i <= nRun; i++) {
      const k = i / nRun;
      path.push([heel[0] + (runEnd[0] - heel[0]) * k, heel[1]]);
    }
    for (let i = 1; i <= nHook; i++) {
      const k = i / nHook;
      const q = 1 - k;
      path.push([
        q * q * runEnd[0] + 2 * q * k * lift[0] + k * k * aim[0],
        q * q * runEnd[1] + 2 * q * k * lift[1] + k * k * aim[1],
      ]);
    }
    const held = path.map(hold);
    // One pass of smoothing takes the corner off where a point was pushed,
    // then the hold again so nothing re-enters a band.
    const smooth = held.map((p, i) =>
      i === 0 || i === n
        ? p
        : /** @type {Pt} */ ([
            (held[i - 1][0] + 2 * p[0] + held[i + 1][0]) / 4,
            (held[i - 1][1] + 2 * p[1] + held[i + 1][1]) / 4,
          ]),
    );
    const all = smooth.map(hold);
    const last = Math.max(1, Math.round(n * stop));
    const pts = all.slice(0, last + 1);
    const m = pts.length - 1;
    const sideOf = (/** @type {Pt} */ p, /** @type {number} */ i) => {
      const nxt = pts[Math.min(i + 1, m)],
        prv = pts[Math.max(i - 1, 0)];
      return rot(dir(prv, nxt), -Math.PI / 2);
    };
    const grow = (/** @type {number} */ i) => 0.55 + 0.45 * (i / m);
    const outer = pts.map((p, i) => add(p, sideOf(p, i), (w / 2) * grow(i)));
    const inner = pts.map((p, i) => add(p, sideOf(p, i), (-w / 2) * grow(i)));
    const trail = [...inner, ...outer.slice().reverse()];
    const hair = outer.map((p, i) => add(p, sideOf(p, i), -u(1.8)));
    return (
      poly(
        trail,
        STEEL.steel,
        0.4,
        `stroke="${STEEL.iron}" stroke-width="${f(u(1.2))}" stroke-opacity="0.9" stroke-linejoin="round"`,
      ) +
      line(outer, STEEL.iron, u(5), 0.95) +
      line(outer, STEEL.steel, u(3), 1) +
      line(outer.slice(0, m), STEEL.edge, u(1.3), 1) +
      // The blunt end: the trail squared off where the head stopped.
      line([outer[m], inner[m]], STEEL.iron, u(3), 1) +
      (o.elite ? line(hair.slice(1, m), STEEL.eliteGold, u(0.7), 1) : "")
    );
  };

  /**
   * The head-print: where the hammer landed. The renderer's gold star
   * first, then a flat iron slab lying on the near rim across the blow,
   * its top edge lit, and two short dark cracks off its corners toward the
   * foe's centre. A square where D's wedge is a triangle and E's crit mark
   * a six-point flash. `k` scales it. @param {Pt} t @param {Pt} c
   */
  const print = (t, c, k = 1, at = chest(t, c)) => {
    const d = dir(c, t);
    const side = rot(d, Math.PI / 2);
    const hw = u(4.5) * k,
      hl = u(2.6) * k;
    const slab = [
      add(add(at, side, hw), d, -hl),
      add(add(at, side, hw), d, hl),
      add(add(at, side, -hw), d, hl),
      add(add(at, side, -hw), d, -hl),
    ];
    const topEdge = [add(add(at, side, hw * 0.9), d, -hl), add(add(at, side, -hw * 0.9), d, -hl)];
    const c1 = add(add(at, side, hw), d, hl),
      c2 = add(add(at, side, -hw), d, hl);
    return (
      star(at, u(4.5) * k, STEEL.gold, 0.9) +
      poly(
        slab,
        HAMMER.print,
        1,
        `stroke="${STEEL.ironDark}" stroke-width="${f(u(1.2) * k)}" stroke-linejoin="round"`,
      ) +
      line(topEdge, STEEL.edge, u(1.1) * k, 1) +
      line([c1, add(add(c1, d, u(3.5) * k), side, u(1.2) * k)], STEEL.ironDark, u(1.3) * k, 1) +
      line([c2, add(add(c2, d, u(3.5) * k), side, -u(1.2) * k)], STEEL.ironDark, u(1.3) * k, 1)
    );
  };

  /**
   * The dulling: the Weakness going on (Devastating Hammer's `applied`).
   * Three dull grey flakes thrown off the foe's weapon hand along the blow,
   * the renderer's Weakness cue (the dull weapon) about to follow. From the
   * hit's `applied`, never from the catalog. @param {Pt} t @param {Pt} c
   */
  const dulling = (t, c) => {
    const h = hand(t, c);
    const d = dir(c, t);
    let s = "";
    for (let i = 0; i < 3; i++) {
      const p = add(add(h, d, u(3 + i * 3.5)), rot(d, Math.PI / 2), u((i - 1) * 2.6));
      s += disc(p[0], p[1], u(1.5 - i * 0.25), AXE.flake, 0.95);
      s += disc(p[0], p[1], u(0.7), AXE.dull, 1);
    }
    return s;
  };

  // ---- the quake ---------------------------------------------------------------------

  /**
   * The quake (Earth Shaker): one smash that drops several bodies. From
   * the target's feet, one flat crack to each knocked neighbour's feet, a
   * dark iron line jagged in three or four bends with the stamp's pale rim
   * on its upper side, lying on the floor, nothing rising (rising is Earth's
   * and Fire's, board A). Drawn from the hits that carry `knocked`, never
   * from a radius: a neighbour that stayed up gets no crack. The target's
   * own fall is A's `slam`, drawn by the caller. @param {Pt} t the target
   * @param {Pt[]} knocked the neighbours that fell @param {Rnd} rnd
   */
  const quake = (t, knocked, rnd) => {
    const feet = (/** @type {Pt} */ p) => /** @type {Pt} */ ([p[0], p[1] + u(BODY) * 0.55]);
    let s = "";
    for (const k of knocked) {
      const a = feet(t),
        b = feet(k);
      const d = dir(a, b);
      const side = rot(d, Math.PI / 2);
      const L = dist(a, b);
      const n = 4;
      const pts = /** @type {Pt[]} */ ([add(a, d, u(BODY) * 0.5)]);
      for (let i = 1; i < n; i++) {
        const p = add(a, d, (L * i) / n);
        pts.push(add(p, side, (i % 2 ? 1 : -1) * u(2.4 + rnd() * 1.6) * 0.45));
      }
      pts.push(add(b, d, -u(BODY) * 0.5));
      const rim = pts.map((p) => add(p, [0, -1], u(1.6)));
      s += line(pts, STEEL.ironDark, u(4), 0.95) + line(rim, HAMMER.crack, u(1.4), 0.85);
      // Two side splits off the longest bend, flat.
      const mid = pts[2];
      s += line([mid, add(add(mid, side, u(5)), d, u(1.5))], STEEL.ironDark, u(2), 0.9);
      s += line([mid, add(add(mid, side, -u(4.5)), d, -u(1))], STEEL.ironDark, u(2), 0.9);
    }
    return s;
  };

  // ---- the round smash ---------------------------------------------------------------

  /**
   * The round smash (Crude Swing, Yeti Smash): one swing round the Warrior
   * that finds several bodies. E's whirl geometry, flat round the Warrior,
   * capped at BODY+2 u above its centre, but heavier, with the lit edge on
   * the outside, a blunt end instead of the beard, and a head-print on each
   * struck body where the arc passes it. Drawn from the hits: the arc runs
   * to the last struck foe, never to the renderer's radius. `part` splits
   * it for 2.5D as E's: "back" under the Warrior, "front" the rest and the
   * prints. @param {Pt} c @param {Pt[]} foes @param {"all" | "back" | "front"} [part]
   */
  const round = (c, foes, part = "all") => {
    const FLAT = 0.45;
    const centre = /** @type {Pt} */ ([c[0], c[1] - u(3)]);
    const polar = foes.map((t) => {
      const q = chest(t, c);
      const dx = q[0] - centre[0],
        dy = (q[1] - centre[1]) / FLAT;
      return { a: Math.atan2(dy, dx), r: Math.hypot(dx, dy) };
    });
    const reach = polar.reduce((m, q) => m + q.r, 0) / polar.length;
    const ry = Math.min(reach * FLAT, u(BODY + 2));
    const ro = ry / FLAT;
    const angles = polar.map((q) => q.a);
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
    const a0 = start - 0.5;
    const a1 = start + span + 0.2;
    const n = 28;
    const outer = /** @type {Pt[]} */ ([]);
    const inner = /** @type {Pt[]} */ ([]);
    const back = /** @type {boolean[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      outer.push([centre[0] + Math.cos(a) * ro, centre[1] + Math.sin(a) * ry]);
      inner.push([centre[0] + Math.cos(a) * ro * 0.8, centre[1] + Math.sin(a) * ry * 0.8]);
      back.push(Math.sin(a) < 0);
    }
    const keep = (/** @type {number} */ i) =>
      part === "all" ? true : part === "back" ? back[i] : !back[i];
    /** @type {number[][]} */
    const runs = [];
    let run = /** @type {number[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      if (keep(i)) run.push(i);
      else if (run.length > 0) {
        runs.push(run);
        run = [];
      }
    }
    if (run.length > 0) runs.push(run);
    let s = "";
    for (const idx of runs) {
      if (idx.length < 2) continue;
      const r = idx.map((j) => outer[j]);
      const fan = [...idx.map((j) => inner[j]), ...r.slice().reverse()];
      s +=
        poly(
          fan,
          STEEL.steel,
          0.2,
          `stroke="${STEEL.iron}" stroke-width="${f(u(0.7))}" stroke-opacity="0.6" stroke-linejoin="round"`,
        ) +
        line(r, STEEL.iron, u(5.4), 0.95) +
        line(r, STEEL.steel, u(3.4), 1) +
        line(r.slice(idx[0] < 2 ? 2 - idx[0] : 0), STEEL.edge, u(1.3), 1);
      if (idx[idx.length - 1] === n) {
        // The blunt end: squared off across the trail where the head stopped.
        s += line([outer[n], inner[n]], STEEL.iron, u(2.4), 1);
      }
    }
    if (part !== "back") for (const t of foes) s += print(t, c, 0.9);
    return s;
  };

  /**
   * The through, for the smash: the blow passing an enchantment
   * (Magehunter's Smash on an enchanted foe). A's brass ring stays whole;
   * where the smash comes down through it, two lit notches either side of
   * the drop. Keyed on the hit's `enchantments`. @param {Pt} t @param {Pt} c
   */
  const throughSmash = (t, c) => {
    const r = u(BODY) + u(3.25);
    const a = ang(dir(t, chest(t, c)));
    let s = enchantRing(t);
    for (const k of [-1, 1]) {
      const p = on(t, r, a + k * 0.42);
      s += line([add(p, dir(t, p), -u(2.5)), add(p, dir(t, p), u(2.5))], STEEL.edge, u(1.8), 1);
    }
    return s;
  };

  // ---- the renderer's cues, for context ---------------------------------------------

  /**
   * The hammer's impact shake, for context: weapon-pose.ts moves the
   * hammer, not the body, ±0.7 u up and down (the weapon's dy) every 35 ms
   * while it is held on the foe. The study draws it as two faint ghost
   * outlines of the head, one 0.7 u above and one below where it rests.
   * @param {Pt} c @param {Pt} t
   */
  const shake = (c, t) => {
    const { headPts } = hammerHead(c, t, "strike");
    return [-1, 1]
      .map((k) =>
        poly(
          headPts.map((p) => /** @type {Pt} */ ([p[0], p[1] + k * u(0.7)])),
          "none",
          1,
          `stroke="${STEEL.motion}" stroke-width="${f(u(0.8))}" stroke-opacity="0.35" stroke-linejoin="round"`,
        ),
      )
      .join("");
  };

  return {
    ...E,
    HAMMER,
    hammer,
    smash,
    print,
    dulling,
    quake,
    round,
    shake,
    throughSmash,
  };
};
