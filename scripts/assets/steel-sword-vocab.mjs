// The Steel sword vocabulary: Swordsmanship board H (#5577, the sword
// bleeds) on top of board G's smash shapes (`steel-smash-vocab.mjs`),
// which sit on F's hammer, E's sweeps, D's axe and A's Steel. A's bite,
// stamp, guard spark, glint and hairline, D's opener and cue stand-ins,
// E's crit mark and bar line, and G's ringing are reused unchanged.
// H adds the one idea the sword brings: the cut that stays open. A sword
// blow is light; its weight is what it leaves on the body. So H adds the
// sword's own stroke and two marks on it, and one way for it to fail:
//
// - the slash: long, thin and level, at chest height, drawn through the
//   near rim and out past the far side to a needle point, tied to the
//   Warrior's hand by a faint lead-in. Board I reuses it for its eleven.
// - the vein (`applied` holds `bleeding`): the slash's line left on the
//   body as a thin red cut that beads and lets two drops fall straight
//   down, handing over to the renderer's Bleeding drop.
// - the hamstring (`applied` holds `crippled`): the slash dropped to the
//   back of the knee, the tendon parted at the far rim, the tip run down to
//   the floor in one short flat scuff.
// - the turned blade (Seeking Blade's `blocked`): the slash stopped at the
//   near rim on A's guard spark and glancing off down and back.
//
// What the marks stay apart from: A's edge is a wide translucent fan round
// the Warrior; D's chop a steep short fan ending in the beard; F's smash a
// thick level run with a hook and a blunt end on a slab. The slash has no
// fan, no hook and no blunt end: it is one thin lit line running out past
// the body. The vein lies along the slash, thin and beaded, where D's
// laceration is three nicks across a chop on a fallen body and D's opener
// one thick cut held open with lit lips; its drops fall down where the
// opener's are thrown on. The hamstring is one low line and one flat scuff
// past the feet, where D's rake is three scores dragged down the body to a
// rimmed ellipse and the renderer's dust is puffs behind moving feet.
//
// The clamp: the slash's blade runs at chest height (or knee height) and
// the lead-in from the hand is held out of every bar band (r+8 up 16 u,
// the bar's width either side), stepping round one to the side, so it
// comes in from the Warrior's side and never from over a head, the
// Warrior due north of the foe included. A run-out that would reach a
// neighbour's band is cut short. The vein stays inside the disc; the
// hamstring and its scuff lie on the floor.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelSmashVocab } from "./steel-smash-vocab.mjs";

/** @typedef {[number, number]} Pt */

export const steelSwordVocab = (/** @type {number} */ S) => {
  const G = steelSmashVocab(S);
  const { u, BODY, STEEL, AXE, SMASH, rot, add, hand } = G;

  // H ships no new hex. The slash is A's steel, edge and iron; the vein is
  // A's wound red over the stain, its beads and drops the renderer's
  // Bleeding coral so the mark hands over to the drop; the scuff is G's
  // dust shade with D's cripple tan along its top.
  const SWORD = {
    vein: STEEL.wound,
    veinShade: STEEL.stain,
    bead: AXE.drop,
    scuff: SMASH.dustShade,
    scuffRim: AXE.dust,
  };

  // A body's bar band, as F's smash and G's dust hold it: from its r+8
  // line up 16 u (the bar and the cast bar), the bar's half width (17 u)
  // either side.
  const BAND = u(16);
  const HALF = u(17);
  const lineOf = (/** @type {Pt} */ b) => b[1] - u(BODY + 8);
  const inBand = (/** @type {Pt} */ p, /** @type {number} */ hw, /** @type {Pt} */ b) =>
    Math.abs(p[0] - b[0]) <= HALF + hw && p[1] - hw < lineOf(b) && p[1] + hw > lineOf(b) - BAND;

  /**
   * Which way the slash runs across the foe: away from the Warrior's side;
   * with the Warrior straight above or below, from its weapon hand's side.
   * @param {Pt} c @param {Pt} t
   */
  const way = (c, t) =>
    Math.abs(t[0] - c[0]) > u(BODY) ? Math.sign(t[0] - c[0]) : Math.sign(t[0] - hand(c, t)[0]) || 1;

  /**
   * The slash's geometry. `low` drops it to the back of the knee (the
   * hamstring), unless the Warrior's own bar band lies across the knee
   * (the Warrior due south at melee range): then it stays at the chest,
   * and `low` in the result says which. `others` are the neighbours
   * whose bands, like the Warrior's own, the run-out must not reach.
   * @param {Pt} c @param {Pt} t
   * @param {{ low?: boolean, others?: Pt[] }} [o]
   */
  const slashLine = (c, t, o = {}) => {
    const s = way(c, t);
    const low = o.low === true && !inBand([t[0], t[1] + u(8)], u(1.5), c);
    const y = low ? t[1] + u(8) : t[1] - u(3);
    const x0 = t[0] - s * u(BODY + 9),
      x1 = t[0] + s * u(BODY + 13);
    const n = 20;
    /** @type {Pt[]} */
    const blade = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      // A shallow downward bow, the blade's arc seen side-on; the leg cut's
      // tip runs down to the floor past the far side.
      let dy = u(1.4) * Math.sin(Math.PI * k);
      if (low && k > 0.72) dy += u(8) * ((k - 0.72) / 0.28) ** 2;
      blade.push([x0 + (x1 - x0) * k, y + dy]);
    }
    // The run-out stops short of the Warrior's own bar band and any
    // neighbour's.
    const bands = [c, ...(o.others ?? [])];
    let last = n;
    for (let i = Math.round(n / 2); i <= n; i++) {
      if (bands.some((b) => inBand(blade[i], u(1.5), b))) {
        last = i - 1;
        break;
      }
    }
    const at = /** @type {Pt} */ ([t[0] - s * u(BODY - 3), y + u(1.4) * Math.sin(Math.PI * 0.27)]);
    return { s, y, low, blade: blade.slice(0, last + 1), at, entry: blade[0] };
  };

  /**
   * The lead-in: the blade's travel from the Warrior's hand to where the
   * slash starts, a faint thin line arriving level. Held out of every bar
   * band, pushed to the band's side and smoothed, so it never crosses an
   * r+8 line over the Warrior or the foe. @param {Pt} c @param {Pt} t @param {Pt} entry
   */
  const leadIn = (c, t, entry, /** @type {Pt[]} */ others = []) => {
    const s = way(c, t);
    const h = hand(c, t);
    const ctrl = /** @type {Pt} */ ([entry[0] - s * u(12), entry[1]]);
    const bodies = [c, t, ...others];
    const hw = u(1.5);
    const hold = (/** @type {Pt} */ p) => {
      let x = p[0];
      for (const b of bodies) {
        if (inBand([x, p[1]], hw, b)) {
          const out = Math.sign(x - b[0]) || -s;
          x = b[0] + out * (HALF + hw + u(3.5));
        }
      }
      return /** @type {Pt} */ ([x, p[1]]);
    };
    const n = 14;
    /** @type {Pt[]} */
    const raw = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n,
        q = 1 - k;
      raw.push([
        q * q * h[0] + 2 * q * k * ctrl[0] + k * k * entry[0],
        q * q * h[1] + 2 * q * k * ctrl[1] + k * k * entry[1],
      ]);
    }
    const held = raw.map(hold);
    const smooth = held.map((p, i) =>
      i === 0 || i === n
        ? p
        : /** @type {Pt} */ ([
            (held[i - 1][0] + 2 * p[0] + held[i + 1][0]) / 4,
            (held[i - 1][1] + 2 * p[1] + held[i + 1][1]) / 4,
          ]),
    );
    return smooth.map(hold);
  };

  /** A tapered blade stroke along `pts`: thin at the heel, widest at `peak`, a needle at the end. */
  const blade = (/** @type {Pt[]} */ pts, wMax = u(2.8), peak = 0.3, elite = false) => {
    const m = pts.length - 1;
    const normal = (/** @type {number} */ i) => {
      const a = pts[Math.max(i - 1, 0)],
        b = pts[Math.min(i + 1, m)];
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        d = Math.hypot(dx, dy) || 1;
      return /** @type {Pt} */ ([dy / d, -dx / d]); // points up for a left-to-right line
    };
    const width = (/** @type {number} */ i) => {
      const k = i / m;
      return k < peak ? wMax * (0.3 + 0.7 * (k / peak)) : wMax * ((1 - k) / (1 - peak)) ** 0.85;
    };
    const up = pts.map((_, i) => {
      const nv = normal(i);
      return nv[1] > 0 ? /** @type {Pt} */ ([-nv[0], -nv[1]]) : nv;
    });
    const top = pts.map((p, i) => add(p, up[i], width(i) / 2));
    const bot = pts.map((p, i) => add(p, up[i], -width(i) / 2));
    const lit = top.slice(Math.round(m * 0.08), Math.round(m * 0.88));
    const hair = pts
      .map((p, i) => add(p, up[i], width(i) * 0.05))
      .slice(Math.round(m * 0.12), Math.round(m * 0.8));
    return (
      poly(
        [...top, ...bot.slice().reverse()],
        STEEL.steel,
        1,
        `stroke="${STEEL.iron}" stroke-width="${f(u(0.8))}" stroke-linejoin="round"`,
      ) +
      line(lit, STEEL.edge, u(0.8), 1) +
      (elite ? line(hair, STEEL.eliteGold, u(0.6), 1) : "")
    );
  };

  /**
   * The slash: the sword's stroke, drawn once. The faint lead-in from the
   * hand, then the blade: one long thin lit stroke, level at chest height,
   * through the near rim and out past the far side to a needle point. No
   * fan, no hook, no blunt end. `low` is the leg cut, `elite` A's gold
   * hairline, `lead: false` the blade alone (a panel with no Warrior). The
   * bite and the stamp are A's, drawn by `slashOn`. @param {Pt} c @param {Pt} t
   * @param {{ low?: boolean, elite?: boolean, lead?: boolean, others?: Pt[] }} [o]
   */
  const slash = (c, t, o = {}) => {
    const L = slashLine(c, t, o);
    const lead = leadIn(c, t, L.entry, o.others);
    const third = Math.round(lead.length / 3);
    let s = "";
    for (let j = 0; j < 3 && o.lead !== false; j++) {
      const seg = lead.slice(j * third, j === 2 ? lead.length : (j + 1) * third + 1);
      s +=
        line(seg, STEEL.iron, u(2), 0.18 + j * 0.12) + line(seg, STEEL.motion, u(1), 0.3 + j * 0.2);
    }
    return s + blade(L.blade, u(3.2), 0.3, o.elite);
  };

  /** A far-off point on the level line through `p`, on the Warrior's side: aims A's and D's chest-bound marks along the slash. @param {Pt} p @param {number} s */
  const levelFrom = (p, s) => /** @type {Pt} */ ([p[0] - s * u(400), p[1]]);

  /**
   * The slash's bite: A's bite at 0.8 on the near rim, on the slash's line
   * and pointing along it, over the renderer's gold star.
   * @param {Pt} c @param {Pt} t
   */
  const slashBite = (c, t, o = {}) => {
    const L = slashLine(c, t, o);
    return G.bite(t, levelFrom(t, L.s), 0.8, L.at);
  };

  /**
   * The vein: the Bleeding going on (`applied` holds `bleeding`). The
   * slash's line left on the body from the near rim to just past the
   * centre, a thin red cut over the stain's dark line, three coral beads on
   * it, and two drops letting go from the beads and falling straight down,
   * the renderer's Bleeding drop to follow. Inside the disc, gone within
   * the impact. @param {Pt} c @param {Pt} t
   * @param {{ low?: boolean }} [o]
   */
  const vein = (c, t, o = {}) => {
    const { s, y, low } = slashLine(c, t, o);
    const x0 = t[0] - s * u(BODY - 1.5),
      x1 = t[0] + s * u(2);
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const k = i / 8;
      const x = x0 + (x1 - x0) * k;
      // The blade's bow, sampled where the vein lies (k 0.02 to 0.44 of the slash).
      const kk = 0.02 + 0.42 * k;
      pts.push([x, y + u(1.4) * Math.sin(Math.PI * kk)]);
    }
    let svg =
      line(pts, SWORD.veinShade, u(2.4), 0.95) +
      line(pts, SWORD.vein, u(1.1), 1) +
      line(
        pts.slice(1, 7).map((p) => add(p, [0, -1], u(0.9))),
        STEEL.edge,
        u(0.4),
        0.6,
      );
    const fall = low ? 0.55 : 1;
    [0.2, 0.5, 0.8].forEach((k, i) => {
      const b = pts[Math.round(k * 8)];
      svg += disc(b[0], b[1], u(1), SWORD.bead, 1);
      if (i > 0) {
        const d1 = add(b, [0, 1], u(2.6 + i * 1.6) * fall);
        svg += line([add(b, [0, 1], u(0.8)), add(d1, [0, -1], u(0.6))], SWORD.vein, u(0.5), 0.7);
        svg += disc(d1[0], d1[1], u(1.05 - i * 0.15), SWORD.bead, 0.95);
      }
    });
    return svg;
  };

  /**
   * The hamstring: the Crippled going on (`applied` holds `crippled`).
   * Drawn on the low slash: at the back of the knee (the far rim) the
   * tendon parted, two short lit ends pried apart across the line; past
   * the far side the tip's run lands in one short flat scuff on the floor,
   * dark with a tan top edge. Nothing above the knee, nothing behind the
   * feet: the renderer's dust is its own. @param {Pt} c @param {Pt} t
   */
  const hamstring = (c, t) => {
    const { s, y, low } = slashLine(c, t, { low: true });
    const kx = t[0] + s * u(BODY - 4);
    const ky = y + u(1.4) * Math.sin(Math.PI * 0.75);
    const ends = /** @type {Array<[Pt, Pt]>} */ ([
      [
        [kx, ky - u(4.2)],
        [kx + s * u(1.8), ky - u(1.1)],
      ],
      [
        [kx, ky + u(4.2)],
        [kx + s * u(1.8), ky + u(1.1)],
      ],
    ]);
    let svg = "";
    for (const e of ends) svg += line(e, STEEL.iron, u(2.4), 1) + line(e, STEEL.edge, u(1.1), 1);
    // The scuff: a flat lens on the floor where the leg cut's tip came down;
    // none when the cut stayed at the chest, its floor under the Warrior's
    // own band.
    if (!low) return svg;
    const cx = t[0] + s * u(BODY + 12),
      cy = t[1] + u(BODY + 2.5);
    const half = u(8),
      h = u(1.8);
    /** @type {Pt[]} */
    const top = [],
      bot = [];
    for (let i = 0; i <= 10; i++) {
      const k = i / 10;
      const x = cx + s * (k * 2 - 1) * half;
      const w = Math.sin(Math.PI * k) * (0.6 + 0.4 * (1 - k));
      top.push([x, cy - h * w]);
      bot.push([x, cy + h * w * 0.8]);
    }
    svg += poly([...top, ...bot.slice().reverse()], SWORD.scuff, 1);
    svg += line(top.slice(1, 9), SWORD.scuffRim, u(1.1), 1);
    return svg;
  };

  /**
   * The turned blade: Seeking Blade on `blocked`. The slash stops on the
   * near rim at A's guard spark (its six points and three splinters, set
   * level at chest height so it stays far under the foe's r+8) and glances
   * off down and back toward the Warrior's side, short, thinning out. The
   * vein is drawn by the caller when `applied` holds `bleeding`.
   * @param {Pt} c @param {Pt} t
   */
  const turned = (c, t, o = {}) => {
    const L = slashLine(c, t, o);
    const lead = leadIn(c, t, L.entry, /** @type {{ others?: Pt[] }} */ (o).others);
    const sparkX = t[0] - L.s * u(BODY + 6);
    const stopAt = L.blade.findIndex((p) => L.s * (p[0] - sparkX) >= 0);
    const part = L.blade.slice(0, Math.max(2, stopAt + 1));
    const hit = part[part.length - 1];
    const off = rot(/** @type {Pt} */ ([-L.s, 0]), -L.s * 1.15);
    /** @type {Pt[]} */
    const glance = [];
    for (let i = 0; i <= 7; i++) glance.push(add(add(hit, off, u(2) * i), [0, 1], u(0.12) * i * i));
    const third = Math.round(lead.length / 3);
    let s = "";
    for (let j = 0; j < 3; j++) {
      const seg = lead.slice(j * third, j === 2 ? lead.length : (j + 1) * third + 1);
      s +=
        line(seg, STEEL.iron, u(2), 0.18 + j * 0.12) + line(seg, STEEL.motion, u(1), 0.3 + j * 0.2);
    }
    // The stopped blade: thick to the guard, then the glance, thinning.
    s += blade([...part, ...glance.slice(1)], u(3.2), 0.5);
    const chestLine = /** @type {Pt} */ ([t[0], L.y]);
    return s + G.guard(chestLine, levelFrom(chestLine, L.s));
  };

  /**
   * The cuts on the slash's line: D's opener (Gash's Deep Wound) laid along
   * the level line where the vein lies, E's crit mark at the slash's bite,
   * and G's ringing thrown off the bite forward and a little up, each the
   * earlier board's own shape, only aimed. @param {Pt} c @param {Pt} t
   * @param {{ low?: boolean }} [o]
   */
  const openerOn = (c, t, o = {}) => {
    // D's opener sits on its chest point, 11 u in from the rim toward the
    // Warrior; moved 7 u along the line, its middle lies on the vein's, 4 u
    // inside the near rim, its thrown drops still inside the disc.
    const L = slashLine(c, t, o);
    const p = /** @type {Pt} */ ([t[0] + L.s * u(7), L.y + u(3)]);
    return G.opener(p, levelFrom(p, L.s));
  };
  /** E's crit mark at the slash's bite. @param {Pt} c @param {Pt} t @param {{ low?: boolean }} [o] */
  const critOn = (c, t, o = {}) => {
    const L = slashLine(c, t, o);
    return G.crit(t, levelFrom(L.at, L.s), 1, L.at);
  };
  /** G's ringing off the slash's bite. @param {Pt} c @param {Pt} t @param {{ low?: boolean }} [o] */
  const ringingOn = (c, t, o = {}) => {
    const L = slashLine(c, t, o);
    const d = /** @type {Pt} */ ([L.s * Math.cos(0.45), -Math.sin(0.45)]);
    return G.ringing(t, add(t, d, -u(400)), L.at);
  };

  return {
    ...G,
    SWORD,
    way,
    slashLine,
    leadIn,
    slash,
    slashBite,
    levelFrom,
    vein,
    hamstring,
    turned,
    openerOn,
    critOn,
    ringingOn,
  };
};
