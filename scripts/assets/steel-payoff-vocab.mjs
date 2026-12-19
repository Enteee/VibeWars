// The Steel payoffs vocabulary: Ranger slice of #5273, Marksmanship and
// Expertise board D, the nine single-strike bow shots whose arrow is plain
// in flight and pays off on the land, or on the Ranger's own bar, only
// when the frame says it did: Determined Shot, Keen Arrow, Prepared Shot,
// Sloth Hunter's Shot, Marauder's Shot, Body Shot, Oath Shot, Zojun's Shot
// and Point Blank Shot. It stacks on board C's `steel-volley-vocab.mjs`,
// which stacks on board A's `steel-arrow-vocab.mjs` (the point, the smear,
// the strike, the push). Everything here is a shape in SVG at `S` px per
// game unit; the study script lays them out.
//
// What the nine add, and where it sits:
// - the land, named: every one of the nine lands as board A's strike (the
//   gold star, four sparks back along the flight, the shaft standing) with
//   one constant per skill, never a number, so the skill reads on the land
//   even when its payoff did not fire: the WEIGHT (six sparks, the shaft
//   driven in: Marauder's), the CLOSE (the sparks slapped wide: Zojun's and
//   Point Blank, one factory), the DRIVE (the shaft driven in to the vanes:
//   Determined), the SQUARE (the sparks in a tight cone: Body Shot), the
//   SHADE (an iron crescent cupping the sparks: Sloth Hunter's) and the
//   OATH (a gold-cored band on the standing shaft: Oath Shot);
// - the keen edge: Keen Arrow's point is a glint, not a star, and on a
//   critical (`damage.critical`, real on the wire) the land carries the
//   GLINT, a long edge-white flash along the shaft's line through the entry;
// - the return: Prepared Shot's and Body Shot's Energy, when `energy` is on
//   the frame: a blue star at the bow's grip and two motes drawn in along
//   the shot's line, board A's drain reversed, at the Ranger's end;
// - nothing in the air: the flight is board A's smear at the bow's speed.
import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelVolleyVocab } from "./steel-volley-vocab.mjs";

/** @typedef {[number, number]} Pt */

/**
 * @param {number} S px per game unit
 */
export const steelPayoffVocab = (S) => {
  const V = steelVolleyVocab(S);
  const { u, BODY, STEEL, ARROW, dir, rot, add, on, ang, grip, nockGeom, point, entryOf } = V;

  /** The renderer's elite sigil colour (elite-moments.ts ELITE_GOLD). */
  const SIGIL = "#d4a72c";

  // ---- the shaft, standing or driven -----------------------------------------------

  /**
   * The shaft left standing in the body: the arrow's rear `len` u out of the
   * entry along the flight, vanes on. Board A's `stuck` at 18 u; the drive
   * and the weight show 10 u, the arrow in to the vanes. @param {Pt} e @param {Pt} d
   */
  const standing = (e, d, len = 18) => {
    const side = rot(d, Math.PI / 2);
    const tail = add(e, d, -u(len));
    let s =
      line([tail, e], STEEL.iron, u(3), 1) +
      line([tail, e], ARROW.shaft, u(1.6), 1) +
      line(
        [add(tail, side, -u(0.35)), add(add(e, d, -u(3)), side, -u(0.35))],
        ARROW.shaftLit,
        u(0.45),
        0.9,
      );
    for (const sg of [-1, 1]) {
      const a = add(tail, d, u(1));
      const b = add(tail, d, u(6.5));
      s += poly(
        [a, add(a, side, sg * u(2.6)), add(b, side, sg * u(1.1)), b],
        ARROW.fletch,
        0.95,
        `stroke="${ARROW.fletchDark}" stroke-width="${f(u(0.5))}"`,
      );
    }
    return s;
  };

  // ---- the land, named -----------------------------------------------------------

  /**
   * Board A's land with its knobs out: the renderer's gold star, `sparks`
   * lit sparks thrown back along the flight `spread` rad apart and `reach`
   * times board A's length, the iron dot at the entry, and the shaft
   * standing `shaft` u. `sparks` 4, `spread` 0.55, `reach` 1 and `shaft` 18
   * is board A's strike exactly. @param {Pt} t @param {Pt} c
   * @param {{ sparks?: number, spread?: number, reach?: number, shaft?: number, k?: number, before?: string }} [o]
   */
  const land = (t, c, o = {}) => {
    const k = o.k ?? 1;
    const n = o.sparks ?? 4;
    const spread = o.spread ?? 0.55;
    const reach = o.reach ?? 1;
    const d = dir(c, t);
    const e = entryOf(t, c);
    let s = V.star(e, u(4.5) * k, STEEL.gold, 0.9);
    s += o.before ?? "";
    for (let i = 0; i < n; i++) {
      const a = ang(d) + Math.PI + (i - (n - 1) / 2) * spread;
      const p0 = on(e, u(2.5), a);
      const p1 = on(e, u(7 + (i % 2) * 2.5) * k * reach, a);
      s += line([p0, p1], STEEL.iron, u(2.2), 0.95) + line([p0, p1], STEEL.edge, u(1), 1);
    }
    s += standing(e, d, o.shaft ?? 18);
    s += disc(e[0], e[1], u(1.3) * k, STEEL.ironDark, 1);
    return s;
  };

  /** The weight: Marauder's Shot's land, six sparks a third longer and the shaft driven in to the vanes. @param {Pt} t @param {Pt} c */
  const weight = (t, c) => land(t, c, { sparks: 6, spread: 0.42, reach: 1.3, shaft: 10 });

  /** The close: Zojun's and Point Blank Shot's land, the four sparks slapped wide, the shaft standing. @param {Pt} t @param {Pt} c */
  const close = (t, c) => land(t, c, { spread: 0.95, reach: 1.15 });

  /** The drive: Determined Shot's land, board A's sparks and the shaft driven in to the vanes. @param {Pt} t @param {Pt} c */
  const drive = (t, c) => land(t, c, { shaft: 10 });

  /** The square: Body Shot's land, the four sparks in a tight cone straight back, a quarter longer. @param {Pt} t @param {Pt} c */
  const square = (t, c) => land(t, c, { spread: 0.3, reach: 1.25 });

  /**
   * The shade: Sloth Hunter's Shot's land, board A's strike with an iron
   * crescent cupping the sparks from the side the arrow came, 8 u from the
   * entry, the hunter's shadow on the foe. It claims nothing: the catalog's
   * condition is not on the frame. @param {Pt} t @param {Pt} c
   */
  const shade = (t, c) => {
    const d = dir(c, t);
    const e = entryOf(t, c);
    const back = ang(d) + Math.PI;
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i <= 10; i++) pts.push(on(e, u(8.5), back - 1.05 + (2.1 * i) / 10));
    const crescent = line(pts, STEEL.ironDark, u(2.6), 0.95) + line(pts, STEEL.steel, u(0.7), 0.7);
    return land(t, c, { before: crescent });
  };

  /**
   * The oath: Oath Shot's land, board A's strike with a band on the standing
   * shaft 9 u out of the entry, clear of the sparks, iron with the elite's
   * gold core: the vow on the arrow. The recharge it pays is the bar's. @param {Pt} t @param {Pt} c
   */
  const oath = (t, c) => {
    const d = dir(c, t);
    const e = entryOf(t, c);
    const side = rot(d, Math.PI / 2);
    const at = add(e, d, -u(9));
    return (
      land(t, c) +
      line([add(at, side, -u(3.2)), add(at, side, u(3.2))], STEEL.ironDark, u(3.2), 1) +
      line([add(at, side, -u(2.8)), add(at, side, u(2.8))], STEEL.eliteGold, u(1.4), 1)
    );
  };

  // ---- the keen edge -------------------------------------------------------------

  /**
   * Keen Arrow's point: board A's point with the star swapped for a glint,
   * a long edge-white flash along the arrow and a short one across it, the
   * same reach as the star (2.8 u). `draw` and `k` as `point`. @param {Pt} c @param {Pt} t
   */
  const keenPoint = (c, t, draw = 1, k = 1) => {
    const { d, side, tip } = nockGeom(c, t, draw);
    let s = point(c, t, draw, 0);
    if (k <= 0) return s;
    s += line([add(tip, d, -u(3.2) * k), add(tip, d, u(3.2) * k)], STEEL.edge, u(1.1), 0.95);
    s += line([add(tip, side, -u(1.3) * k), add(tip, side, u(1.3) * k)], STEEL.edge, u(0.8), 0.9);
    return s;
  };

  /**
   * The glint: Keen Arrow's critical on the land, a long edge-white flash
   * along the shaft's line, 9 u out of the entry over the shaft and 7 u into
   * the body, with a short cross at the entry, over board A's strike. The
   * renderer's doubled star and its "!" float are under it. @param {Pt} t @param {Pt} c
   */
  const glint = (t, c, k = 1) => {
    const d = dir(c, t);
    const e = entryOf(t, c);
    const side = rot(d, Math.PI / 2);
    return (
      line([add(e, d, -u(9) * k), add(e, d, u(7) * k)], STEEL.edge, u(1.6), 0.95) +
      line([add(e, d, -u(9) * k), add(e, d, u(7) * k)], "#ffffff", u(0.6), 0.9) +
      line([add(e, side, -u(3.2) * k), add(e, side, u(3.2) * k)], STEEL.edge, u(1.1), 0.9)
    );
  };

  // ---- the return ----------------------------------------------------------------

  /**
   * The return: Energy come back to the Ranger on the land (Prepared Shot
   * under a preparation, Body Shot on a cracked foe): a blue four-point star
   * at the bow's grip and two blue motes on the shot's line ahead of it,
   * drawn in toward the hand, the nearer the brighter. Board A's drain, the
   * other way round and at the other end. `k` 0..1 draws the motes in.
   * @param {Pt} c @param {Pt} t
   */
  const returned = (c, t, k = 1) => {
    const g = grip(c, t);
    const d = dir(c, t);
    const m1 = add(g, d, u(6 + 6 * (1 - k)));
    const m2 = add(g, d, u(12 + 8 * (1 - k)));
    return (
      V.star(g, u(3.6), STEEL.energy, 0.95) +
      disc(m1[0], m1[1], u(1.7), STEEL.energy, 0.9) +
      disc(m2[0], m2[1], u(1.3), STEEL.energy, 0.55)
    );
  };

  // ---- the renderer's cues, for context ----------------------------------------------

  /**
   * The renderer's elite sigil (elite-moments.ts): a thin gold ring under the
   * caster, grown to `reach` body radii, four diamonds at its quarters. Drawn
   * only to say where an elite's tell already is. @param {Pt} c
   */
  const sigil = (c, reach = 1.2, a = 0.7) => {
    const r = u(BODY) * reach;
    let s = `<ellipse cx="${f(c[0])}" cy="${f(c[1] + u(BODY) * 0.45)}" rx="${f(r)}" ry="${f(r * 0.42)}" fill="none" stroke="${SIGIL}" stroke-width="${f(Math.max(1, u(1)))}" stroke-opacity="${f(a)}"/>`;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const p = /** @type {Pt} */ ([c[0] + dx * r, c[1] + u(BODY) * 0.45 + dy * r * 0.42]);
      s += poly(
        [
          add(p, [0, -1], u(1.6)),
          add(p, [1, 0], u(1.6)),
          add(p, [0, 1], u(1.6)),
          add(p, [-1, 0], u(1.6)),
        ],
        SIGIL,
        a,
      );
    }
    return s;
  };

  return {
    ...V,
    SIGIL,
    standing,
    land,
    weight,
    close,
    drive,
    square,
    shade,
    oath,
    keenPoint,
    glint,
    returned,
    sigil,
  };
};
