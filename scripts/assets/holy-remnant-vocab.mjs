// The Holy remnant: the last Monk board of #5273 (#6104), the nineteen
// skills no Holy board took. It stacks on the vow board
// (`holy-vow-vocab.mjs`), which carries the whole chain: favor, cleanse
// (the wipe, the draw, the panes), party (the vigil, the rise, the sign),
// bond (the knot, the pull), guard, worn, mend and the statuses (the brand,
// the judgement beat, the upkeep mote). Nothing is copied. The board's one
// rule is that the remnant borrows and does not invent: each mark here is
// one of those shapes with a per-skill name inside it. It adds:
//
// - THE HAND MOTE: one Energy mote at the Monk's weapon hand, dropping in
//   (`energy`) or lifting off and gone (`casterLost`). Nothing crosses the
//   floor. Essence Bond, Defender's Zeal, Succor, Purge Signet.
// - THE KEPT: a bond's knot with the renderer's upkeep mote on the ring,
//   what Holy Veil, Essence Bond and Succor wear.
// - THE VEIL END: the mote goes first, then the one hex pane lifts, soft,
//   with no cast under it.
// - THE POOL KEPT: Vengeance worn, the vigil's pool left under the risen
//   body, running dry over the thirty seconds.
// - THE BLADE HAND: Judge's Insight, the statuses board's hand disc with a
//   7 u blade of light standing off it and never a flare.
// - THE WRATH THORNS: Holy Wrath, four broad thorns at the diagonals where
//   Retribution has eight thin ones; none flares, the judgement ray on the
//   attacker is the answer.
// - THE TALL PANE: Judge's Intervention, the reversal's pane stood on end; it
//   whites as its end beat begins.
// - THE PENDULUM: Balthazar's Pendulum, an edged rod from the top rim to a
//   bob on the blow side; at the turn it swings to the other.
// - THE ZEAL BRAND: Defender's Zeal, the hex brand with a chevron and a mote.
// - THE COUNTED RAYS: Signet of Mystic Wrath, one 3.5 u ray per enchantment
//   in a fan round the foe's feet.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { holyPartyVocab } from "./holy-party-vocab.mjs";
import { holyVowVocab } from "./holy-vow-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

export const holyRemnantVocab = (/** @type {number} */ S) => {
  const K = holyVowVocab(S);
  // The party board's sign (a signet's cast) and circle (the area) are not carried up the chain.
  const P = holyPartyVocab(S);
  const { u, R, TAU, HOLY, at, hand, edgedLine, edgedPoly, slot, stain, knot, upkeep, merge } = K;

  /** A polygon shrunk toward its centroid by `k`. @param {Pt[]} pts @param {number} k */
  const shrink = (pts, k) => {
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    return pts.map((p) => /** @type {Pt} */ ([cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]));
  };
  /** An Energy mote as the vow board flies them, here alone and so 2.2 u, gold with a 2.2x glow and a white heart. @param {Pt} p */
  const energyMote = (p, a = 1, r = 2.2) =>
    disc(p[0], p[1], u(r) * 2.2, HOLY.glow, 0.35 * a) +
    disc(p[0], p[1], u(r), HOLY.mote, 0.95 * a) +
    disc(p[0], p[1], u(r) * 0.45, HOLY.core, a);

  // ---- the hand mote -------------------------------------------------------------------
  /** How far above the hand the mote is born or dies, u: the hand stays inside r+6. */
  const MOTE_RISE = 3;
  /**
   * The hand mote. Gained (`energy` on the frame): the mote drops in from
   * `MOTE_RISE` u over the Monk's weapon hand and settles there, `k` 0..1,
   * past 1 it is gone into the hand. Lost (`casterLost`): the same mote
   * lifts off the hand and fades over `k` 0..1. One mote per message, never
   * an amount. @param {Pt} monk @param {number} k @param {{ lost?: boolean }} [o]
   */
  const handMote = (monk, k, o = {}) => {
    const h = hand(monk);
    const lost = o.lost ?? false;
    const on = Math.min(1, k);
    const y = lost ? h[1] - u(MOTE_RISE) * on : h[1] - u(MOTE_RISE) * (1 - on);
    const a = lost ? 1 - on * 0.85 : k > 1 ? Math.max(0, 1 - (k - 1) * 2) : 0.6 + 0.4 * on;
    let s = energyMote([h[0], y], a);
    if (!lost) s += disc(h[0], h[1], u(3.6), HOLY.light, 0.4 * on * (k > 1 ? a : 1));
    else s += disc(h[0], h[1], u(3.2), HOLY.light, 0.3 * (1 - on));
    return s;
  };

  // ---- the kept ------------------------------------------------------------------------
  /** A maintained bond worn: the knot with the renderer's upkeep mote on the brass ring. @param {Pt} b */
  const kept = (b, ang = -TAU / 8, /** @type {{ flare?: number }} */ o = {}) =>
    merge(knot(b, { flare: o.flare ?? 0 }), upkeep(b, ang));
  /**
   * Holy Veil's end: the mote leaves the ring first (`k` 0..0.5, lifting 3 u
   * and fading), then the one pane lifts off the right shoulder softly
   * (`k` 0.5..1), the cleanse board's lift with no cast under it. Past 1
   * the body is bare. @param {Pt} b @param {number} k
   */
  const veilEnd = (b, k) => {
    const p = at(b, -TAU / 8, 1 + u(3.25) / R);
    let s = "";
    if (k < 0.5) {
      const q = k * 2;
      s += energyMote([p[0], p[1] - u(3) * q], 1 - q * 0.8, 1.1);
      s += knot(b, { k: 1 - q * 0.4 }).over;
    } else {
      const q = Math.min(1, (k - 0.5) * 2);
      s += knot(b, { k: 0.6 * (1 - q) }).over + K.paneLift(b, 1, q);
    }
    return s;
  };

  // ---- the pool kept -------------------------------------------------------------------
  /**
   * Vengeance worn: the vigil's pool left under the risen body, `left` 1..0
   * of the thirty seconds, narrowing from 10 u to 4 u and dimming, with a
   * thin warm edge (0.8 u, the edge tone, no white) that narrows with it and
   * does not dim: on the heavenly floor the pour itself is nearly the
   * floor's colour, and the edge is what carries the draining to the eye.
   * Not the flash ring, nothing landed. When it is dry the renderer's death
   * is the whole end. @param {Pt} b
   */
  const poolKept = (b, left = 1) => {
    const w = 4 + 6 * left;
    const p = K.feet(b);
    const rx = u(w) * 1.3 + R * 0.4;
    return (
      K.pool(b, w, 0.25 + 0.55 * left) +
      `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(rx)}" ry="${f(rx * 0.4)}" fill="none" stroke="${HOLY.edge}" stroke-width="${f(u(0.8))}" stroke-opacity="0.75"/>`
    );
  };

  // ---- the five Smiting worn marks -----------------------------------------------------
  /** The statuses board's hand disc place, the right hand 0.85 r out and 0.1 r down. @param {Pt} b */
  const discPlace = (b) => /** @type {Pt} */ ([b[0] + R * 0.85, b[1] + R * 0.1]);
  /**
   * Judge's Insight: the hand disc with a blade of light held up and in
   * from it, 7 u toward the body's upper right (0.62 r, -0.66 r), inside
   * the rim, edged, no motes and no flare ever (the wire carries no per-swing
   * tell). `k` forms it, `a` fades it. @param {Pt} b
   */
  const bladeHand = (b, k = 1, a = 1) => {
    const h = discPlace(b);
    const on = Math.min(1, k);
    const r = R * 0.3 * on;
    let s =
      disc(h[0], h[1], r, HOLY.edge, a) +
      disc(h[0], h[1], r * 0.72, HOLY.gold, a) +
      disc(h[0], h[1], r * 0.38, HOLY.light, a);
    if (on > 0.3) {
      const q = Math.min(1, (on - 0.3) / 0.7);
      const from = /** @type {Pt} */ ([h[0] - r * 0.3, h[1] - r * 0.85]);
      const to = /** @type {Pt} */ ([b[0] + R * 0.62, b[1] - R * 0.66]);
      s += edgedLine(
        [from, [from[0] + (to[0] - from[0]) * q, from[1] + (to[1] - from[1]) * q]],
        u(2.2),
        a,
        0.4,
      );
    }
    return /** @type {Mark} */ ({ under: "", over: s });
  };
  /**
   * Holy Wrath: four broad thorns at the diagonals, from 1.04 r to r+5,
   * gold with the edge and a white heart. None flares: the trigger's frame
   * holds the Monk and the attacker, never the bearer, so the answer is the
   * judgement ray on the attacker alone. `k` raises them, `a` fades them.
   * @param {Pt} b
   */
  const wrathThorns = (b, k = 1, a = 1) => {
    let s = "";
    const tip = (R + u(5)) / R;
    for (let i = 0; i < 4; i++) {
      const ang = TAU / 8 + (i * TAU) / 4;
      const reach = 1.04 + (tip - 1.04) * Math.min(1, k);
      const tri = /** @type {Pt[]} */ ([
        at(b, ang - 0.3, 1.04),
        at(b, ang + 0.3, 1.04),
        at(b, ang, reach),
      ]);
      s += poly(tri, HOLY.edge, a) + poly(shrink(tri, 0.6), HOLY.gold, a);
    }
    return /** @type {Mark} */ ({ under: "", over: s });
  };
  /**
   * Judge's Intervention: the reversal's pane stood on end before the
   * chest, 0.25 r wide and 0.5 r tall, gold with the edge and a glint.
   * `flare` whites it as its end beat begins (the bearer's end on `spentBy`
   * or `endedBySwing`; the trigger's own frame has no bearer); `shatter`
   * 0..1 is the rest of that end, five splinters. @param {Pt} b
   */
  const tallPane = (b, k = 1, flare = 0, shatter = 0, rnd = () => 0.5) => {
    const c = /** @type {Pt} */ ([b[0], b[1] - R * 0.3]);
    if (shatter > 0)
      return /** @type {Mark} */ ({
        under: "",
        over: K.splinters(c, 5, 6 + shatter * 8, rnd, 1 - shatter * 0.8),
      });
    const w = R * 0.25 * Math.min(1, k),
      h = R * 0.5 * Math.min(1, k);
    const pts = /** @type {Pt[]} */ ([
      [c[0] - w, c[1]],
      [c[0], c[1] - h],
      [c[0] + w, c[1]],
      [c[0], c[1] + h],
    ]);
    let s =
      poly(pts, HOLY.edge, 1) + poly(shrink(pts, 0.78), flare > 0 ? HOLY.core : HOLY.light, 0.95);
    s += line(
      [
        [c[0] - w * 0.3, c[1] + h * 0.5],
        [c[0] + w * 0.2, c[1] - h * 0.55],
      ],
      HOLY.core,
      u(0.9),
      0.95,
    );
    if (flare > 0) s += disc(c[0], c[1], h * 1.3, HOLY.light, 0.35 * flare);
    return /** @type {Mark} */ ({ under: "", over: s });
  };
  /** The pendulum's pivot over the head, radii from the centre (r+2.8 u at r 14), and the rod's length in radii. */
  const PIVOT_AT = 1.2;
  const ROD = 0.82;
  /** The rod's swing from straight down, rad: the bob hangs over a shoulder, inside the rim. */
  const SWING = 0.73;
  /**
   * Balthazar's Pendulum: an edged gold rod from a pivot over the head
   * hanging down to a bob over a shoulder, inside the rim, `swing` -1..1
   * which side it hangs: -1 the left at rest, 1 the blow side as it turns. `flare` whites the
   * bob the instant the knockdown turns. `k` lets it down from the pivot,
   * `a` fades it. @param {Pt} b
   */
  const pendulum = (b, k = 1, flare = 0, swing = -1, a = 1) => {
    const top = at(b, -TAU / 4, PIVOT_AT);
    const on = Math.min(1, k);
    const bob = /** @type {Pt} */ ([
      top[0] + Math.sin(SWING * swing) * R * ROD,
      top[1] + Math.cos(SWING * swing) * R * ROD,
    ]);
    const end = /** @type {Pt} */ ([
      top[0] + (bob[0] - top[0]) * on,
      top[1] + (bob[1] - top[1]) * on,
    ]);
    let s = disc(top[0], top[1], u(1.6), HOLY.edge, a) + disc(top[0], top[1], u(0.9), HOLY.gold, a);
    s += edgedLine([top, end], u(1.6), a, 0.3);
    const r = R * 0.16 * on;
    s +=
      disc(end[0], end[1], r, HOLY.edge, a) +
      disc(end[0], end[1], r * 0.68, flare > 0 ? HOLY.core : HOLY.gold, a);
    if (flare > 0) s += disc(end[0], end[1], r * 2.6, HOLY.light, 0.35 * flare);
    return /** @type {Mark} */ ({ under: "", over: s });
  };
  /**
   * Defender's Zeal on the foe: the statuses board's brand, the stain
   * under the feet and a glyph in the hex slot, a chevron pointing up with
   * a mote over it (Energy, upward to the Monk). `k` forms it. It never
   * flares: the trigger's frame holds the Monk and no hit, so the hand mote
   * at the Monk is the whole beat. @param {Pt} b
   */
  const zealBrand = (b, k = 1) => {
    const c = slot(b);
    const g = R * 0.3 * Math.min(1, k);
    const w = u(1.8);
    let s = "";
    s += edgedLine(
      [
        [c[0] - g * 0.85, c[1] + g * 0.75],
        [c[0], c[1] - g * 0.15],
        [c[0] + g * 0.85, c[1] + g * 0.75],
      ],
      w,
      1,
      0.3,
    );
    s += edgedPoly(
      [
        [c[0] - g * 0.3, c[1] - g * 0.55],
        [c[0] + g * 0.3, c[1] - g * 0.55],
        [c[0], c[1] - g * 1.05],
      ],
      1,
      HOLY.gold,
    );
    return /** @type {Mark} */ ({ under: stain(b, k), over: s });
  };

  // ---- the counted rays ----------------------------------------------------------------
  /** The fan's radius round the foe's feet, u. */
  const FAN = 5;
  /**
   * Signet of Mystic Wrath: `n` (1..4) 3.5 u rays landing in a fan round
   * the foe `t`'s feet at `FAN` u, the judgement ray's width, one flash
   * ring under them. `n` is `casterEnchantments`, drawn 0..4 for layout and
   * never read as damage: at 0 the caller draws the plain strike or nothing.
   * `k` is the beat. @param {Pt} t @param {number} n @param {number} k
   */
  const countedRays = (t, n, k = 1) => {
    const m = Math.max(0, Math.min(4, Math.round(n)));
    if (m === 0) return "";
    let s = K.flashRing(t, FAN + 3, k > 1 ? Math.max(0, 2 - k) : 1);
    for (let i = 0; i < m; i++) {
      const ang = m === 1 ? -TAU / 4 : TAU / 2 + 0.6 + ((TAU - 1.2) * i) / (m - 1) - TAU / 4;
      const p = /** @type {Pt} */ ([
        t[0] + Math.cos(ang) * u(FAN),
        t[1] + Math.sin(ang) * u(FAN) * 0.5,
      ]);
      s += K.holyRay(p, 3.5, 40, k);
    }
    return s;
  };

  return {
    ...K,
    sign: P.sign,
    circle: P.circle,
    MOTE_RISE,
    PIVOT_AT,
    ROD,
    SWING,
    FAN,
    energyMote,
    handMote,
    kept,
    veilEnd,
    poolKept,
    discPlace,
    bladeHand,
    wrathThorns,
    tallPane,
    pendulum,
    zealBrand,
    countedRays,
  };
};
