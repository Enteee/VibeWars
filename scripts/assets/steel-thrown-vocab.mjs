// Vocabulary for board F of #5273: the Assassin's Deadly Arts, the thrown
// daggers and the palms (#5953). It stacks on board D's `steelCritVocab`
// (and through it on C, B and A: the thrust, the opening and the answer,
// the dual, the palm) and takes the Paragon's javelin and the Ranger's
// arrow from `steelThrowVocab` only to read apart from them. Nothing it
// borrows is redrawn. It adds:
//
// - the thrown blade: A's 9 u dagger point-first in the air, the shadow
//   accent as its smear (charcoal, A's edge rim, no gold spine) and A's
//   squashed shadow on the floor under it; three in a fan for Dancing
//   Daggers, each on its own lane by the shot's seed;
// - the stick: the blade standing out of the foe where it landed, a third
//   buried, for the hit's 300 ms; at the chest for a hit, at the foot line
//   when the landing crippled, laid level at the brow when it interrupted;
// - the palm's cases over D's open hand: on A's notch (Iron Palm), on A's
//   latch (Mantis Touch), closed to a grasp with nothing under it (Expunge
//   Enchantments), and the shove behind it when the palm knocked down;
// - the drop: the steal's wound-red bead under the dual's star (Vampiric
//   Assault);
// - the impale: the blade driven straight down into the dual's landing,
//   the dual's two shadows redrawn faint under it as the mark it reads;
// - the asp: a charcoal coil rising out of A's notch and round the foe's
//   near rim, with a steel head, for Entangling Asp.
//
// Palette: A's STEEL and SHADOW, E's wound red for the drop. No earth
// tones: the earth damage shows in the renderer's float alone.
import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelCritVocab } from "./steel-crit-vocab.mjs";
import { steelThrowVocab } from "./steel-throw-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {"chest" | "low" | "across"} Stick */

/**
 * @param {number} S px per unit
 */
export function steelThrownVocab(S) {
  const D = steelCritVocab(S);
  const T = steelThrowVocab(S);
  const { u, BODY, STEEL, SHADOW, BLADE, dir, rot, add, dist, hand, chest, landing, inBand } = D;

  // ---- numbers ------------------------------------------------------------------------------

  /** The smear behind a thrown blade, u: half the javelin's 30, the blade is a third the length. */
  const SMEAR = 14;
  /** The fan of three: each lane this far off the line, u, and turned this much, rad. */
  const LANE = 2.4;
  const LANE_TURN = 0.16;
  /** How much of the blade is in the foe when it sticks, u. */
  const BURIED = 3;
  /** The stick's life and fade: the strike's 300 ms, as A's notch. */
  const STICK_MS = 300;
  /** The drop under the dual's star, u. */
  const DROP = 2.4;
  /** The asp: its coil's length along the rim, rad, and its body width, u. */
  const ASP_COIL = 1.7;
  const ASP_W = 1.6;

  // ---- the blade, anywhere ------------------------------------------------------------------

  /**
   * A's dagger with its tip at `tip` pointing along `d`: iron 3 u, steel
   * 1.7 u, the edge line along the back, the 4.4 u guard. `a` is its
   * opacity, `elite` lays the gold hairline (none of F's nine is elite).
   * @param {Pt} tip @param {Pt} d @param {{ a?: number, elite?: boolean, len?: number }} [o]
   */
  const blade = (tip, d, o = {}) => {
    const a = o.a ?? 1;
    const len = o.len ?? BLADE;
    const side = rot(d, Math.PI / 2);
    const hilt = add(tip, d, -u(len));
    const guard = add(hilt, d, u(1.4));
    return (
      line([hilt, tip], STEEL.iron, u(3), a) +
      line([hilt, tip], STEEL.steel, u(1.7), a) +
      line(
        [add(add(hilt, d, u(1)), side, -u(0.45)), add(add(tip, d, -u(0.8)), side, -u(0.3))],
        o.elite ? STEEL.gold : STEEL.edge,
        u(0.55),
        a,
      ) +
      line([add(guard, side, u(2.2)), add(guard, side, -u(2.2))], STEEL.iron, u(1.2), a) +
      line([add(guard, side, u(1.8)), add(guard, side, -u(1.8))], STEEL.edge, u(0.5), a * 0.9)
    );
  };

  // ---- the flight ---------------------------------------------------------------------------

  /** Where a thrown blade starts (A's hand) and enters (A's chest point). @param {Pt} c @param {Pt} t */
  const throwFrom = (c, t) => hand(c, t);
  /** @param {Pt} t @param {Pt} c */
  const entryOf = (t, c) => chest(t, c);
  /** The point `k` of the way along the flight. @param {Pt} c @param {Pt} t @param {number} k */
  const flightAt = (c, t, k) => {
    const a = throwFrom(c, t);
    const b = entryOf(t, c);
    return /** @type {Pt} */ ([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
  };

  /**
   * The shadow accent as the smear: a charcoal taper from the hilt back
   * `len` u, A's edge as its rim, no gold. Cut short where it would enter a
   * body's bar band, as the javelin's is. @param {Pt} tip @param {Pt} d
   * @param {{ len?: number, bodies?: Pt[], a?: number }} [o]
   */
  const smear = (tip, d, o = {}) => {
    const bodies = o.bodies ?? [];
    const hilt = add(tip, d, -u(BLADE));
    let len = u(o.len ?? SMEAR);
    for (let k = 0; k <= 20; k++) {
      const q = add(hilt, d, -(len * k) / 20);
      if (bodies.some((b) => inBand(q, b, u(0.8)))) {
        len = (len * Math.max(0, k - 1)) / 20;
        break;
      }
    }
    if (len < u(2)) return "";
    const side = rot(d, Math.PI / 2);
    const back = add(hilt, d, -len);
    const w = u(1.6);
    return poly(
      [add(hilt, side, w), back, add(hilt, side, -w)],
      SHADOW.cast,
      0.9 * (o.a ?? 1),
      `stroke="${SHADOW.rim}" stroke-width="${f(u(0.45))}" stroke-opacity="${f(0.8 * (o.a ?? 1))}" stroke-linejoin="round"`,
    );
  };

  /**
   * A's squashed shadow on the floor under a flying blade: the blade's line
   * dropped 2.8 u down the screen at half height. @param {Pt} tip @param {Pt} d
   */
  const flightShadow = (tip, d, a = 0.85) => {
    const flat = (/** @type {Pt} */ p) =>
      /** @type {Pt} */ ([p[0], tip[1] + (p[1] - tip[1]) * 0.5 + u(2.8)]);
    const sTip = flat(tip);
    const sHilt = flat(add(tip, d, -u(BLADE + 4)));
    const sd = dir(sTip, sHilt);
    const ss = rot(sd, Math.PI / 2);
    return poly(
      [sTip, add(sHilt, ss, u(1.4)), add(sHilt, ss, -u(1.4))],
      SHADOW.cast,
      0.9 * a,
      `stroke="${SHADOW.rim}" stroke-width="${f(u(0.45))}" stroke-opacity="${f(0.8 * a)}" stroke-linejoin="round"`,
    );
  };

  /**
   * Where the blade of lane `lane` is at `k` of a flight `c` to `t`: the
   * line's point pushed `LANE` u to the side per lane, and the heading
   * turned `LANE_TURN` per lane. Lane 0 is the line itself. The three of
   * Dancing Daggers launch in one tick on one line and would draw as one;
   * the lane, from the shot's `seed` mod 3, is what makes three.
   * @param {Pt} c @param {Pt} t @param {number} k @param {number} lane
   */
  const laneAt = (c, t, k, lane) => {
    const d0 = dir(throwFrom(c, t), entryOf(t, c));
    const side = rot(d0, Math.PI / 2);
    const fan = Math.sin(Math.PI * Math.min(1, k)); // together at the hand, apart mid-flight, together at the entry
    const p = add(flightAt(c, t, k), side, u(LANE) * lane * fan);
    const d = rot(d0, LANE_TURN * lane * fan);
    return { p, d };
  };

  /**
   * A thrown blade in the air at `k` of its flight, on `lane` (-1, 0, 1):
   * the floor shadow, the smear, the blade. `bodies` cut the smear at bands.
   * @param {Pt} c @param {Pt} t @param {number} k
   * @param {{ lane?: number, bodies?: Pt[], a?: number, noShadow?: boolean, noSmear?: boolean }} [o]
   */
  const thrown = (c, t, k, o = {}) => {
    const { p, d } = laneAt(c, t, k, o.lane ?? 0);
    const a = o.a ?? 1;
    return (
      (o.noShadow ? "" : flightShadow(p, d, a)) +
      (o.noSmear ? "" : smear(p, d, { bodies: o.bodies, a })) +
      blade(p, d, { a })
    );
  };
  /** The three of Dancing Daggers at `k`, lanes -1, 0 and 1. @param {Pt} c @param {Pt} t @param {number} k */
  const fan = (
    /** @type {Pt} */ c,
    /** @type {Pt} */ t,
    /** @type {number} */ k,
    /** @type {{ bodies?: Pt[], a?: number, noShadow?: boolean, noSmear?: boolean }} */ o = {},
  ) => [-1, 1, 0].map((lane) => thrown(c, t, k, { ...o, lane })).join("");

  // ---- the stick ----------------------------------------------------------------------------

  /**
   * Where a stick stands on the foe at `t` hit from `c`: at A's landing
   * (the chest point, turned clear of bands) for a hit; at the foot line,
   * r-2 down, when the landing crippled; laid level at the brow, r-4 up,
   * when it interrupted. Returns the tip (the point in the foe) and the
   * direction the blade points, into the foe.
   * @param {Pt} t @param {Pt} c @param {Stick} where @param {Pt[]} [others]
   * @returns {{ tip: Pt, d: Pt, clear: boolean }}
   */
  const stickPlace = (t, c, where = "chest", others = []) => {
    const L = landing(t, c, "main", others);
    const toward = dir(c, t);
    if (where === "chest") return { tip: add(L.p, toward, u(BURIED)), d: toward, clear: L.clear };
    if (where === "low") {
      const foot = /** @type {Pt} */ ([t[0] + toward[0] * u(BODY - 6), t[1] + u(BODY - 2)]);
      const d = dir(add(foot, toward, -u(8)), foot);
      return { tip: add(foot, d, u(BURIED * 0.6)), d, clear: true };
    }
    const sideOf = c[0] <= t[0] ? 1 : -1;
    const brow = /** @type {Pt} */ ([t[0] - sideOf * u(BODY - 7), t[1] - u(BODY - 4)]);
    const d = /** @type {Pt} */ ([sideOf, 0]);
    return { tip: add(brow, d, u(BURIED)), d, clear: !others.some((b) => inBand(brow, b, u(2))) };
  };

  /**
   * The stick: the blade standing out of the foe where it went in, a third
   * buried, for the hit's 300 ms. `k` 0..1 is that life, the smear's last
   * breath fading over the first third. `lane` offsets it as the flight's
   * lane did, so three landing together are three. @param {Pt} t @param {Pt} c
   * @param {{ where?: Stick, k?: number, lane?: number, others?: Pt[], a?: number }} [o]
   */
  const stick = (t, c, o = {}) => {
    const P = stickPlace(t, c, o.where ?? "chest", o.others);
    if (!P.clear) return "";
    const k = o.k ?? 0.5;
    const a = (o.a ?? 1) * (k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1);
    const side = rot(P.d, Math.PI / 2);
    const tip = add(
      add(P.tip, side, u(LANE * 0.8) * (o.lane ?? 0)),
      P.d,
      -u(1.2) * Math.abs(o.lane ?? 0),
    );
    const d = rot(P.d, LANE_TURN * 0.8 * (o.lane ?? 0));
    const breath = k < 0.33 ? smear(tip, d, { len: SMEAR * 0.5, a: a * (1 - k / 0.33) }) : "";
    return breath + blade(tip, d, { a });
  };

  // ---- the palms ----------------------------------------------------------------------------

  /**
   * The shove behind a palm that knocked down: two short charcoal strokes
   * from the caster's side into the hand, the shadow accent as motion.
   * @param {Pt} p the palm's centre @param {Pt} c the caster
   */
  const shove = (p, c, a = 1) => {
    const d = dir(c, p);
    const side = rot(d, Math.PI / 2);
    let s = "";
    for (const off of [2.2, -2.2]) {
      const to = add(add(p, side, u(off)), d, -u(3.4));
      s +=
        line([add(to, d, -u(7)), to], SHADOW.cast, u(1.8), 0.85 * a) +
        line([add(to, d, -u(7)), to], SHADOW.rim, u(0.45), 0.6 * a);
    }
    return s;
  };

  /**
   * A palm's land: D's hand over the mark its skill placed, or over
   * nothing. `mark` is "lead" (A's notch under it), "off-hand" (A's latch)
   * or "none"; `open` 1 is the flat hand, 0.15 the grasp of a hand that
   * takes; `knocked` adds the shove. @param {Pt} c @param {Pt} t
   * @param {{ mark?: "lead" | "off-hand" | "none", open?: number, knocked?: boolean, others?: Pt[], k?: number, a?: number }} [o]
   */
  const palmLand = (c, t, o = {}) => {
    const others = o.others ?? [];
    const L = landing(t, c, "main", others);
    if (!L.clear) return "";
    const a = o.a ?? 1;
    const mark = o.mark ?? "none";
    const under =
      mark === "lead"
        ? D.opening(t, c, { others, land: L })
        : mark === "off-hand"
          ? D.answer(t, c, { others, land: L })
          : "";
    const h = D.palmPlace(add(L.p, dir(t, c), u(1.5)), [t, ...others]);
    if (h === null) return under;
    const thumb = /** @type {1 | -1} */ (c[0] <= t[0] ? 1 : -1);
    return (
      under +
      (o.knocked ? shove(h, c, a) : "") +
      `<g opacity="${f(a)}">${D.palm(h, { open: o.open ?? 1, thumb })}</g>`
    );
  };

  // ---- the chain readers --------------------------------------------------------------------

  /**
   * The drop: the steal's bead, wound red with the stain's core, hanging
   * `DROP` u under the dual's star at the landing. @param {Pt} t @param {Pt} c
   * @param {{ others?: Pt[], a?: number }} [o]
   */
  const drop = (t, c, o = {}) => {
    const L = landing(t, c, "main", o.others ?? []);
    if (!L.clear) return "";
    const p = add(add(L.p, dir(t, c), u(2)), [0, 1], u(5.2));
    const a = o.a ?? 1;
    return (
      poly(
        [
          add(p, [0, -1], u(DROP * 1.1)),
          add(p, [1, 0], u(DROP * 0.55)),
          add(p, [-1, 0], u(DROP * 0.55)),
        ],
        STEEL.wound,
        a,
      ) +
      disc(p[0], p[1] + u(0.3), u(DROP * 0.6), STEEL.wound, a) +
      disc(p[0] - u(0.4), p[1], u(DROP * 0.22), STEEL.edge, 0.8 * a)
    );
  };

  /**
   * The dual's two shadows redrawn faint under a reader: the mark a dual
   * left, which no board draws until something reads it. @param {Pt} t @param {Pt} c
   * @param {{ others?: Pt[], a?: number }} [o]
   */
  const dualGhost = (t, c, o = {}) => {
    const L = landing(t, c, "main", o.others ?? []);
    if (!L.clear) return "";
    const a = (o.a ?? 1) * 0.55;
    const p = add(L.p, dir(t, c), u(0.8));
    let s = "";
    for (const which of /** @type {const} */ (["main", "off"])) {
      const from = D.handOf(c, t, which);
      const flat = (/** @type {Pt} */ q) =>
        /** @type {Pt} */ ([q[0], p[1] + (q[1] - p[1]) * 0.5 + u(2.8)]);
      const sTip = flat(p);
      const sBack = flat(add(from, dir(from, p), u(6)));
      const ss = rot(dir(sTip, sBack), Math.PI / 2);
      s += poly(
        [sTip, add(sBack, ss, u(1.6)), add(sBack, ss, -u(1.6))],
        SHADOW.cast,
        0.9 * a,
        `stroke="${SHADOW.rim}" stroke-width="${f(u(0.45))}" stroke-opacity="${f(0.7 * a)}" stroke-linejoin="round"`,
      );
    }
    return s;
  };

  /**
   * The impale: the blade driven straight down into the dual's landing,
   * point down, standing its whole length out of the foe, the dual's ghost
   * under it. @param {Pt} t @param {Pt} c @param {{ k?: number, others?: Pt[], a?: number }} [o]
   */
  const impale = (t, c, o = {}) => {
    const L = landing(t, c, "main", o.others ?? []);
    if (!L.clear) return "";
    const a = o.a ?? 1;
    const k = o.k ?? 0.5;
    const tip = add(add(L.p, dir(t, c), u(1.5)), [0, 1], u(BURIED * 0.5));
    const down = /** @type {Pt} */ ([0, 1]);
    const ghostA = k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5; // the mark is spent: its ghost goes as the blade stands
    return (
      dualGhost(t, c, { others: o.others, a: a * ghostA }) + blade(tip, down, { a, len: BLADE + 1 })
    );
  };

  /**
   * The asp: a charcoal coil rising out of A's notch (the lead it reads),
   * round the foe's near rim for `ASP_COIL` rad, A's edge as its rim and a
   * steel wedge for its head. `k` draws it out over the first half of the
   * strike. @param {Pt} t @param {Pt} c @param {{ k?: number, others?: Pt[], a?: number }} [o]
   */
  const asp = (t, c, o = {}) => {
    const others = o.others ?? [];
    const L = landing(t, c, "main", others);
    if (!L.clear) return "";
    const a = o.a ?? 1;
    const k = Math.min(1, (o.k ?? 1) / 0.5);
    const r = u(BODY + 1.2);
    const a0 = Math.atan2(L.p[1] - t[1], L.p[0] - t[0]);
    const up = c[0] <= t[0] ? -1 : 1; // the coil climbs the near rim, toward the top
    const pts = /** @type {Pt[]} */ ([]);
    const n = 18;
    for (let i = 0; i <= n * k; i++) {
      const s = i / n;
      const ang = a0 + up * ASP_COIL * s;
      const wob = Math.sin(s * Math.PI * 3) * u(1.4);
      pts.push([t[0] + Math.cos(ang) * (r + wob), t[1] + Math.sin(ang) * (r + wob)]);
    }
    if (pts.length < 2) return D.opening(t, c, { others, land: L });
    const head = pts[pts.length - 1];
    const hd = dir(pts[pts.length - 2], head);
    return (
      D.opening(t, c, { others, land: L }) +
      line(pts, SHADOW.cast, u(ASP_W), 0.95 * a, 'stroke-linecap="round" stroke-linejoin="round"') +
      line(pts, SHADOW.rim, u(0.45), 0.7 * a, 'stroke-linecap="round" stroke-linejoin="round"') +
      blade(add(head, hd, u(2.4)), hd, { a, len: 3.2 })
    );
  };

  return {
    ...D,
    SMEAR,
    LANE,
    LANE_TURN,
    BURIED,
    STICK_MS,
    DROP,
    ASP_COIL,
    blade,
    throwFrom,
    entryOf,
    flightAt,
    laneAt,
    smear,
    flightShadow,
    thrown,
    fan,
    stickPlace,
    stick,
    shove,
    palmLand,
    drop,
    dualGhost,
    impale,
    asp,
    /** The Paragon's javelin and the Ranger's arrow in the air, to read apart from. */
    javelinShot: T.shot,
    arrowShot: T.arrowShot,
    JAVELIN_SMEAR: T.SMEAR,
    dist,
  };
}
