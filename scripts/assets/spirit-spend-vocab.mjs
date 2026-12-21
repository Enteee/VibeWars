// The Spirit family's SPEND kit, Spawning Power board J (#5670): what
// Spawning Power has left once board I has worn its shells. Four spells
// that spend spirits, two at a foe, two signets, three "Was" items and two
// elite skills that arm the next binding ritual (Ritualist slice of #5273),
// the tenth and last Ritualist board. It chains on board I's kit
// (`spirit-gift-vocab.mjs`), and through it on H's, G's, F's, E's, D's, C's,
// B's and A's, and invents nothing: a spirit spent is board A's wind where
// it stood, and what the spending pays is an earlier board's shape at the
// hit the message names.
//
//   - the SPEND: one beat at `spent`, the point where the spent spirit
//     stood, drawn by the spell and not by the spirit's leaving: a core
//     flash at its feet and a flat ring of ash flung out along the ground.
//     Board A's wind (the renderer's, for any spirit that leaves) drifts up
//     and away; the spend goes level and out. One per message at most:
//     `spent` is one point;
//   - the three LIDS on board D's held urn, one urn and one hue, told by
//     silhouette, by board H's rule: the PIP (Energetic Was Lee Sa: a ball
//     on a post), the TUNING FORK (Attuned Was Songkai: two prongs on a
//     stem) and the CROSSED STAKES (Anguished Was Lingwah: two hex pins
//     crossed). Each stands on D's base through `lidBase`, every crown under
//     D's clamp. Their tags are the lids' silhouettes as glyphs, as board D's
//     and H's are;
//   - the two LORD TELLS (Ritual Lord, Soul Twisting): board A's chain held
//     at the casting hand, never laid, never a shell: the LEAD, two links
//     hanging straight from the hand, and the TWIST, a loop of four links
//     round it. They are `skill-effect` statuses, not enchantments: iron at the
//     hand, never ash on the shoulders. The END on `spentBy` lays the chain
//     to the ground ahead, lit; the plain end drops it loose at the feet;
//   - the CHAIN TO A SPIRIT (Signet of Binding): board A's chain laid from
//     the hand to a standing spirit's feet, a stake driven there, the core
//     flash on the last link. Board A's bind lays it to an empty spot ahead;
//     board B's lay ends at an ally's weapon hand.
//
// Everything else the board shows is an earlier board's, called as it is:
// board A's wind and ash blind, board C's mend climb, board D's urn, cast,
// take and drop, board E's hand cast and price, board F's shard and gather,
// board G's release and hand strike. Everything is drawn at `S` px per unit
// from the kit's own `u`.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { spiritGiftVocab } from "./spirit-gift-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {"energetic" | "attuned" | "anguished"} SpendItem */
/** @typedef {"lord" | "twisting"} Lord */

/** The three items: the lid each wears, and what its drop pays. */
export const SPEND_ITEMS =
  /** @type {Record<SpendItem, { name: string, lid: string, elite: boolean, pays: string }>} */ ({
    energetic: {
      name: "Energetic Was Lee Sa",
      lid: "the pip",
      elite: false,
      pays: "board F's gather at the holder's hand, on its own message's energy",
    },
    attuned: {
      name: "Attuned Was Songkai",
      lid: "the tuning fork",
      elite: true,
      pays: "nothing",
    },
    anguished: {
      name: "Anguished Was Lingwah",
      lid: "the crossed stakes",
      elite: false,
      pays: "nothing on the wire: the recharge is the skill bar's",
    },
  });

/** The three crowns in urn units over the lid centre, stroke included, all under board D's tallest (the knot's 4.25), so D's seat clamp holds. */
export const SPEND_CROWNS = /** @type {Record<SpendItem, number>} */ ({
  energetic: 4.0,
  attuned: 3.75,
  anguished: 3.6,
});

/** The two elite skills: the tell each wears at the casting hand. */
export const LORDS = /** @type {Record<Lord, { name: string, tell: string }>} */ ({
  lord: {
    name: "Ritual Lord",
    tell: "the lead: two links hanging straight from the casting hand",
  },
  twisting: {
    name: "Soul Twisting",
    tell: "the twist: a loop of four links turned round the casting hand",
  },
});

/** The spend's ring: its first and last radius along the ground in units (the first just outside the spirit's 12.5 u plate), and the ground's foreshortening. */
export const SPENT_R0 = 15;
export const SPENT_R = 26;
export const SPENT_RY = 0.42;
/** The lead's drop under the hand link, in units. */
export const LEAD_LEN = 5.5;
/** The twist's loop radius round the hand in units, centre to the links' middle. */
export const TWIST_R = 3.0;
/** The hand link's radius in units, the ring both tells hang from. */
export const HAND_LINK = 1.6;

export const spiritSpendVocab = (/** @type {number} */ S) => {
  const V = spiritGiftVocab(S);
  const {
    u,
    BODY,
    SPIRIT,
    TAU,
    dir,
    step,
    along,
    at,
    flake,
    ashDrift,
    chain,
    stake,
    heldUrn,
    seatOf,
    CROWN,
    lidBase,
    ashIn,
    ashOut,
    castHand,
    FEET,
  } = V;
  for (const [k, h] of Object.entries(SPEND_CROWNS))
    if (h > CROWN)
      throw new Error(`${k}'s crown ${String(h)} over board D's clamp ${String(CROWN)}`);
  const c01 = (/** @type {number} */ x) => Math.max(0, Math.min(1, x));
  /** An open iron ring with its lit edge, board A's stake ring. @param {Pt} c @param {number} r @param {number} a @param {boolean} [lit] */
  const ironRing = (c, r, a, lit = false) =>
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="none" stroke="${SPIRIT.iron}" stroke-width="${f(u(1.1))}" opacity="${f(a)}"/>` +
    `<circle cx="${f(c[0] - u(0.2))}" cy="${f(c[1] - u(0.2))}" r="${f(r)}" fill="none" stroke="${lit ? SPIRIT.core : SPIRIT.ironLit}" stroke-width="${f(u(0.5))}" opacity="${f(0.85 * a)}"/>`;

  // ---- the tags: three items ------------------------------------------------------------

  /**
   * The tag: board B's 5 unit iron glyph on an ash disc, three more of them,
   * each the lid's silhouette as a glyph so the close read and the far read
   * agree. `lit` the beat the item paid out (board D's `paid`).
   * @param {SpendItem} kind @param {Pt} p @param {number} [k] @param {boolean} [lit] @param {number} [a]
   */
  const spendTag = (kind, p, k = 1, lit = false, a = 1) => {
    const g = (/** @type {number} */ n) => n * S * k;
    const ink = lit ? SPIRIT.core : SPIRIT.iron;
    const [x, y] = p;
    let s = disc(x, y, g(3.6), SPIRIT.ash, 0.9 * a);
    s += disc(x + g(0.5), y + g(0.5), g(3.2), SPIRIT.ashDark, 0.5 * a);
    if (lit) s += disc(x, y, g(4.6), SPIRIT.core, 0.25 * a);
    const st = (/** @type {Array<[number, number]>} */ pts, w = 1.1) =>
      line(
        pts.map((q) => /** @type {Pt} */ ([x + g(q[0]), y + g(q[1])])),
        ink,
        g(w),
        a,
      );
    switch (kind) {
      case "energetic": // the pip: a ball on a post
        s += st(
          [
            [0, 2.4],
            [0, -0.4],
          ],
          1.2,
        );
        s += disc(x, y - g(1.4), g(1.5), ink, a);
        break;
      case "attuned": // the tuning fork: a U on a stem
        s += st(
          [
            [-1.5, -2.4],
            [-1.5, 0.2],
            [1.5, 0.2],
            [1.5, -2.4],
          ],
          1.1,
        );
        s += st([
          [0, 0.2],
          [0, 2.4],
        ]);
        break;
      case "anguished": // the crossed stakes: an X, a head on each upper end
        s += st([
          [-2.2, 2.2],
          [1.8, -1.8],
        ]);
        s += st([
          [2.2, 2.2],
          [-1.8, -1.8],
        ]);
        s += disc(x - g(1.9), y - g(1.9), g(0.75), ink, a);
        s += disc(x + g(1.9), y - g(1.9), g(0.75), ink, a);
        break;
    }
    return s;
  };

  // ---- the lids: three items ------------------------------------------------------------

  /**
   * A lid on the held urn, by item: board D's base (the flat iron ellipse
   * with its lit rim) with a crown of its own, 3.6 to 4 urn units over the
   * lid (`SPEND_CROWNS`). `lit` spends the core on the rim and the edge the
   * beat the item paid out.
   * @param {SpendItem} kind @param {Pt} lidC @param {(n: number) => number} g @param {number} [a] @param {boolean} [lit]
   */
  const spendLid = (kind, lidC, g, a = 1, lit = false) => {
    const [x, y] = lidC;
    const edge = lit ? SPIRIT.core : SPIRIT.ironLit;
    let s = lidBase(lidC, g, a, lit);
    switch (kind) {
      case "energetic": {
        // the pip: a slim post standing from the lid, a round ball on it
        s += poly(
          [
            [x - g(0.45), y - g(0.2)],
            [x + g(0.45), y - g(0.2)],
            [x + g(0.45), y - g(2.2)],
            [x - g(0.45), y - g(2.2)],
          ],
          SPIRIT.iron,
          a,
        );
        // the ball: 1.1 over its centre at 2.9, the crown at 4.0
        s += disc(x, y - g(2.9), g(1.1), SPIRIT.iron, a);
        s += disc(x - g(0.35), y - g(3.25), g(0.4), edge, 0.9 * a);
        break;
      }
      case "attuned": {
        // the tuning fork: a short stem, two prongs up from a bridge
        s += line(
          [
            [x, y - g(0.2)],
            [x, y - g(1.5)],
          ],
          SPIRIT.iron,
          g(0.9),
          a,
        );
        // the prongs' tops at 3.3, the half stroke 0.45: the crown at 3.75
        s += line(
          [
            [x - g(1.3), y - g(3.3)],
            [x - g(1.3), y - g(1.5)],
            [x + g(1.3), y - g(1.5)],
            [x + g(1.3), y - g(3.3)],
          ],
          SPIRIT.iron,
          g(0.9),
          a,
        );
        s += line(
          [
            [x + g(1.55), y - g(3.1)],
            [x + g(1.55), y - g(1.7)],
          ],
          edge,
          g(0.35),
          0.9 * a,
        );
        break;
      }
      case "anguished": {
        // the crossed stakes: two hex pins crossed over the lid, a head on
        // each upper end (3.05 over the lid, 0.55 round: the crown at 3.6)
        for (const sx of [-1, 1]) {
          s += line(
            [
              [x + sx * g(1.9), y - g(0.3)],
              [x - sx * g(1.5), y - g(2.8)],
            ],
            SPIRIT.iron,
            g(0.85),
            a,
          );
          s += disc(x - sx * g(1.6), y - g(3.05), g(0.55), SPIRIT.iron, a);
        }
        s += line(
          [
            [x - g(1.5), y - g(2.6)],
            [x + g(0.2), y - g(1.5)],
          ],
          edge,
          g(0.3),
          0.9 * a,
        );
        break;
      }
    }
    return s;
  };

  /**
   * An item held: board B's urn in the off hand with this board's lid and
   * tag, composed as board D's `heldAshes` and board H's `heldRest` compose
   * theirs. The tag sits on the body side of the urn, the far read; the lid
   * is the close one. `tip` and `drop` as `heldUrn`'s: past half the lid
   * slides off toward the tip and the tag falls. `lit` lights the lid rim
   * and the tag, only on board D's `paid`.
   * @param {SpendItem} kind @param {Pt} c @param {Pt} t @param {Rnd} rnd
   * @param {{ a?: number, tip?: number, rimmed?: boolean, drop?: number, lit?: boolean }} [o]
   */
  const heldSpend = (kind, c, t, rnd, o = {}) => {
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
      s += spendLid(kind, lidC, g, a, lit);
      s += spendTag(kind, tagP, 1, lit, a);
    } else {
      const k = (tip - 0.5) * 2;
      const off = /** @type {Pt} */ ([lidC[0] + d[0] * g(5) * k, lidC[1] + g(5) * k]);
      s += `<g opacity="${f(a * (1 - k * 0.5))}">${spendLid(kind, off, g, 1, false)}</g>`;
      s += spendTag(
        kind,
        /** @type {Pt} */ ([tagP[0], tagP[1] + u(9) * k]),
        1 - k * 0.3,
        lit,
        a * (1 - k * 0.7),
      );
    }
    return s;
  };

  /**
   * The cast: board D's ash gathering into the seat, then this board's urn
   * condensing there, the lid shutting last. `tt` 0 the start, 1 the land.
   * @param {SpendItem} kind @param {Pt} c @param {Pt} t @param {number} tt @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const castSpend = (kind, c, t, tt, rnd, rimmed = false) =>
    ashIn(c, t, tt, rnd, rimmed) +
    (tt > 0.35 ? heldSpend(kind, c, t, rnd, { a: c01((tt - 0.35) / 0.5), rimmed }) : "");

  /**
   * The drop: the urn tips and falls from the hand (board B), its ash runs
   * out along the ground (board D). It pays nothing of its own: Energetic's
   * gather is board F's, drawn by the caller at the holder's hand on its own
   * message's `energy`. `lit` the falling tag, only on board D's `paid`.
   * `tt` 0 the tip, 1 the urn on the ground.
   * @param {SpendItem} kind @param {Pt} c @param {Pt} t @param {number} tt @param {Rnd} rnd
   * @param {{ rimmed?: boolean, lit?: boolean }} [o]
   */
  const dropSpend = (kind, c, t, tt, rnd, o = {}) => {
    const k = c01(tt);
    return (
      heldSpend(kind, c, t, rnd, { tip: k, drop: k, rimmed: o.rimmed, lit: o.lit }) +
      ashOut(c, t, k, rnd, o.rimmed)
    );
  };

  // ---- the spend: the spirit's place, at `spent` -------------------------------------------

  /**
   * The spend at `p`, the ground where the spent spirit stood (`spent`): a
   * core flash at its feet over the first half, and a flat ring of ash flung
   * out along the ground from just outside the spirit's plate (`SPENT_R0`) to
   * `SPENT_R` units, foreshortened by `SPENT_RY`. Level and out, never up:
   * the wind that rises off the same spot is board A's and the renderer's.
   * `t` 0 the message, 1 spent.
   * @param {Pt} p @param {number} t @param {Rnd} rnd @param {{ rimmed?: boolean, a?: number }} [o]
   */
  const spentRing = (p, t, rnd, o = {}) => {
    const a = o.a ?? 1;
    const tt = c01(t);
    const c = at(p, 0, 1);
    const rx = u(SPENT_R0 + (SPENT_R - SPENT_R0) * tt);
    const ry = rx * SPENT_RY;
    const fade = 1 - tt * 0.5;
    let s = `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${SPIRIT.ashDark}" stroke-width="${f(u(3))}" opacity="${f(0.75 * fade * a)}"/>`;
    s += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${o.rimmed ? SPIRIT.ashPale : SPIRIT.ash}" stroke-width="${f(u(1.3))}" opacity="${f(0.95 * fade * a)}"/>`;
    const n = 12;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + 0.2 + (rnd() - 0.5) * 0.3;
      const out = 1 + 0.12 * rnd();
      const q = /** @type {Pt} */ ([
        c[0] + Math.cos(ang) * rx * out,
        c[1] + Math.sin(ang) * ry * out,
      ]);
      s += flake(q, u(1.7 + rnd() * 0.8), rnd, 0.95 * fade * a, o.rimmed ?? false);
    }
    if (tt < 0.5) {
      const k = 1 - tt / 0.5;
      s += disc(c[0], c[1], u(5) * k, SPIRIT.core, 0.35 * a);
      s += disc(c[0], c[1], u(2.2) * k, SPIRIT.core, 0.95 * a);
    }
    return s;
  };

  // ---- the lord tells: board A's chain at the casting hand --------------------------------

  /** The casting hand of a body at `c` facing `t`: board E's clamped hand. @param {Pt} c @param {Pt} t */
  const lordHand = (c, t) => castHand(c, dir(c, t));

  /**
   * The lead (Ritual Lord): the hand link, and two links hanging straight
   * from it, `LEAD_LEN` units, a small iron weight at the end. A chain held
   * ready, never laid, never reaching the ground. `lit` the land.
   * @param {Pt} c @param {Pt} t @param {{ a?: number, lit?: boolean }} [o]
   */
  const lead = (c, t, o = {}) => {
    const a = o.a ?? 1;
    const h = lordHand(c, t);
    const top = at(h, 0, HAND_LINK);
    const end = at(top, 0, LEAD_LEN);
    let s = chain(top, end, 2, 0, a);
    s += disc(end[0], end[1] + u(0.6), u(1.3), SPIRIT.iron, a);
    s += disc(end[0] - u(0.3), end[1] + u(0.3), u(0.5), SPIRIT.ironLit, 0.85 * a);
    s += ironRing(h, u(HAND_LINK), a, o.lit);
    if (o.lit) s += disc(h[0], h[1], u(3.2), SPIRIT.core, 0.35 * a);
    return s;
  };

  /** The twist's ceiling over the body centre, in units: its loop's outer edge 0.5 u under r+8. */
  const TWIST_CEIL = V.BAR - 0.5 - (TWIST_R + 2.45);

  /**
   * The twist (Soul Twisting): a loop of four links turned round the casting
   * hand, `TWIST_R` units, closed, nothing hanging. Held under the bar line
   * (`TWIST_CEIL`) when the facing lifts the hand, as board F's tags are.
   * `lit` the land.
   * @param {Pt} c @param {Pt} t @param {{ a?: number, lit?: boolean }} [o]
   */
  const twist = (c, t, o = {}) => {
    const a = o.a ?? 1;
    const h = lordHand(c, t);
    const mid = /** @type {Pt} */ ([h[0], Math.max(h[1], c[1] - u(TWIST_CEIL))]);
    /** @type {Pt[]} */
    const ring = [];
    for (let i = 0; i < 4; i++) {
      const ang = -Math.PI / 4 + (i / 4) * TAU;
      ring.push([mid[0] + Math.cos(ang) * u(TWIST_R), mid[1] + Math.sin(ang) * u(TWIST_R)]);
    }
    let s = "";
    for (let i = 0; i < 4; i++) s += chain(ring[i], ring[(i + 1) % 4], 1, 0, a);
    if (o.lit) s += disc(mid[0], mid[1], u(3.2), SPIRIT.core, 0.35 * a);
    s += disc(mid[0], mid[1], u(1.1), o.lit ? SPIRIT.core : SPIRIT.ironLit, 0.6 * a);
    return s;
  };

  /** A lord tell by kind. @param {Lord} kind @param {Pt} c @param {Pt} t @param {{ a?: number, lit?: boolean }} [o] */
  const lordTell = (kind, c, t, o = {}) => (kind === "lord" ? lead(c, t, o) : twist(c, t, o));

  /**
   * The tell's coming: board E's hand cast's ash rising into the palm, then
   * the iron condensing under it as `k` reaches 1, lit on the land.
   * @param {Lord} kind @param {Pt} c @param {Pt} t @param {number} k @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const lordForm = (kind, c, t, k, rnd, rimmed = false) =>
    V.handCast(c, t, c01(k * 1.2), rnd, rimmed) +
    (k > 0.5 ? lordTell(kind, c, t, { a: c01((k - 0.5) / 0.4), lit: k >= 0.95 }) : "");

  /**
   * The tell's end. `spent` (the end read `spentBy`, in the message of the
   * skill that spent it): the chain laid from the hand to the ground ahead,
   * taut, the core on the hand link, fading as `k` reaches 1. Not spent (the
   * plain 500 ms `onBody` end): the links drop loose at the feet, unlit, and
   * ash drifts off them.
   * @param {Lord} kind @param {Pt} c @param {Pt} t @param {number} k @param {Rnd} rnd
   * @param {{ spent?: boolean, rimmed?: boolean }} [o]
   */
  const lordEnd = (kind, c, t, k, rnd, o = {}) => {
    const kk = c01(k);
    const h = lordHand(c, t);
    const d = dir(c, t);
    const n = kind === "lord" ? 3 : 4;
    let s = "";
    if (o.spent) {
      const end = /** @type {Pt} */ ([c[0] + d[0] * u(BODY + 10), c[1] + u(FEET) + d[1] * u(6)]);
      s += chain(at(h, 0, HAND_LINK), end, n, 0, 1 - kk * 0.8);
      s += ironRing(h, u(HAND_LINK), 1 - kk * 0.8, true);
      s += disc(h[0], h[1], u(3.2) * (1 - kk), SPIRIT.core, 0.4);
      s += disc(end[0], end[1], u(1.6) * (1 - kk), SPIRIT.core, 0.8);
      return s;
    }
    for (let i = 0; i < n; i++) {
      const q = /** @type {Pt} */ ([
        c[0] + d[0] * u(4) + (i - (n - 1) / 2) * u(4.2) + (rnd() - 0.5) * u(2),
        c[1] + u(FEET + 1) + (rnd() - 0.5) * u(2),
      ]);
      s += chain(q, step(q, [1, 0.15], u(2.6)), 1, 0, 0.9 * (1 - kk * 0.5));
    }
    s += ashDrift(at(c, 0, FEET), 3, [0.2, -1], 0.2 + kk * 0.5, rnd, 0.8, o.rimmed ?? false);
    return s;
  };

  // ---- the chain to a spirit: Signet of Binding ----------------------------------------------

  /**
   * The chain laid from the hand `h` to the feet of a standing spirit at
   * `sp`, link by link, board A's bind aimed at a body rather than at an
   * empty spot: `beat` growing lays it, released drives a stake at the
   * spirit's feet with the core flash on the last link. The spirit's new
   * side is the snapshot's team colour, the renderer's.
   * @param {Pt} h @param {Pt} sp @param {number} t @param {"growing" | "released"} beat @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const bindTo = (h, sp, t, beat, rnd, rimmed = false) => {
    const feet = step(sp, dir(sp, h), u(6));
    // a link every 6 units, so a long lay stays a chain
    const full = Math.max(4, Math.round(Math.hypot(feet[0] - h[0], feet[1] - h[1]) / u(6)));
    const n = Math.max(1, Math.ceil(full * c01(t)));
    const taut = beat === "released";
    let s = chain(h, along(h, feet, n / full), n, taut ? 0 : u(5) * t, 1);
    s += ashDrift(h, 3 + Math.round(t * 3), [0, -1], 0.25 + t * 0.3, rnd, 0.8, rimmed);
    if (taut) {
      s += stake(feet, 0.8, 1);
      s += disc(feet[0], feet[1] - u(4), u(3.2), SPIRIT.core, 0.5);
      s += disc(feet[0], feet[1] - u(4), u(1.6), SPIRIT.core, 0.95);
    }
    return s;
  };

  return {
    ...V,
    SPEND_ITEMS,
    SPEND_CROWNS,
    LORDS,
    SPENT_R0,
    SPENT_R,
    SPENT_RY,
    LEAD_LEN,
    TWIST_R,
    HAND_LINK,
    TWIST_CEIL,
    spendTag,
    spendLid,
    heldSpend,
    castSpend,
    dropSpend,
    spentRing,
    lordHand,
    lead,
    twist,
    lordTell,
    lordForm,
    lordEnd,
    bindTo,
  };
};
