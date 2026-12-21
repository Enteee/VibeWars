// The Steel block vocabulary: Tactics board J (#5594, the blocks) on top of
// board H's sword (`steel-sword-vocab.mjs`, which sits on G's smashes, F's
// hammer, E's sweeps, D's axe and A's Steel) and board B's stance band
// (`steel-stance-vocab.mjs`). A's guard (the six-point spark and three
// splinters), bite, glint, kite and hairline, B's band and plate, E's crit
// mark and H's slash, lead-in and vein are reused unchanged. J adds the one
// idea the Tactics line brings: the held guard.
//
// - the guard mark (the nine block stances worn): one small iron-outlined
//   steel shape in B's band, the same shape at three places, the two flanks
//   (each 0.3 rad above level) and the bottom, never the top (Arcane's
//   charms and Monk 4A's crescents live there) and never the diagonals
//   (B's plate). Only the shape tells
//   the nine apart: the stud, the wedge, the buckler, the bars, the bell,
//   the lens, the lozenge, the slant and the hook. Elites (the lozenge and
//   the hook) carry A's gold hairline.
// - the guard flare (`guardBeat`): A's guard, unchanged, set on the place
//   nearest the facing whose spark and splinters stay clear of every bar
//   band, splinters pointing outward; none if no place clears (the float
//   and the sound carry the block). It says "a block landed
//   on this body", never which status took it, and never aims at an
//   attacker (the event names none).
// - the held point (Riposte, Deadly Riposte worn): a short level blade out
//   past the flank's guard on the weapon hand's side, 4.5 u above the
//   centre, point outward, a cross-guard at its root; Deadly Riposte's tip
//   a red bead. Outside B's band, on the
//   other side from A's kite.
// - the shared guard (Protector's Defense): a steel bracket lying under the
//   feet, outside the band and the brass ring, its ends turned up; on each
//   ally in its aura the same bracket thinner and paler.
// - the counter (Gladiator's Defense's trigger hit): H's lead-in from the
//   Warrior's hand to the attacker's near rim, then a short thrust stopping
//   on A's bite, the elite's gold hairline along it. No run-out past the
//   body: it is a thrust, where the Ripostes are H's slash through.
// - the deflection cut (Deflect Arrows' bled foes): one short kinked cut on
//   each bled foe's near rim, aimed from the Warrior, a red lip on its
//   glancing half; no lead-in, no bite, nothing on the floor.
//
// The clamp: every mark here lies in the band, under the body or level at
// the chest. The flare picks its place by testing each body's bar band
// (r+8 up 16 u, the bar's half width either side); the counter reuses H's
// lead-in, which steps round every band; the deflection cut flattens
// toward level, then steps down to the waist and the knee, until it clears.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelStanceVocab } from "./steel-stance-vocab.mjs";
import { steelSwordVocab } from "./steel-sword-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {"stud" | "wedge" | "buckler" | "bars" | "bell" | "lens" | "lozenge" | "slant" | "hook"} GuardKind */

export const steelBlockVocab = (/** @type {number} */ S) => {
  const H = steelSwordVocab(S);
  const B = steelStanceVocab(S);
  const { u, BODY, STEEL, rot, add, on, hand, slashLine, leadIn, levelFrom } = H;
  const { BAND: RING, OUT } = B;

  // J ships no new hex: the marks are A's steel, edge and iron; the hairline
  // A's elite gold; the buckler's boss A's brass; the held point's bead and
  // the deflection cut's lip A's wound red.

  const unit = (/** @type {number} */ a) => /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);

  // A body's bar band, as H holds it: from its r+8 line up 16 u, the bar's
  // half width (17 u) either side.
  const BAR_BAND = u(16);
  const HALF = u(17);
  const lineOf = (/** @type {Pt} */ b) => b[1] - u(BODY + 8);
  /**
   * The band test at half width `half`: `inBand` says whether a point, `hw`
   * thick, lies in a body's bar band; `clear` whether every point stays out
   * of every body's. J's own is H's 17 u; a later board may measure wider.
   * @param {number} half
   */
  const bandTest = (half) => {
    const inBand = (/** @type {Pt} */ p, /** @type {number} */ hw, /** @type {Pt} */ b) =>
      Math.abs(p[0] - b[0]) <= half + hw &&
      p[1] - hw < lineOf(b) &&
      p[1] + hw > lineOf(b) - BAR_BAND;
    const clear = (/** @type {Pt[]} */ pts, /** @type {number} */ hw, /** @type {Pt[]} */ bodies) =>
      pts.every((p) => bodies.every((b) => !inBand(p, hw, b)));
    return { inBand, clear };
  };
  const { inBand, clear } = bandTest(HALF);

  // ---- the guard mark ---------------------------------------------------------------

  /**
   * The three places: the right flank and the left, each 0.3 rad above
   * level, and the bottom. The top sector and the diagonals (B's plate, 0.49
   * rad off a flank) stay free. The flanks sit a little high so a flare on
   * them stays above an attacker's bar band when it stands due south.
   */
  const FLANK = 0.3;
  const PLACES = [-FLANK, Math.PI / 2, Math.PI + FLANK];
  /** Where a mark's middle sits: just outside the band's centre line, r+1.85. */
  const MID = RING + 0.6;
  /** The shapes' scale over their unit sketch. */
  const K = 1.2;

  /** Iron-outlined steel, every guard's skin. @param {Pt[]} pts */
  const skin = (pts, fill = STEEL.steel) =>
    poly(
      pts,
      fill,
      1,
      `stroke="${STEEL.iron}" stroke-width="${f(u(0.8))}" stroke-linejoin="round"`,
    );

  /**
   * One guard shape at one place. `m` its middle, `d` outward, `p` along
   * the band, 1.2x its unit sketch. Each fits r-1..r+4.8 and 6 u along the band.
   * @param {GuardKind} kind @param {Pt} m @param {Pt} d @param {Pt} p
   */
  const shape = (kind, m, d, p) => {
    /** @param {number} a outward @param {number} b along */
    const at = (a, b) => add(add(m, d, u(a * K)), p, u(b * K));
    const lit = (/** @type {Pt[]} */ pts) => line(pts, STEEL.edge, u(0.6), 1);
    const gold = (/** @type {Pt[]} */ pts) => line(pts, STEEL.eliteGold, u(0.5), 1);
    switch (kind) {
      case "stud": {
        const pts = [at(-2, -2), at(2, -2), at(2, 2), at(-2, 2)];
        return skin(pts) + lit([at(2, -1.6), at(2, 1.6)]);
      }
      case "wedge": {
        const pts = [at(-2.3, -2.4), at(2.4, 0), at(-2.3, 2.4)];
        return skin(pts) + lit([at(-1.6, -1.9), at(2.1, 0)]);
      }
      case "buckler":
        return (
          `<circle cx="${f(m[0])}" cy="${f(m[1])}" r="${f(u(2.4 * K))}" fill="${STEEL.steel}" stroke="${STEEL.iron}" stroke-width="${f(u(0.8))}"/>` +
          disc(m[0], m[1], u(0.9 * K), STEEL.brass, 1)
        );
      case "bars": {
        let s = "";
        for (const b of [-1.3, 1.3]) {
          s += skin([at(-2.3, b - 0.6), at(2.3, b - 0.6), at(2.3, b + 0.6), at(-2.3, b + 0.6)]);
        }
        return s + lit([at(2.3, -1.9), at(2.3, -0.7)]) + lit([at(2.3, 0.7), at(2.3, 1.9)]);
      }
      case "bell": {
        /** @type {Pt[]} */
        const pts = [];
        for (let i = 0; i <= 10; i++) {
          const th = -Math.PI / 2 + (i / 10) * Math.PI;
          pts.push(at(-1.6 + Math.cos(th) * 3.6, Math.sin(th) * 2.5));
        }
        return skin(pts) + lit(pts.slice(3, 8).map((q) => add(q, d, -u(0.5))));
      }
      case "lens": {
        /** @type {Pt[]} */
        const top = [],
          bot = [];
        for (let i = 0; i <= 8; i++) {
          const k = i / 8;
          const b = -2.6 + 5.2 * k;
          const h = Math.sin(Math.PI * k) * 1.5;
          top.push(at(h, b));
          bot.push(at(-h, b));
        }
        const eye = at(0, 0);
        return (
          skin([...top, ...bot.slice(1, -1).reverse()]) +
          lit(top.slice(2, 7)) +
          disc(eye[0], eye[1], u(0.75 * K), STEEL.ironDark, 1)
        );
      }
      case "lozenge": {
        const pts = [at(-2.4, 0), at(0.4, -1.4), at(2.6, 0), at(0.4, 1.4)];
        return skin(pts) + lit([at(0.4, -1.2), at(2.4, 0)]) + gold([at(-1.6, 0), at(2, 0)]);
      }
      case "slant": {
        const pts = [at(-2.3, -2.2), at(-2.3, -0.4), at(2.3, 2.2), at(2.3, 0.4)];
        return skin(pts) + lit([at(2.2, 0.5), at(2.2, 2)]);
      }
      case "hook": {
        /** @type {Pt[]} */
        const outer = [],
          inner = [];
        for (let i = 0; i <= 10; i++) {
          const th = -1.2 + (i / 10) * 2.4;
          outer.push(at(-1.4 + Math.cos(th) * 3.6, Math.sin(th) * 3.6));
          inner.push(at(-1.4 + Math.cos(th) * 2.4, Math.sin(th) * 2.9));
        }
        return (
          skin([...outer, ...inner.slice().reverse()]) +
          lit(outer.slice(2, 9)) +
          gold(inner.slice(2, 9).map((q) => add(q, d, u(0.5))))
        );
      }
    }
    return "";
  };

  /**
   * The guard mark: the stance's shape at the three places in B's band.
   * `a` dims it (Soldier's Defense with no shout or chant worn).
   * @param {Pt} c @param {GuardKind} kind @param {{ a?: number }} [o]
   */
  const guardMark = (c, kind, o = {}) => {
    let s = "";
    for (const a of PLACES) {
      const d = unit(a);
      s += shape(kind, on(c, u(MID), a), d, rot(d, Math.PI / 2));
    }
    return o.a !== undefined && o.a < 1 ? `<g opacity="${f(o.a)}">${s}</g>` : s;
  };

  /** One shape at one place, for a key or a close-up. @param {Pt} m @param {GuardKind} kind */
  const guardGlyph = (m, kind, a = Math.PI / 2) => {
    const d = unit(a);
    return shape(kind, m, d, rot(d, Math.PI / 2));
  };

  // ---- the flare -------------------------------------------------------------------

  /**
   * A's guard, unchanged, with its spark on `m` and its splinters along `d`.
   * @param {Pt} m @param {Pt} d
   */
  const flareAt = (m, d) => H.guard(add(m, d, -u(BODY + 6)), add(m, d, u(1)));
  /** The points that bound A's guard on `m` along `d`: the spark's box and the splinters' ends. @param {Pt} m @param {Pt} d */
  const flareBox = (m, d) =>
    /** @type {Pt[]} */ ([
      add(m, [0, -1], u(6)),
      add(m, [1, 0], u(6)),
      add(m, [-1, 0], u(6)),
      add(m, [0, 1], u(6)),
      ...[-0.8, 0, 0.8].map((i) => add(m, rot(d, i), u(10))),
    ]);

  /**
   * The guard flare on a stance: A's guard on the place nearest `v` (the
   * facing) whose spark and splinters clear every bar band, the body's own
   * and `others`'; none if no place does (the float and sound carry it).
   * @param {Pt} c @param {Pt} v @param {Pt[]} [others]
   */
  const guardFlare = (c, v, others = []) => {
    const a0 = ang(v);
    const off = (/** @type {number} */ a) =>
      Math.abs(Math.atan2(Math.sin(a - a0), Math.cos(a - a0)));
    const order = [...PLACES].sort((p, q) => off(p) - off(q));
    const bodies = [c, ...others];
    for (const a of order) {
      const m = on(c, u(MID), a);
      if (clear(flareBox(m, unit(a)), 0, bodies)) return flareAt(m, unit(a));
    }
    return "";
  };

  // ---- the held point --------------------------------------------------------------

  /** The weapon hand's side of the body facing `v`: 1 right, -1 left. @param {Pt} c @param {Pt} v */
  const handSide = (c, v) => Math.sign(hand(c, add(c, v, u(40)))[0] - c[0]) || 1;
  /** Where the held point lies: level on the weapon hand's flank, 4.5 u above the centre, past the flank's guard. @param {Pt} c @param {Pt} v */
  const pointAt = (c, v) =>
    /** @type {Pt} */ ([c[0] + handSide(c, v) * u(OUT + 3.6), c[1] - u(4.5)]);

  /**
   * The held point: Riposte (or, `deadly`, Deadly Riposte) worn. A short
   * level steel blade from r+5.6 to r+11.6 on the weapon hand's flank, point
   * outward, an iron cross-guard at its root; Deadly Riposte's tip carries a
   * red bead. `a` fades it. @param {Pt} c @param {Pt} v the facing
   * @param {{ deadly?: boolean, a?: number }} [o]
   */
  const heldPoint = (c, v, o = {}) => {
    const s = handSide(c, v);
    const root = pointAt(c, v);
    const d = /** @type {Pt} */ ([s, 0]);
    const tip = add(root, d, u(6));
    const w = u(1.4);
    const blade = /** @type {Pt[]} */ ([
      add(root, [0, -1], w),
      add(add(root, d, u(4.3)), [0, -1], w * 0.8),
      tip,
      add(add(root, d, u(4.3)), [0, 1], w * 0.8),
      add(root, [0, 1], w),
    ]);
    let out = skin(blade);
    out += line([add(root, [0, -1], w * 0.7), add(tip, d, -u(0.6))], STEEL.edge, u(0.5), 1);
    out += line([add(root, [0, -1], u(3)), add(root, [0, 1], u(3))], STEEL.iron, u(1.6), 1);
    if (o.deadly) out += disc(tip[0], tip[1], u(1.4), STEEL.wound, 1);
    return o.a !== undefined && o.a < 1 ? `<g opacity="${f(o.a)}">${out}</g>` : out;
  };

  /** The held point's break: A's guard on the point's root, splinters outward, 0.3 rad up as a flank's. @param {Pt} c @param {Pt} v */
  const pointFlare = (c, v) => {
    const s = handSide(c, v);
    return flareAt(add(pointAt(c, v), [s, 0], u(1)), [s * Math.cos(FLANK), -Math.sin(FLANK)]);
  };

  /** A use's spark: a small four-point star where a skill-effect mark appears. @param {Pt} p */
  const lit = (p) => H.star(p, u(3.2), STEEL.edge, 0.9) + H.star(p, u(1.4), STEEL.spark, 1);

  // ---- the shared guard -------------------------------------------------------------

  /** The bracket's radius under the feet: past the band (r+2) and the brass ring (r+4). */
  const BRACKET = BODY + 5.8;

  /**
   * The shared guard: a steel bracket under the feet at r+5.8, ±0.55 rad
   * round straight down, its ends turned up toward the body. `ally` draws
   * the lighter one each ally in the aura wears. Any part that would enter
   * a neighbour's bar band (`others`) is left out.
   * @param {Pt} c @param {{ ally?: boolean, others?: Pt[] }} [o]
   */
  const bracket = (c, o = {}) => {
    const k = o.ally ? 0.62 : 1;
    /** @type {Pt[]} */
    const arc = [];
    for (let i = 0; i <= 12; i++) arc.push(on(c, u(BRACKET), Math.PI / 2 - 0.55 + (i / 12) * 1.1));
    const ends = [0, 12].map((i) => [
      arc[i],
      add(arc[i], unit(Math.PI / 2 - 0.55 + (i / 12) * 1.1), -u(2.6)),
    ]);
    const pts = [ends[0][1], ...arc, ends[1][1]];
    const others = o.others ?? [];
    if (!clear(pts, u(1.5), others)) return "";
    return (
      `<g opacity="${f(o.ally ? 0.75 : 1)}">` +
      line(pts, STEEL.iron, u(2.4 * k), 1) +
      line(pts, STEEL.steel, u(1.4 * k), 1) +
      line(
        arc.slice(2, 11).map((q) => add(q, [0, -1], u(0.4 * k))),
        STEEL.edge,
        u(0.5 * k),
        1,
      ) +
      `</g>`
    );
  };

  /**
   * The bracket's flare on its bearer's `guardBeat`: A's guard on the
   * bracket's bottom, splinters down; to the facing's side when that would
   * enter a neighbour's bar band. @param {Pt} c @param {Pt} v @param {Pt[]} [others]
   */
  const bracketFlare = (c, v, others = []) => {
    const bodies = [c, ...others];
    const down = on(c, u(BRACKET), Math.PI / 2);
    if (clear(flareBox(down, [0, 1]), 0, bodies)) return flareAt(down, [0, 1]);
    for (const side of [Math.sign(v[0]) || 1, -(Math.sign(v[0]) || 1)]) {
      const a = Math.PI / 2 - side * 0.55;
      const m = on(c, u(BRACKET), a);
      const d = /** @type {Pt} */ ([side, 0]);
      if (clear(flareBox(m, d), 0, bodies)) return flareAt(m, d);
    }
    return "";
  };

  // ---- the answers -----------------------------------------------------------------

  /** H's faint lead-in, drawn in its three fading segments. @param {Pt[]} lead */
  const leadStroke = (lead) => {
    const third = Math.round(lead.length / 3);
    let s = "";
    for (let j = 0; j < 3; j++) {
      const seg = lead.slice(j * third, j === 2 ? lead.length : (j + 1) * third + 1);
      s +=
        line(seg, STEEL.iron, u(2), 0.18 + j * 0.12) + line(seg, STEEL.motion, u(1), 0.3 + j * 0.2);
    }
    return s;
  };

  /**
   * The counter: Gladiator's Defense's hit on the attacker. H's lead-in
   * from the Warrior's hand to the near rim's entry, then a short level
   * thrust stopping on A's bite at 1, the gold hairline along it. No run-out.
   * @param {Pt} c the Warrior @param {Pt} t the attacker
   * @param {{ others?: Pt[], elite?: boolean }} [o]
   */
  const counter = (c, t, o = {}) => {
    const L = slashLine(c, t, { others: o.others });
    const lead = leadIn(c, t, L.entry, o.others);
    const tip = L.at;
    const from = L.entry;
    const d = /** @type {Pt} */ ([L.s, 0]);
    const thrust = /** @type {Pt[]} */ ([
      add(from, [0, -1], u(2)),
      add(tip, d, -u(2.5)),
      tip,
      add(add(tip, d, -u(2.5)), [0, 1], u(0.2)),
      add(from, [0, 1], u(2)),
    ]);
    let s = leadStroke(lead) + skin(thrust);
    s += line([add(from, [0, -1], u(1)), add(tip, d, -u(1.5))], STEEL.edge, u(0.6), 1);
    if (o.elite ?? true)
      s += line([add(from, d, u(1.5)), add(tip, d, -u(3))], STEEL.eliteGold, u(0.55), 1);
    return s + H.bite(t, levelFrom(t, L.s), 1, L.at);
  };

  /**
   * The Ripostes' answer: H's slash and its bite, Deadly Riposte adding H's
   * vein when the hit's `applied` holds `bleeding`.
   * @param {Pt} c @param {Pt} t @param {{ others?: Pt[], vein?: boolean }} [o]
   */
  const riposteOn = (c, t, o = {}) =>
    H.slash(c, t, { others: o.others }) +
    (o.vein ? H.vein(c, t) : "") +
    H.slashBite(c, t, { others: o.others });

  /**
   * The deflection cut: one short kinked cut on a bled foe's near rim,
   * aimed from the Warrior: 8 u in along the aim, then a 4 u glance off to
   * the side with a red lip. Flattened toward level, then stepped to the
   * waist and the knee, until it clears every bar band (`others`, the
   * Warrior's and the foe's own). @param {Pt} c @param {Pt} t
   * @param {{ others?: Pt[] }} [o]
   */
  const deflectCut = (c, t, o = {}) => {
    const bodies = [c, t, ...(o.others ?? [])];
    const raw = H.dir(c, t);
    const sx = Math.sign(raw[0]) || handSide(c, raw);
    for (const flat of [0, 0.5, 0.8, 1]) {
      const dd = H.dir([0, 0], [raw[0] * (1 - flat) + sx * flat, raw[1] * (1 - flat)]);
      for (const dy of [-3, 3, 8]) {
        const rim = /** @type {Pt} */ ([t[0] - dd[0] * u(BODY - 3), t[1] + u(dy) - dd[1] * u(3)]);
        const p0 = add(rim, dd, -u(6));
        const p1 = add(rim, dd, u(2));
        const side = rot(dd, dd[0] >= 0 ? Math.PI / 2 : -Math.PI / 2);
        const p2 = add(add(p1, dd, u(2.4)), side, u(3.2));
        if (!clear([p0, p1, p2], u(1.5), bodies)) continue;
        return (
          line([p0, p1, p2], STEEL.iron, u(2.8), 1) +
          line([p0, p1, p2], STEEL.steel, u(1.5), 1) +
          line([add(p0, dd, u(1)), p1], STEEL.edge, u(0.5), 1) +
          line([p1, p2], STEEL.wound, u(0.8), 1)
        );
      }
    }
    return "";
  };

  /**
   * The spent guard: a one-shot guard broken on its own block, drawn in its
   * break frame, the mark at half and going. @param {string} mark
   */
  const going = (mark, a = 0.5) => `<g opacity="${f(a)}">${mark}</g>`;

  return {
    ...H,
    BAND: RING,
    OUT,
    band: B.band,
    streaks: B.streaks,
    stride: B.stride,
    teeth: B.teeth,
    plate: B.plate,
    bead: B.bead,
    spend: B.spend,
    PLACES,
    BRACKET,
    BAR_BAND,
    ang,
    lineOf,
    bandTest,
    inBand,
    clear,
    skin,
    guardMark,
    guardGlyph,
    flareAt,
    guardFlare,
    handSide,
    pointAt,
    heldPoint,
    pointFlare,
    lit,
    bracket,
    bracketFlare,
    counter,
    riposteOn,
    deflectCut,
    going,
  };
};
