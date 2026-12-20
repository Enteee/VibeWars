// The Steel venom vocabulary: Ranger slice of #5273, Wilderness Survival board
// H, poison, fire and gas: Poison Arrow, Incendiary Arrows, Apply Poison,
// Kindle Arrows, Ignite Arrows, Choking Gas, Poison Tip Signet and Antidote
// Signet. It stacks on board G's `steel-wild-vocab.mjs` (and through it
// board F's band marks, board E's quiver fletch and spark take, board C's
// rim rule, boards A to D's arrow, smear, strike and pin).
//
// What the eight add, and where it sits: THE RANGER'S ARROWS CARRY
// SOMETHING. Board A's arrow and strike are kept whole; board H puts a thing
// ON them, in the colour of the condition it becomes:
// - the venom, the renderer's poison-bubble green (#b4d62c, body-conditions
//   BUBBLE_COLOUR), the colour the mark hands over to. Three shapes for the
//   three poisons, apart by message only: the BURST (Poison Arrow, the
//   elite: three drops thrown back along the flight, gold-rimmed), the
//   SMEAR (Apply Poison's rider: one streak running down from the entry to
//   a drip, any weapon) and the TIP (Poison Tip Signet's rider: one bead in
//   an iron collar at the entry, the charge delivered);
// - the ember, the renderer's flame orange (#ffa657) with its pale tip
//   (#ffe890). Incendiary Arrows' EMBERS drift up off every foe it lit,
//   gold-ringed on the target; Kindle Arrows' KINDLE is one upright tongue
//   at the entry; Ignite Arrows' BURST RING is a ring thrown out with six
//   sparks, and three small embers on each adjacent foe. Burning Arrow's
//   brand (board A) stays the hot shaft and three tongues: a brand is on the
//   shaft, the embers are off it;
// - the gas, a grey-green puff (#a8c4b4 on #4a5e52) at the foe's near hand,
//   the hand that was casting: Choking Gas's interrupt. Board B's pin is
//   steel and sharp; the gas is soft and has no shaft;
// - the cleanse, a pale steel wipe down the Ranger's own body shedding iron
//   flecks: Antidote Signet. It tells no condition from another.
// Worn, the four preparations are board E's fletch at the quiver slot with a
// thing on the head: the DIPPED head (a venom drop off the tip), the KINDLED
// head (a tongue off the tip), the EMBER head (four embers round it) and the
// GASSED head (a puff behind it). Board E changes the head's steel; board H
// puts a colour on it. Poison Tip Signet is a `skill-effect` and wears the
// BEAD, a venom bead in an iron collar on the rim at the bow hand's side,
// board C's place; its cast gathers the bead at the grip, its end at the
// release breaks it off along `facing`. Antidote Signet's cast is the PHIAL
// in the hand, filling over the second.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelInterruptVocab } from "./steel-interrupt-vocab.mjs";
import { steelWildVocab } from "./steel-wild-vocab.mjs";

/** @typedef {[number, number]} Pt */

/**
 * @param {number} S px per game unit
 */
export const steelVenomVocab = (S) => {
  const W = steelWildVocab(S);
  /** Board B, for the pin the gas is read against; not in board G's stack. */
  const B = steelInterruptVocab(S);
  const {
    u,
    BODY,
    STEEL,
    ARROW,
    dir,
    rot,
    add,
    on,
    hand,
    entryOf,
    fletch,
    plainHead,
    take,
    offTop,
    RIM_IN,
    RIM_OUT,
    grip,
  } = W;
  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  const unit = (/** @type {number} */ a) => /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
  const clamp = (/** @type {number} */ k) => Math.max(0, Math.min(1, k));

  /** The venom's colours: the three cue colours the marks hand over to, the gas, the phial, and gold for the elites. */
  const VENOM = {
    venom: "#b4d62c",
    venomDark: "#4f6a14",
    ember: ARROW.flame,
    emberTip: ARROW.flameTip,
    char: "#3a2a22",
    gas: "#a8c4b4",
    gasDark: "#4a5e52",
    phial: STEEL.edge,
    collar: STEEL.iron,
    fleck: STEEL.steel,
    gold: STEEL.eliteGold,
  };

  // ---- the shapes ------------------------------------------------------------------

  /**
   * A venom drop: a bead with a tail along `-d`, `len` u long, edged dark
   * so it holds on grass. @param {Pt} p the bead @param {Pt} d the way it flies
   */
  const drop = (p, d, len = 3.2, r = 1.5, a = 1) => {
    const side = rot(d, Math.PI / 2);
    const tail = add(p, d, -u(len));
    return (
      poly([tail, add(p, side, u(r * 0.9)), add(p, side, -u(r * 0.9))], VENOM.venomDark, a) +
      disc(p[0], p[1], u(r + 0.5), VENOM.venomDark, a) +
      poly(
        [add(tail, d, u(0.6)), add(p, side, u(r * 0.6)), add(p, side, -u(r * 0.6))],
        VENOM.venom,
        a,
      ) +
      disc(p[0], p[1], u(r), VENOM.venom, a)
    );
  };

  /** An ember: a flame-orange dot with a pale core, `r` u. @param {Pt} p */
  const ember = (p, r = 1.3, a = 1) =>
    disc(p[0], p[1], u(r + 0.5), VENOM.char, a * 0.8) +
    disc(p[0], p[1], u(r), VENOM.ember, a) +
    disc(p[0], p[1], u(r * 0.45), VENOM.emberTip, a);

  /** A flame tongue standing `h` u off `b` along `d`, `w` u wide at its base. @param {Pt} b @param {Pt} d @param {number} h */
  const tongue = (b, d, h, w = 1.8, a = 0.95) => {
    const side = rot(d, Math.PI / 2);
    return (
      poly([add(b, side, -u(w)), add(b, d, u(h)), add(b, side, u(w))], VENOM.ember, a) +
      poly(
        [add(b, side, -u(w * 0.45)), add(b, d, u(h * 0.55)), add(b, side, u(w * 0.45))],
        VENOM.emberTip,
        a,
      )
    );
  };

  /**
   * A gas puff: three soft grey-green discs edged dark, `r` u across the
   * middle one, drifting `rise` u up. @param {Pt} p
   */
  const puff = (p, r = 3.2, rise = 0, a = 0.9) => {
    const c = add(p, [0, -1], u(rise));
    const parts = /** @type {Array<[Pt, number]>} */ ([
      [add(c, [1, 0], -u(r * 0.7)), r * 0.72],
      [add(c, [1, 0], u(r * 0.75)), r * 0.66],
      [add(c, [0, -1], u(r * 0.45)), r],
    ]);
    let s = "";
    for (const [q, rr] of parts) s += disc(q[0], q[1], u(rr + 0.6), VENOM.gasDark, a * 0.9);
    for (const [q, rr] of parts) s += disc(q[0], q[1], u(rr), VENOM.gas, a);
    return s;
  };

  // ---- the three poisons -----------------------------------------------------------

  /**
   * The burst: Poison Arrow's land, over board A's strike. Three venom drops
   * thrown back along the flight from the entry, the middle one farthest,
   * `k` 0..1 of the 500 ms; the elite's gold ring at the entry. The
   * renderer's bubbles take over after. @param {Pt} t @param {Pt} c
   */
  const burst = (t, c, k = 0.6, a = 1) => {
    const e = entryOf(t, c);
    const back = dir(t, c);
    let s =
      `<circle cx="${f(e[0])}" cy="${f(e[1])}" r="${f(u(5.2))}" fill="none" stroke="${VENOM.gold}" stroke-width="${f(u(0.9))}" stroke-opacity="${f(0.9 * a)}"/>` +
      disc(e[0], e[1], u(1.8), VENOM.venom, a);
    // off the shaft's axis both ways: the standing shaft's vanes are green too
    for (const [turn, reach] of /** @type {Array<[number, number]>} */ ([
      [-1.15, 6.5],
      [-0.6, 8.5],
      [0.6, 8.5],
      [1.15, 6.5],
    ])) {
      const d = rot(back, turn);
      const p = add(e, d, u(2.5 + reach * k));
      s += drop(p, d, 3.8, 1.8, a * (1 - 0.3 * k));
    }
    return s;
  };

  /**
   * The smear: Apply Poison's rider. One venom streak running down from the
   * entry, `k` 0..1 of its 500 ms, to a drip at its end. It knows nothing of
   * the weapon: it sits at the entry a sword's blow or an arrow made.
   * @param {Pt} t @param {Pt} c
   */
  const smear = (t, c, k = 0.7, a = 1) => {
    const e = entryOf(t, c);
    const len = u(2 + 6 * k);
    const end = add(e, [0, 1], len);
    return (
      line([e, end], VENOM.venomDark, u(3.2), a) +
      line([e, end], VENOM.venom, u(2), a) +
      drop(add(end, [0, 1], u(1.4)), [0, 1], 2.6, 1.8, a)
    );
  };

  /**
   * The tip: Poison Tip Signet's rider. One venom bead in an iron collar at
   * the entry, the charge the signet held on the rim delivered, with a
   * steel glint; 500 ms, still. @param {Pt} t @param {Pt} c
   */
  const tip = (t, c, a = 1) => {
    const e = entryOf(t, c);
    return (
      disc(e[0], e[1], u(3.6), VENOM.collar, a) +
      disc(e[0], e[1], u(2.6), VENOM.venom, a) +
      disc(e[0] - u(0.8), e[1] - u(0.9), u(0.7), STEEL.edge, a)
    );
  };

  // ---- the fires ---------------------------------------------------------------------

  /**
   * The embers: Incendiary Arrows' fire on a foe it lit (`burned`). Four
   * embers round the entry drifting up `k` 0..1 of the 500 ms; `elite`
   * rings the entry gold, the target's. No shaft: the brand is board A's.
   * @param {Pt} t @param {Pt} c
   */
  const embers = (t, c, k = 0.5, elite = false, a = 1) => {
    const e = entryOf(t, c);
    let s = elite
      ? `<circle cx="${f(e[0])}" cy="${f(e[1])}" r="${f(u(5.2))}" fill="none" stroke="${VENOM.gold}" stroke-width="${f(u(0.9))}" stroke-opacity="${f(0.9 * a)}"/>`
      : "";
    const spots = /** @type {Array<[number, number, number]>} */ ([
      [-3, 3, 1.5],
      [-1, 4.4, 1.8],
      [1.1, 2.6, 1.4],
      [2.8, 4.2, 1.65],
    ]);
    for (const [dx, dy, r] of spots) {
      const p = add(add(e, [1, 0], u(dx * 1.7)), [0, -1], u(dy + 4 * k));
      s += ember(p, r, a * (1 - 0.35 * k));
    }
    return s;
  };

  /**
   * The kindle: Kindle Arrows' rider on the struck foe. One upright tongue
   * at the entry, `k` 0..1 of its 400 ms, over a soft glow; the blow's own
   * fire type is not on the wire, so nothing else turns orange.
   * @param {Pt} t @param {Pt} c
   */
  const kindle = (t, c, k = 0.6, a = 1) => {
    const e = entryOf(t, c);
    const h = 8 + 5 * Math.sin(Math.PI * k);
    return (
      disc(e[0], e[1], u(4.6), VENOM.ember, 0.3 * a) +
      tongue(add(e, [0, 1], u(1.5)), [0, -1], h, 3, 0.95 * a) +
      ember(e, 1.5, a)
    );
  };

  /**
   * The burst ring: Ignite Arrows' rider on the struck foe. A flame ring
   * thrown out from the entry, r 3 to 8 u over `k`, six embers riding its
   * edge: the arrow's explosion. @param {Pt} t @param {Pt} c
   */
  const burstRing = (t, c, k = 0.6, a = 1) => {
    const e = entryOf(t, c);
    const r = u(3 + 5 * k);
    let s =
      `<circle cx="${f(e[0])}" cy="${f(e[1])}" r="${f(r)}" fill="none" stroke="${VENOM.char}" stroke-width="${f(u(2.4))}" stroke-opacity="${f(0.7 * a * (1 - 0.5 * k))}"/>` +
      `<circle cx="${f(e[0])}" cy="${f(e[1])}" r="${f(r)}" fill="none" stroke="${VENOM.ember}" stroke-width="${f(u(1.4))}" stroke-opacity="${f(0.95 * a * (1 - 0.5 * k))}"/>` +
      ember(e, 1.4, a);
    for (let i = 0; i < 6; i++) {
      const p = on(e, r + u(1.6), -Math.PI / 2 + (i * Math.PI) / 3 + 0.3);
      s += ember(p, 1.1, a * (1 - 0.4 * k));
    }
    return s;
  };

  /**
   * The splash: Ignite Arrows' fire on an adjacent foe. Three small embers
   * at its chest rising `k`, no ring: the explosion reached it, the arrow
   * did not. @param {Pt} t @param {Pt} from the struck foe
   */
  const splash = (t, from, k = 0.6, a = 1) => {
    const e = entryOf(t, from);
    let s = "";
    for (const [dx, dy, r] of /** @type {Array<[number, number, number]>} */ ([
      [-2.2, 1.6, 1.05],
      [0.4, 3, 1.25],
      [2.4, 1.2, 0.95],
    ])) {
      s += ember(add(add(e, [1, 0], u(dx)), [0, -1], u(dy + 3.5 * k)), r, a * (1 - 0.35 * k));
    }
    return s;
  };

  // ---- the gas -----------------------------------------------------------------------

  /** The foe's near hand, board B's `pinAt`: a quarter turn round the rim from the chest, the hand that casts. @param {Pt} t @param {Pt} c */
  const nearHand = (t, c) => add(t, rot(dir(t, c), 1.05), u(BODY + 1));

  /**
   * The gas: Choking Gas's interrupt on a foe whose spell it cut. A puff at
   * the foe's near hand (board B's pin place, the hand that was casting),
   * rising `k` 0..1 of its 500 ms and thinning. No shaft, no spark: the
   * pin is steel, the gas is soft. @param {Pt} t @param {Pt} c
   */
  const gas = (t, c, k = 0.5, a = 1) =>
    puff(nearHand(t, c), 3.6 + 0.8 * k, 2.5 * k, a * (1 - 0.45 * k));

  // ---- the heads: board E's fletch with a thing on the head -----------------------------

  /** @typedef {(tip: Pt, d: Pt, side: Pt) => string} Head */

  /** The dipped head: the plain head with a venom drop hanging off its tip. Apply Poison. @type {Head} */
  const dippedHead = (tp, d, side) =>
    plainHead(tp, d, side) +
    poly(
      [
        add(tp, d, -u(1.6)),
        add(add(tp, d, -u(2.6)), side, u(1.2)),
        add(add(tp, d, -u(2.6)), side, -u(1.2)),
      ],
      VENOM.venomDark,
      1,
    ) +
    drop(add(tp, d, u(1.4)), d, 2.4, 1.2);
  /** The kindled head: the plain head with one tongue standing off its tip. Kindle Arrows. @type {Head} */
  const kindledHead = (tp, d, side) =>
    plainHead(tp, d, side) + tongue(add(tp, d, u(0.3)), d, 4.2, 1.4);
  /** The ember head: the plain head with four embers round it. Ignite Arrows. @type {Head} */
  const emberHead = (tp, d, side) => {
    const base = add(tp, d, -u(1.6));
    return (
      plainHead(tp, d, side) +
      ember(add(base, side, u(2.6)), 0.95) +
      ember(add(base, side, -u(2.6)), 0.95) +
      ember(add(add(tp, d, u(1.2)), side, u(1.4)), 0.8) +
      ember(add(add(tp, d, u(1.4)), side, -u(1.3)), 0.8)
    );
  };
  /** The gassed head: a puff behind the plain head, the head showing through. Choking Gas. @type {Head} */
  const gassedHead = (tp, d, side) =>
    puff(add(tp, d, -u(1.2)), 2.2, 0, 0.85) + plainHead(tp, d, side);

  /**
   * The four tokens at a point, `(c, t, o) => svg`, board E's shape: the
   * worn mark at the quiver slot, the take's heart and the reads-apart row.
   * @type {Record<string, (c: Pt, t: Pt, o?: { at?: Pt, a?: number }) => string>}
   */
  const TOKEN_H = {
    "apply-poison": (c, t, o = {}) => fletch(c, t, dippedHead, o),
    "kindle-arrows": (c, t, o = {}) => fletch(c, t, kindledHead, o),
    "ignite-arrows": (c, t, o = {}) => fletch(c, t, emberHead, o),
    "choking-gas": (c, t, o = {}) => fletch(c, t, gassedHead, o),
  };
  const TOKEN = { ...W.TOKEN, ...TOKEN_H };

  /**
   * A skill's take at `k` of its 2 s cast: board E's spark at the grip with
   * the token lit in its heart over the last third. None of the four is an
   * elite. @param {string} id @param {Pt} c @param {Pt} t @param {number} k
   */
  const takeOf = (id, c, t, k) => {
    const tok = TOKEN[id];
    if (tok === undefined) return "";
    return take(
      c,
      t,
      k,
      (at, a) =>
        `<g transform="translate(${f(at[0])} ${f(at[1])}) scale(0.6) translate(${f(-at[0])} ${f(-at[1])})">${tok(c, t, { at, a })}</g>`,
      W.ELITE.has(id),
    );
  };

  // ---- Poison Tip Signet: the bead -------------------------------------------------------

  /** Where the bead rides: the rim at the bow hand's side, 0.9 rad off `facing`, slid off the top. */
  const BEAD_TURN = 0.9;
  const BEAD_HALF = 0.2;
  /** The bead's face at `p`: an iron collar, the venom bead, a steel glint. @param {Pt} p */
  const beadAt = (p, a = 1, k = 1) =>
    disc(p[0], p[1], u(2.7 * k), VENOM.collar, a) +
    disc(p[0], p[1], u(1.8 * k), VENOM.venom, a) +
    disc(p[0] - u(0.5 * k), p[1] - u(0.6 * k), u(0.5 * k), STEEL.edge, a);
  /**
   * The bead: Poison Tip Signet worn, on the rim at the bow hand's side
   * (board C's place, inside the body's edge), clear of the beak at the
   * front, the seal at the off-hand side and the quiver slot behind.
   * @param {Pt} c @param {Pt} v the way it faces
   */
  const bead = (c, v, a = 1) => {
    const a0 = offTop(ang(v) + BEAD_TURN, BEAD_HALF);
    return beadAt(on(c, u((RIM_IN + RIM_OUT) / 2), a0), a);
  };
  /**
   * The gather: Poison Tip Signet's 1 s cast. At the grip, where the
   * arrowhead would be nocked, the venom bead swelling from a speck over
   * `k` while the iron collar closes onto it from r+4. `stopped` draws
   * nothing. @param {Pt} c @param {Pt} t @param {number} k
   */
  const beadGather = (c, t, k = 0.6) => {
    const g = grip(c, t);
    const kk = clamp(k);
    const ring = u(2.7 + 4 * (1 - kk));
    return (
      `<circle cx="${f(g[0])}" cy="${f(g[1])}" r="${f(ring)}" fill="none" stroke="${VENOM.collar}" stroke-width="${f(u(1.2))}" stroke-opacity="0.9"/>` +
      disc(g[0], g[1], u(0.5 + 1.3 * kk), VENOM.venom, 1) +
      (kk > 0.85 ? disc(g[0] - u(0.5), g[1] - u(0.6), u(0.5), STEEL.edge, 1) : "")
    );
  };
  /**
   * The break: the bead broken off the rim along `facing` by the release
   * that spent it (`endedBySwing` or `spentBy`), 250 ms, `k` 0..1: the
   * collar left dark on the rim, the bead flying 3 to 12 u out with two
   * venom flecks, fading. Nothing bridges the flight. @param {Pt} c @param {Pt} v
   */
  const beadBreak = (c, v, k = 0.5) => {
    const a0 = offTop(ang(v) + BEAD_TURN, BEAD_HALF);
    const p = on(c, u((RIM_IN + RIM_OUT) / 2), a0);
    const a = 1 - 0.5 * k;
    let s = disc(p[0], p[1], u(2.7), VENOM.collar, 0.9 * (1 - k));
    // thrown out past the bow hand, a little off facing, so the bow does not hide it
    const out = rot(v, 0.75);
    const fly = add(p, out, u(4 + 12 * k));
    s += drop(fly, out, 4.5, 2.3, a);
    for (const sg of [-1, 1]) {
      const d = rot(out, sg * 0.45);
      s += disc(...add(p, d, u(2 + 7 * k)), u(1.1), VENOM.venom, a);
    }
    return s;
  };

  // ---- Antidote Signet: the phial and the cleanse -----------------------------------------

  /**
   * The phial: Antidote Signet's 1 s cast, in the hand. An iron-outlined
   * bottle, 4 u by 5.5 u with a short neck, filling pale from the bottom
   * over `k`. `stopped` draws nothing; at `released` it is empty, the press
   * with nothing to take. @param {Pt} c @param {Pt} t @param {number} k
   */
  const phial = (c, t, k = 0.6) => {
    const h = add(hand(c, t), rot(dir(c, t), 0.55), u(2.5));
    const w = u(6),
      hh = u(8),
      neck = u(2.4),
      nh = u(2.4);
    const x = h[0] - w / 2,
      y = h[1] - hh / 2;
    const fill = clamp(k) * hh;
    let s = `<rect x="${f(x - u(0.7))}" y="${f(y - u(0.7))}" width="${f(w + u(1.4))}" height="${f(hh + u(1.4))}" rx="${f(u(1.8))}" fill="${STEEL.steel}"/>`;
    s += `<rect x="${f(h[0] - neck / 2 - u(0.7))}" y="${f(y - nh - u(0.3))}" width="${f(neck + u(1.4))}" height="${f(nh + u(0.8))}" fill="${STEEL.steel}"/>`;
    s += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(hh)}" rx="${f(u(1.2))}" fill="${STEEL.ironDark}"/>`;
    s += `<rect x="${f(h[0] - neck / 2)}" y="${f(y - nh)}" width="${f(neck)}" height="${f(nh + u(0.4))}" fill="${STEEL.ironDark}"/>`;
    if (fill > 0)
      s += `<rect x="${f(x + u(0.3))}" y="${f(y + hh - fill)}" width="${f(w - u(0.6))}" height="${f(fill)}" rx="${f(u(0.8))}" fill="${VENOM.phial}" fill-opacity="0.92"/>`;
    s += line(
      [
        [x + u(1), y + u(1)],
        [x + u(1), y + hh - u(1)],
      ],
      STEEL.edge,
      u(0.5),
      0.6,
    );
    return s;
  };
  /**
   * The cleanse: Antidote Signet with something taken (`removedIds`
   * non-empty). A pale steel wipe sweeping down the Ranger's own body over
   * `k` of its 250 ms, inside `bounds`, shedding three iron flecks each
   * side as it goes. One cleanse whatever it took: the flecks are iron,
   * never a condition's colour. @param {Pt} c
   */
  const cleanse = (c, k = 0.5) => {
    const r = u(BODY - 1);
    const dy = -r + 2 * r * clamp(k);
    const half = Math.sqrt(Math.max(0, r * r - dy * dy));
    const y = c[1] + dy;
    let s = line(
      [
        [c[0] - half, y],
        [c[0] + half, y],
      ],
      VENOM.phial,
      u(1.8),
      0.95,
    );
    s += line(
      [
        [c[0] - half, y + u(1.6)],
        [c[0] + half, y + u(1.6)],
      ],
      VENOM.phial,
      u(0.7),
      0.5,
    );
    for (let i = 0; i < 3; i++) {
      const ky = clamp(k - 0.12 * (i + 1));
      if (ky <= 0) continue;
      const yy = c[1] - r + 2 * r * ky;
      const out = u(2 + 5 * (k - ky) * 4);
      for (const sg of [-1, 1]) {
        const hx = Math.sqrt(Math.max(0, r * r - (yy - c[1]) ** 2));
        s += disc(
          c[0] + sg * (hx + out),
          yy + u(1.5),
          u(1.2),
          VENOM.fleck,
          0.9 - 0.6 * (k - ky) * 3,
        );
      }
    }
    return s;
  };

  /** The worn tokens that are not stances, board G's plus the bead. @type {Record<string, (c: Pt, v: Pt, a?: number) => string>} */
  const WORN = { ...W.WORN, "poison-tip-signet": (c, v, a) => bead(c, v, a) };

  return {
    ...W,
    VENOM,
    drop,
    ember,
    tongue,
    puff,
    burst,
    smear,
    tip,
    embers,
    kindle,
    burstRing,
    splash,
    nearHand,
    pin: B.pin,
    pinAt: B.pinAt,
    gas,
    dippedHead,
    kindledHead,
    emberHead,
    gassedHead,
    TOKEN_H,
    TOKEN,
    takeOf,
    BEAD_TURN,
    beadAt,
    bead,
    beadGather,
    beadBreak,
    phial,
    cleanse,
    WORN,
    unit,
  };
};
