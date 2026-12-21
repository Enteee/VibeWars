// The Spirit family's REST kit, Channeling board H (#5644): what Channeling
// has left once the spirits (board F) and the hand (board G) have thrown
// their shard. Three hexes, three "Was" items and three elite spells
// (Ritualist slice of #5273). It chains on board G's kit
// (`spirit-strike-vocab.mjs`), and through it on F's, E's, D's, C's, B's and
// A's, and invents nothing: it puts the family's hex, urn and shard where
// the message says.
//
//   - the three SEATS: board B's hex pin (stake, chain, iron tag, no hue,
//     no band) at a seat of its own on the foe, so that B's two and these
//     three are five seats on one body: Binding Chains round the feet,
//     Dulled Weapon at the weapon hand, and here the YOKE across the
//     shoulders (Painful Bond), the DRAG laid on the ground behind the foe
//     (Lamentation) and the TAP from the chest down to one stake ahead of
//     the feet (Renewing Surge). Each is told by where its iron sits:
//     high and wide, low and long, or mid and vertical;
//   - the three LIDS on board D's held urn, one urn and one hue, told by
//     silhouette: the MALLET (Grasping Was Kuurong: the drop knocks down),
//     the CRESCENT (Cruel Was Daoshen: a wide low two-horned edge) and the
//     BLADE (Destructive Was Glaive: one tall edge). Their tags are the
//     lids' silhouettes as glyphs, as board D's are;
//   - the DROP that pays: board B's tip and board D's ash on the ground at
//     the holder, and board F's shard in each foe the message hit, with
//     board A's pin at each foe knocked. No ring, no run from the holder;
//   - the SPREAD (Clamor of Souls): board G's hand strike in the targeted
//     foe, then a straight short streak out of that foe's chest into each
//     other foe hit, board F's shard standing in each. Straight, single
//     and grey, never a jagged hop;
//   - the TAP RUN (Renewing Surge's pulse) and the DRAG BITE (Lamentation's
//     42 on the cast): the hex's own payoff on its own iron.
//
// Everything else the board shows is an earlier board's, called as it is:
// board E's hand cast and price, board F's gather, board G's release and
// hand strike, board C's mend, board D's ash in and ash out. Everything is
// drawn at `S` px per unit from the kit's own `u`.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { spiritStrikeVocab } from "./spirit-strike-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {"kuurong" | "daoshen" | "glaive"} RestItem */
/** @typedef {"bond" | "lament" | "surge"} RestHex */

/** The three items: the lid each wears, and what its drop pays. */
export const REST_ITEMS =
  /** @type {Record<RestItem, { name: string, lid: string, elite: boolean, pays: string }>} */ ({
    kuurong: {
      name: "Grasping Was Kuurong",
      lid: "the mallet",
      elite: true,
      pays: "the shard and the pin in every foe in the area",
    },
    daoshen: {
      name: "Cruel Was Daoshen",
      lid: "the crescent",
      elite: false,
      pays: "the shard in every foe nearby",
    },
    glaive: {
      name: "Destructive Was Glaive",
      lid: "the blade",
      elite: true,
      pays: "the shard in every foe in the area",
    },
  });

/** The three hexes: where each pins. */
export const REST_HEXES = /** @type {Record<RestHex, { name: string, seat: string }>} */ ({
  bond: {
    name: "Painful Bond",
    seat: "the yoke: an iron bar across the shoulders, chained down to a stake at each side",
  },
  lament: {
    name: "Lamentation",
    seat: "the drag: one chain laid on the ground from the hem to a stake behind",
  },
  surge: {
    name: "Renewing Surge",
    seat: "the tap: one chain from the chest down to a stake ahead of the feet",
  },
});

/** The three crowns in urn units over the lid centre, all under board D's tallest (the knot's 4.25), so D's seat clamp holds. */
export const REST_CROWNS = /** @type {Record<RestItem, number>} */ ({
  kuurong: 3.35,
  daoshen: 2.4,
  glaive: 4.0,
});

/** The yoke's half width in units, and how high over the body centre it sits. */
export const YOKE_HALF = 13;
export const YOKE_Y = -10.5;
/** The drag's length along the ground, in units. */
export const DRAG_LEN = 20;
/** The spread's streak out of the struck foe, in units. */
export const SPREAD_LEN = 7;
export const SPREAD_W = 1.6;

export const spiritRestVocab = (/** @type {number} */ S) => {
  const V = spiritStrikeVocab(S);
  const {
    u,
    BODY,
    BAR,
    SPIRIT,
    dir,
    step,
    along,
    at,
    flake,
    ashDrift,
    clamp,
    stake,
    chain,
    heldUrn,
    seatOf,
    CROWN,
    lidBase,
    ashIn,
    ashOut,
    shardIn,
    pin,
  } = V;
  for (const [k, h] of Object.entries(REST_CROWNS))
    if (h > CROWN)
      throw new Error(`${k}'s crown ${String(h)} over board D's clamp ${String(CROWN)}`);

  /** Where the feet are, under the body centre, in units: board A's stance and pin level. */
  const FEET = BODY * 0.6;
  /** A stake's head is 7 units over its point (board B's stance chains start there). */
  const HEAD = 7;
  const c01 = (/** @type {number} */ x) => Math.max(0, Math.min(1, x));

  // ---- the tags: three hexes, three items ------------------------------------------------

  /**
   * The tag: board B's 5 unit iron glyph on an ash disc, six more of them.
   * The hexes' glyphs are their seats' silhouettes, the items' their
   * lids', so the close read and the far read agree. `lit` the beat the
   * payoff really happened.
   * @param {RestHex | RestItem} kind @param {Pt} p @param {number} [k] @param {boolean} [lit] @param {number} [a]
   */
  const restTag = (kind, p, k = 1, lit = false, a = 1) => {
    const g = (/** @type {number} */ n) => n * S * k;
    const ink = lit ? SPIRIT.core : SPIRIT.iron;
    const [x, y] = p;
    let s = disc(x, y, g(3.6), SPIRIT.ash, 0.9 * a);
    s += disc(x + g(0.5), y + g(0.5), g(3.2), SPIRIT.ashDark, 0.5 * a);
    const st = (/** @type {Pt[]} */ pts, w = 1.1) => line(pts, ink, g(w), a);
    switch (kind) {
      case "bond": // the yoke: a bar with a tick down at each end
        s += st(
          [
            [x - g(2.4), y - g(0.8)],
            [x + g(2.4), y - g(0.8)],
          ],
          1.4,
        );
        s += st([
          [x - g(2.0), y - g(0.8)],
          [x - g(2.0), y + g(2.0)],
        ]);
        s += st([
          [x + g(2.0), y - g(0.8)],
          [x + g(2.0), y + g(2.0)],
        ]);
        break;
      case "lament": // the drag: a bar along the ground, hooked up at one end, a dot at the other
        s += st(
          [
            [x - g(2.4), y - g(1.6)],
            [x - g(2.4), y + g(1.6)],
            [x + g(1.6), y + g(1.6)],
          ],
          1.2,
        );
        s += disc(x + g(2.0), y + g(1.6), g(0.9), ink, a);
        break;
      case "surge": // the tap: a stem down into a bar, the ground
        s += st([
          [x, y - g(2.4)],
          [x, y + g(1.0)],
        ]);
        s += st([
          [x - g(1.4), y - g(0.4)],
          [x, y + g(1.0)],
          [x + g(1.4), y - g(0.4)],
        ]);
        s += st(
          [
            [x - g(2.2), y + g(2.0)],
            [x + g(2.2), y + g(2.0)],
          ],
          1.3,
        );
        break;
      case "kuurong": // the mallet: a head on a stem
        s += st(
          [
            [x - g(2.4), y - g(1.4)],
            [x + g(2.4), y - g(1.4)],
          ],
          1.8,
        );
        s += st([
          [x, y - g(1.4)],
          [x, y + g(2.4)],
        ]);
        break;
      case "daoshen": // the crescent: a bowl with two horns up
        s += st(
          [
            [x - g(2.4), y - g(2.2)],
            [x - g(1.9), y + g(1.0)],
            [x, y + g(1.9)],
            [x + g(1.9), y + g(1.0)],
            [x + g(2.4), y - g(2.2)],
          ],
          1.2,
        );
        break;
      case "glaive": // the blade: one tall slanted edge with a hooked tip
        s += st(
          [
            [x - g(1.4), y + g(2.4)],
            [x + g(0.6), y - g(2.4)],
            [x + g(2.2), y - g(1.4)],
          ],
          1.3,
        );
        break;
    }
    return s;
  };

  // ---- the seats: the three hexes ----------------------------------------------------------

  /**
   * The drag's direction along the ground: away from the caster, flattened
   * to the floor and kept down-screen, so the chain trails into view behind
   * the foe. @param {Pt} d the caster-to-foe direction
   */
  const dragDir = (d) => {
    const dy = Math.max(0.3, Math.abs(d[1]) * 0.45);
    const dx = d[0] === 0 ? 0.6 : d[0];
    const n = Math.hypot(dx, dy);
    return /** @type {Pt} */ ([dx / n, dy / n]);
  };

  /**
   * The yoke's points at a foe `b`: the bar's two ends, the two stakes under
   * them, the stakes' heads and the tag's place on the bar.
   * @param {Pt} b
   */
  const yokePts = (b) => {
    const l = at(b, -YOKE_HALF, YOKE_Y);
    const r = at(b, YOKE_HALF, YOKE_Y);
    const sl = at(b, -YOKE_HALF - 1, FEET + 5);
    const sr = at(b, YOKE_HALF + 1, FEET + 5);
    return {
      l,
      r,
      stakes: [sl, sr],
      heads: [at(sl, 0, -HEAD), at(sr, 0, -HEAD)],
      tagP: at(b, -5, YOKE_Y),
    };
  };

  /**
   * The drag's points at a foe `b` with the caster toward `-d`: the hem
   * point, the stake on the ground `DRAG_LEN` units out, its head and the tag
   * on the chain. @param {Pt} b @param {Pt} d
   */
  const dragPts = (b, d) => {
    const dd = dragDir(d);
    const h = step(b, dd, u(BODY));
    const st = step(h, dd, u(DRAG_LEN));
    const head = at(st, 0, -HEAD);
    return { h, stake: st, head, tagP: along(h, head, 0.6) };
  };

  /**
   * The tap's points at a foe `b`: the chest, the stake ahead of the feet and
   * a little to the side, its head and the tag on the head.
   * @param {Pt} b
   */
  const tapPts = (b) => {
    const ch = at(b, 0, -BODY * 0.3);
    const st = at(b, 6, FEET + 10);
    const head = at(st, 0, -HEAD);
    return { ch, stake: st, head, tagP: at(head, 0, -1) };
  };

  /**
   * The yoke worn (Painful Bond): an iron bar across the shoulders, wider
   * than the body, its top edge lit, a vertical chain from each end down to
   * a stake at the body's side. `taut` 0 the chains slack, 1 drawn; `k` the
   * stakes' depth.
   * @param {Pt} b @param {{ taut?: number, k?: number, a?: number, lit?: boolean }} [o]
   */
  const yoke = (b, o = {}) => {
    const a = o.a ?? 1;
    const taut = o.taut ?? 1;
    const k = o.k ?? 1;
    const { l, r, stakes, heads, tagP } = yokePts(b);
    let s = line([l, r], SPIRIT.ashDark, u(3.2), 0.6 * a);
    s += line([l, r], SPIRIT.iron, u(2.2), a);
    s += line(
      [at(l, 1, -0.7), at(r, -1, -0.7)],
      o.lit ? SPIRIT.core : SPIRIT.ironLit,
      u(0.5),
      0.9 * a,
    );
    s += disc(l[0], l[1], u(1.4), SPIRIT.iron, a) + disc(r[0], r[1], u(1.4), SPIRIT.iron, a);
    for (let i = 0; i < 2; i++) {
      s += stake(stakes[i], k, a);
      s += chain(i === 0 ? l : r, heads[i], 3, u(3) * (1 - taut), a);
    }
    s += restTag("bond", tagP, 1, o.lit ?? false, a);
    return s;
  };

  /**
   * The drag worn (Lamentation): one chain laid flat on the ground from the
   * hem to a stake behind the foe, a dark ash line under it so it reads as
   * lying, the tag on the chain. `taut` 0 the chain slack, 1 drawn; `k` the
   * stake's depth.
   * @param {Pt} b @param {Pt} d @param {{ taut?: number, k?: number, a?: number, lit?: boolean }} [o]
   */
  const drag = (b, d, o = {}) => {
    const a = o.a ?? 1;
    const taut = o.taut ?? 1;
    const k = o.k ?? 1;
    const { h, stake: st, head, tagP } = dragPts(b, d);
    let s = line([h, head], SPIRIT.ashDark, u(3.4), 0.55 * a);
    s += stake(st, k, a);
    s += chain(h, head, 5, u(2.5) * (1 - taut), a);
    s += restTag("lament", tagP, 1, o.lit ?? false, a);
    return s;
  };

  /**
   * The tap worn (Renewing Surge): one chain from the chest down to a stake
   * driven ahead of the feet, the tag sitting on the stake's head like a cap.
   * `taut` 0 slack, 1 drawn; `k` the stake's depth.
   * @param {Pt} b @param {{ taut?: number, k?: number, a?: number, lit?: boolean }} [o]
   */
  const tap = (b, o = {}) => {
    const a = o.a ?? 1;
    const taut = o.taut ?? 1;
    const k = o.k ?? 1;
    const { ch, stake: st, head, tagP } = tapPts(b);
    let s = stake(st, k, a);
    s += chain(ch, head, 4, u(2.5) * (1 - taut), a);
    s += disc(ch[0], ch[1], u(1.3), SPIRIT.iron, a);
    s += restTag("surge", tagP, 1, o.lit ?? false, a);
    return s;
  };

  /**
   * A hex worn at its seat, by kind. @param {RestHex} kind @param {Pt} b @param {Pt} d
   * @param {{ taut?: number, k?: number, a?: number, lit?: boolean }} [o]
   */
  const wornHex = (kind, b, d, o = {}) =>
    kind === "bond" ? yoke(b, o) : kind === "lament" ? drag(b, d, o) : tap(b, o);

  /**
   * The pin settling (the land on each foe hexed): the stakes drive in and
   * the chains draw taut, ash puffing off each stake as it bites the ground.
   * `k` 0 the arrival, 1 seated.
   * @param {RestHex} kind @param {Pt} b @param {Pt} d @param {number} k @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const pinSettle = (kind, b, d, k, rnd, rimmed = false) => {
    const kk = c01(k);
    let s = wornHex(kind, b, d, { k: 0.4 + 0.6 * kk, taut: kk, a: 0.5 + 0.5 * kk });
    const pts =
      kind === "bond"
        ? yokePts(b).stakes
        : kind === "lament"
          ? [dragPts(b, d).stake]
          : [tapPts(b).stake];
    for (const p of pts)
      s += ashDrift(p, 3, [0, -1], 0.2 + kk * 0.6, rnd, 0.9 * (1 - kk * 0.5), rimmed);
    return s;
  };

  /**
   * A hex's end, board B's 500 ms `onBody` end: the chain crumbles to ash
   * from the body down and the stakes fade. `k` 0 whole, 1 gone.
   * @param {RestHex} kind @param {Pt} b @param {Pt} d @param {number} k @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const hexEnd = (kind, b, d, k, rnd, rimmed = false) => {
    const kk = c01(k);
    let s = wornHex(kind, b, d, { a: 1 - kk });
    const links =
      kind === "bond"
        ? [
            [yokePts(b).l, yokePts(b).heads[0]],
            [yokePts(b).r, yokePts(b).heads[1]],
          ]
        : kind === "lament"
          ? [[dragPts(b, d).h, dragPts(b, d).head]]
          : [[tapPts(b).ch, tapPts(b).head]];
    for (const [p, q] of links)
      for (let i = 0; i < 4; i++) {
        const t = (i + 0.5) / 4;
        if (t > kk + 0.25) continue;
        const m = along(p, q, t);
        s += flake(
          at(m, (rnd() - 0.5) * 3, kk * 4 + rnd() * 2),
          u(1.3),
          rnd,
          0.8 * (1 - kk * 0.6),
          rimmed,
        );
      }
    return s;
  };

  // ---- the payoffs on the iron -----------------------------------------------------------------

  /**
   * The drag bite (Lamentation's 42 on the cast, a `damage` on a `marked`
   * hit): the drag chain lit along its length, ash thrown up off it and
   * the tag lit. `t` 0 the hit, 1 faded. One size for every hit.
   * @param {Pt} b @param {Pt} d @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const dragBite = (b, d, t, rnd, rimmed = false) => {
    const tt = c01(t);
    const { h, head } = dragPts(b, d);
    let s = drag(b, d, { lit: tt < 0.7 });
    s += line([h, head], SPIRIT.core, u(1.2) * (1 - tt), 0.9 * (1 - tt));
    for (let i = 0; i < 3; i++)
      s += ashDrift(
        along(h, head, 0.2 + i * 0.3),
        2,
        [0, -1],
        0.3 + tt * 0.6,
        rnd,
        0.9 * (1 - tt * 0.5),
        rimmed,
      );
    return s;
  };

  /**
   * The tap run (Renewing Surge's pulse: a `damage` on the bearer with no
   * `marked`, as Binding Chains' `bitten`): ash runs out of the chest down
   * the chain into the stake, and puffs at the head as it arrives. `t` 0
   * the pulse, 1 run out. Never sized by the amount.
   * @param {Pt} b @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const tapRun = (b, t, rnd, rimmed = false) => {
    const tt = c01(t);
    const { ch, head } = tapPts(b);
    let s = tap(b, { lit: tt < 0.6 });
    s += disc(ch[0], ch[1], u(1.6) * (1 - tt), SPIRIT.core, 0.9 * (1 - tt));
    for (let i = 0; i < 4; i++) {
      const k = c01(tt * 1.3 - i * 0.12);
      if (k <= 0 || k >= 1) continue;
      const p = along(ch, head, k);
      s += flake(at(p, (rnd() - 0.5) * 1.5, 0), u(1.3), rnd, 0.95, rimmed);
    }
    if (tt > 0.5)
      s += ashDrift(head, 3, [0.4, -1], (tt - 0.5) * 1.4, rnd, 0.9 * (1.5 - tt), rimmed);
    return s;
  };

  // ---- the lids: the three items ---------------------------------------------------------------

  /**
   * A lid on the held urn, by item: board D's base (the flat iron ellipse
   * with its lit rim) with a crown of its own, 2.4 to 4 urn units over the
   * lid (`REST_CROWNS`). `lit` spends the core on the rim and the edge the
   * beat the item paid out.
   * @param {RestItem} kind @param {Pt} lidC @param {(n: number) => number} g @param {number} [a] @param {boolean} [lit]
   */
  const restLid = (kind, lidC, g, a = 1, lit = false) => {
    const [x, y] = lidC;
    const edge = lit ? SPIRIT.core : SPIRIT.ironLit;
    let s = lidBase(lidC, g, a, lit);
    switch (kind) {
      case "kuurong": {
        // the mallet: a short stem, a heavy rounded head across it
        s += poly(
          [
            [x - g(0.5), y - g(0.2)],
            [x + g(0.5), y - g(0.2)],
            [x + g(0.5), y - g(1.9)],
            [x - g(0.5), y - g(1.9)],
          ],
          SPIRIT.iron,
          a,
        );
        s += poly(
          [
            [x - g(2.6), y - g(1.85)],
            [x + g(2.6), y - g(1.85)],
            [x + g(2.6), y - g(3.35)],
            [x - g(2.6), y - g(3.35)],
          ],
          SPIRIT.iron,
          a,
        );
        s += disc(x - g(2.6), y - g(2.6), g(0.75), SPIRIT.iron, a);
        s += disc(x + g(2.6), y - g(2.6), g(0.75), SPIRIT.iron, a);
        s += line(
          [
            [x - g(2.4), y - g(3.1)],
            [x + g(2.4), y - g(3.1)],
          ],
          edge,
          g(0.5),
          0.9 * a,
        );
        break;
      }
      case "daoshen": {
        // the crescent: a wide low bowl lying on the lid, two horns up at its ends
        const n = 10;
        /** @type {Pt[]} */
        const low = [];
        /** @type {Pt[]} */
        const high = [];
        for (let i = 0; i <= n; i++) {
          const xx = -3.2 + (6.4 * i) / n;
          const q = (xx / 3.2) * (xx / 3.2);
          const yb = -0.2 - 2.2 * q;
          const yt = yb - 1.1 * (1 - Math.pow(Math.abs(xx) / 3.2, 1.5));
          low.push([x + g(xx), y + g(yb)]);
          high.push([x + g(xx), y + g(yt)]);
        }
        s += poly([...low, ...high.slice().reverse()], SPIRIT.iron, a);
        s += line(high.slice(1, n), edge, g(0.5), 0.9 * a);
        break;
      }
      case "glaive": {
        // the blade: one tall edge standing off centre, leaning, its front edge lit
        const pts = /** @type {Pt[]} */ ([
          [x - g(0.8), y - g(0.2)],
          [x + g(0.9), y - g(0.2)],
          [x + g(1.3), y - g(2.0)],
          [x + g(0.6), y - g(4.0)],
          [x - g(0.4), y - g(2.4)],
        ]);
        s += poly(pts, SPIRIT.iron, a);
        s += line([pts[1], pts[2], pts[3]], edge, g(0.5), 0.9 * a);
        break;
      }
    }
    return s;
  };

  /**
   * An item held: board B's urn in the off hand with this board's lid and
   * tag, composed as board D's `heldAshes` composes its ten. The tag sits on
   * the body side of the urn, the far read; the lid is the close one. `tip`
   * and `drop` as `heldUrn`'s: past half the lid slides off toward the tip
   * and the tag falls. `lit` lights the lid rim and the tag.
   * @param {RestItem} kind @param {Pt} c @param {Pt} t @param {Rnd} rnd
   * @param {{ a?: number, tip?: number, rimmed?: boolean, drop?: number, lit?: boolean }} [o]
   */
  const heldRest = (kind, c, t, rnd, o = {}) => {
    const a = o.a ?? 1;
    const tip = o.tip ?? 0;
    const lit = o.lit ?? false;
    const { b, g, lidC } = seatOf(c, t, o);
    let s = heldUrn(c, t, rnd, {
      a,
      tip,
      rimmed: o.rimmed ?? false,
      drop: o.drop ?? 0,
      lidded: false,
      tagged: false,
      crown: CROWN,
    });
    const d = dir(c, t);
    const tagP = along(b, c, 0.42);
    if (tip < 0.5) {
      s += restLid(kind, lidC, g, a, lit);
      s += restTag(kind, tagP, 1, lit, a);
    } else {
      const k = (tip - 0.5) * 2;
      const off = /** @type {Pt} */ ([lidC[0] + d[0] * g(5) * k, lidC[1] + g(5) * k]);
      s += `<g opacity="${f(a * (1 - k * 0.5))}">${restLid(kind, off, g, 1, false)}</g>`;
      s += restTag(
        kind,
        /** @type {Pt} */ ([tagP[0], tagP[1] + u(9) * k]),
        1 - k * 0.3,
        false,
        a * (1 - k * 0.7),
      );
    }
    return s;
  };

  /**
   * The cast: board D's ash gathering into the seat, then this board's urn
   * condensing there, the lid shutting last. `tt` 0 the start, 1 the land.
   * @param {RestItem} kind @param {Pt} c @param {Pt} t @param {number} tt @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const castRest = (kind, c, t, tt, rnd, rimmed = false) =>
    ashIn(c, t, tt, rnd, rimmed) +
    (tt > 0.35 ? heldRest(kind, c, t, rnd, { a: c01((tt - 0.35) / 0.5), rimmed }) : "");

  /**
   * The drop that pays: the urn tips and falls from the hand (board B), its
   * ash runs out along the ground (board D), and board F's shard stands in
   * each foe the message hit, thrown from the urn's seat; board A's pin at
   * each foe the message knocked. No ring and no run from the holder: who
   * was hit is the message's, and the holder may be elsewhere by now.
   * `tt` 0 the tip, 1 the urn on the ground. An empty `foes` pays nothing.
   * @param {RestItem} kind @param {Pt} c @param {Pt} t @param {number} tt @param {Rnd} rnd
   * @param {{ foes?: Pt[], knocked?: Pt[], rimmed?: boolean, lit?: boolean }} [o]
   */
  const dropRest = (kind, c, t, tt, rnd, o = {}) => {
    const k = c01(tt);
    const { b } = seatOf(c, t, { tip: k, drop: k });
    let s = heldRest(kind, c, t, rnd, { tip: k, drop: k, rimmed: o.rimmed, lit: o.lit });
    s += ashOut(c, t, k, rnd, o.rimmed);
    for (const p of o.foes ?? [])
      s += shardIn(p, b, rnd, { rimmed: o.rimmed, lit: o.lit, k: c01(k * 1.5) });
    for (const p of o.knocked ?? []) s += pin(p, c01(k * 1.5));
    return s;
  };

  // ---- the spread: Clamor of Souls -------------------------------------------------------------

  /** The spread's ceiling over the struck foe's centre: 0.5 u under r+8 less half the streak. */
  const SPREAD_CEIL = BAR - 0.5 - SPREAD_W / 2;

  /**
   * The far end of a spread streak out of the struck foe `t` toward another
   * foe `p`: `SPREAD_LEN` units out of the chest, or less than half the way,
   * never over the bar line. @param {Pt} t @param {Pt} p
   */
  const spreadEnd = (t, p) => {
    const ch = at(t, 0, -BODY * 0.3);
    const len = Math.min(u(SPREAD_LEN), Math.hypot(p[0] - ch[0], p[1] - ch[1]) * 0.45);
    const e = step(ch, dir(ch, p), len);
    return /** @type {Pt} */ ([e[0], Math.max(e[1], t[1] - u(SPREAD_CEIL))]);
  };

  /**
   * The spread (Clamor of Souls): out of the struck foe's chest, a straight
   * short streak of ash toward each other foe the message hit, and board
   * F's shard standing in each, pointing away from the struck foe. The
   * targeted foe's own shard is board G's hand strike, drawn by the caller.
   * `k` 0 the streaks whole, 1 thinned to hairlines; the shards stay.
   * @param {Pt} t @param {Pt[]} foes @param {number} k @param {Rnd} rnd @param {{ rimmed?: boolean, lit?: boolean, a?: number }} [o]
   */
  const spread = (t, foes, k, rnd, o = {}) => {
    const a = o.a ?? 1;
    const kk = clamp(k);
    const ch = at(t, 0, -BODY * 0.3);
    let s = "";
    for (const p of foes) {
      const e = spreadEnd(t, p);
      s += line([ch, e], SPIRIT.ashDark, u(SPREAD_W + 0.8) * (1 - kk * 0.6), 0.7 * a);
      s += line([ch, e], SPIRIT.ash, u(SPREAD_W) * (1 - kk * 0.6), 0.95 * a);
      s += ashDrift(
        e,
        1,
        [dir(ch, e)[0] * 0.5, -1],
        0.3 + kk * 0.4,
        rnd,
        0.8 * a,
        o.rimmed ?? false,
      );
      s += shardIn(p, t, rnd, { rimmed: o.rimmed, lit: o.lit, a });
    }
    s += disc(ch[0], ch[1], u(1.4) * (1 - kk), SPIRIT.core, 0.8 * a);
    return s;
  };

  // ---- the air tumble, to read apart from ---------------------------------------------------

  /**
   * Air's knockdown as the Air boards draw it (`air-statuses.ts` Gust,
   * `air-areas.ts` Whirlwind): three fading pale wind streaks at the knocked
   * foe, pointing away from the gust's source `from`. @param {Pt} t @param {Pt} from @param {number} k
   */
  const airTumble = (t, from, k = 0.3) => {
    const d = dir(from, t);
    let s = "";
    for (let i = -1; i <= 1; i++) {
      const o = /** @type {Pt} */ ([-d[1] * u(5) * i, d[0] * u(5) * i]);
      const p = /** @type {Pt} */ ([t[0] + o[0] + d[0] * u(4), t[1] + o[1] + d[1] * u(4)]);
      s += line([p, step(p, d, u(10))], "#dfe6ff", u(1.6), 0.85 * (1 - k));
    }
    return s;
  };

  return {
    ...V,
    REST_ITEMS,
    REST_HEXES,
    REST_CROWNS,
    YOKE_HALF,
    YOKE_Y,
    DRAG_LEN,
    SPREAD_LEN,
    SPREAD_W,
    SPREAD_CEIL,
    FEET,
    restTag,
    dragDir,
    yokePts,
    dragPts,
    tapPts,
    yoke,
    drag,
    tap,
    wornHex,
    pinSettle,
    hexEnd,
    dragBite,
    tapRun,
    restLid,
    heldRest,
    castRest,
    dropRest,
    spreadEnd,
    spread,
    airTumble,
  };
};
