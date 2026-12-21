// The Ranger's bond vocabulary: board O of the Ranger slice of #5273
// (Call of Haste, Call of Protection, Symbiotic Bond, Otyugh's Cry,
// Predatory Bond, Strike as One, Run as One, Heket's Rampage, Tiger's Fury
// and Bestial Fury: the five shouts on the pet, the elite shout at a foe
// and the four stances). It stacks on board N's strike kit
// (`steel-strike-vocab.mjs`), through it on boards M, L and A to K, down to
// `steel-study-vocab.mjs`, and borrows the Warrior's shout kit
// (`steel-signet-vocab.mjs`, C2: the bark, the renderer's ring and chevron) by
// name for the reads apart.
//
// The one idea the ten share: THE RANGER CALLS AND THE BEAST ANSWERS. A
// shout is the Ranger's voice landing on the pet; a stance is the Ranger's
// body taking on the beast. Everything is tawny, board M's family colour,
// and nothing is new in silhouette: each mark is one of the family's
// shapes (a paw, a claw rake, a fang, a drop) put on a body's rim.
//   - the CALL, the cast of a pet shout: C2's bark in tawny, a short arc
//     riding the renderer's shout ring on its front toward `hits[0]`, the
//     pet, leaving with the ring. Toward the named foe for Strike as One,
//     with the elite hairline.
//   - the COLLAR, the standing look of a pet shout: a tawny band across the
//     pet's neck, lit on top, worn for the status's length, drawn once per
//     body. A PENDANT hangs from it at the throat, one per call worn, from
//     the first sorted status id: the spur (Haste), the plate (Protection),
//     the link (Symbiotic Bond), the fang (Otyugh's Cry), the drop
//     (Predatory Bond). At 1 px/u the collar alone is the read, "under a
//     call"; the icon tells the five apart.
//   - the FANG, Strike as One's worn mark on the Ranger: one tawny hooked
//     tooth on the rim's front, gold-rimmed, for the status's length.
//   - the FEED, Predatory Bond's payoff: the drop glyph rising at the
//     Ranger's chest on a hit with `healed`, 400 ms.
//   - the PRINTS, Run as One's worn mark: two paw prints at the back of the
//     renderer's stance band, long and lit while `moving`, folded to one
//     flat print while the body stands (board L's moving read). The pet
//     wears the same.
//   - the RAKES, the fury stances' worn mark: claw rakes on the band's
//     front, three parallel for Heket's Rampage, two crossed for Tiger's
//     Fury and Bestial Fury (one look, told apart by icon).
// Every mark stays inside its body's r+8, the bar line, and the collar is
// held under the pet's bar. Everything is in game units through `u`, so
// one kit draws every zoom.

import { f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelSignetVocab } from "./steel-signet-vocab.mjs";
import { steelStrikeVocab } from "./steel-strike-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {"haste" | "protection" | "symbiotic" | "otyugh" | "predatory"} Call */

/**
 * The kit at `S` px per game unit.
 * @param {number} S
 */
export const steelBondVocab = (S) => {
  const K = steelStrikeVocab(S);
  const W = steelSignetVocab(S);
  const { u, BODY, POUNCE, PET_R, add, on, rot, OUT } = K;
  const T = POUNCE.tawny,
    TL = POUNCE.tawnyLit,
    TD = POUNCE.tawnyDark,
    GOLD = POUNCE.elite;

  /** The reach limit over a body of radius `r`, r+8, in u, a hair inside. */
  const reach = (/** @type {number} */ r) => r + 7.6;
  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  /** A thick stroke with a dark outline under it. @param {Pt[]} pts @param {number} w @param {number} [a] */
  const stroke = (pts, w, a = 1, fill = T) =>
    line(pts, TD, u(w + 1.2), a) + line(pts, fill, u(w), a);
  /** Points on an arc round `c` at `r` u from `a0` to `a1`. @param {Pt} c @param {number} r @param {number} a0 @param {number} a1 */
  const arc = (c, r, a0, a1, n = 9) =>
    Array.from({ length: n }, (_, i) => on(c, u(r), a0 + ((a1 - a0) * i) / (n - 1)));

  /**
   * The call: C2's bark in tawny. A short arc riding the renderer's shout
   * ring (`shoutedFrom`, r+2 growing 40 u over 300 ms) on its front toward
   * `v`, lit on its leading edge, leaving with the ring; `k` 0..1 is the
   * ring's age. `elite` adds the gold hairline inside (Strike as One).
   * @param {Pt} c the shouter's feet @param {Pt} v toward the body it names @param {number} k
   * @param {{ elite?: boolean, r?: number }} [o] `r` the shouter's radius, a body's
   */
  const call = (c, v, k, o = {}) => {
    const r = (o.r ?? BODY) + 2 + 40 * k;
    const a = ang(v);
    const span = 0.42 - 0.12 * k;
    const alpha = 1 - k * 0.4;
    let s = stroke(arc(c, r, a - span, a + span), 3.2, alpha);
    s += line(arc(c, r + 1.5, a - span * 0.9, a + span * 0.9), TL, u(0.9), alpha);
    if (o.elite) s += line(arc(c, r - 1, a - span * 0.8, a + span * 0.8), GOLD, u(0.6), alpha);
    return s;
  };

  /**
   * A pendant glyph at `p`, `size` u tall, hanging screen-down. The five
   * calls' tokens: the spur a short slanted stroke, the plate a small
   * shield, the link two rings, the fang a hooked tooth, the drop a drop.
   * `fx` is the pet's facing, so the glyph leans with the head.
   * @param {Pt} p @param {Call} kind
   */
  const pendant = (p, kind, fx = 1, size = 2.6, a = 1) => {
    const h = size;
    switch (kind) {
      case "haste":
        return stroke(
          [add(p, [-fx * 0.4, -1], u(h * 0.3)), add(p, [fx * 0.5, 1], u(h * 0.5))],
          1.1,
          a,
        );
      case "protection": {
        const pts = /** @type {Pt[]} */ ([
          add(p, [-1, -1], u(h * 0.45)),
          add(p, [1, -1], u(h * 0.45)),
          add(p, [1, 0], u(h * 0.45)),
          add(p, [0, 1], u(h * 0.55)),
          add(p, [-1, 0], u(h * 0.45)),
        ]);
        return poly(
          pts,
          T,
          a,
          `stroke="${TD}" stroke-width="${f(u(0.6))}" stroke-linejoin="round"`,
        );
      }
      case "symbiotic": {
        const ring = (/** @type {Pt} */ q) =>
          `<circle cx="${f(q[0])}" cy="${f(q[1])}" r="${f(u(h * 0.3))}" fill="none" stroke="${TD}" stroke-width="${f(u(1.3))}" stroke-opacity="${f(a)}"/>` +
          `<circle cx="${f(q[0])}" cy="${f(q[1])}" r="${f(u(h * 0.3))}" fill="none" stroke="${T}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(a)}"/>`;
        return ring(add(p, [0, -1], u(h * 0.22))) + ring(add(p, [0, 1], u(h * 0.3)));
      }
      case "otyugh": {
        const pts = /** @type {Pt[]} */ ([
          add(p, [-1, -1], u(h * 0.4)),
          add(p, [1, -1], u(h * 0.4)),
          add(p, [fx * 0.35, 1], u(h * 0.6)),
        ]);
        return (
          poly(pts, T, a, `stroke="${TD}" stroke-width="${f(u(0.6))}" stroke-linejoin="round"`) +
          line([pts[0], pts[2]], TL, u(0.5), a)
        );
      }
      default: {
        const tip = add(p, [0, -1], u(h * 0.55));
        const b = add(p, [0, 1], u(h * 0.1));
        const pts = /** @type {Pt[]} */ ([
          tip,
          add(b, [1, -1], u(h * 0.3)),
          add(b, [1, 0.6], u(h * 0.3)),
          add(b, [0, 1], u(h * 0.36)),
          add(b, [-1, 0.6], u(h * 0.3)),
          add(b, [-1, -1], u(h * 0.3)),
        ]);
        return (
          poly(pts, T, a, `stroke="${TD}" stroke-width="${f(u(0.6))}" stroke-linejoin="round"`) +
          line([add(b, [-0.5, -0.2], u(h * 0.2)), add(b, [-0.3, 0.5], u(h * 0.2))], TL, u(0.5), a)
        );
      }
    }
  };

  /** The pet's neck in its local frame, x along its facing `fx`, y screen-down, in u. */
  const NECK_X = 6.6;
  const NECK_TOP = -8.4;
  const NECK_BOT = 0.8;

  /**
   * The collar: the standing look of every pet shout, a tawny band across
   * the pet's neck, lit on top, worn for the status's length and drawn
   * once per body (board L's rule: each look paints only when its own
   * status id is the first call in `worn`). `worn` are the calls on the
   * body, sorted; each hangs a pendant at the throat, strung aft. Inside
   * the pet's r+8 and under its bar.
   * @param {Pt} p the pet's feet @param {number} fx +1 facing east @param {Call[]} worn
   */
  const collar = (p, fx, worn, a = 1) => {
    const q = (/** @type {number} */ x, /** @type {number} */ y) =>
      /** @type {Pt} */ ([p[0] + u(fx * x), p[1] + u(y)]);
    let s = stroke([q(NECK_X, NECK_TOP), q(NECK_X + 0.3, NECK_BOT)], 2.2, a);
    s += line([q(NECK_X - 0.7, NECK_TOP + 0.4), q(NECK_X - 0.4, NECK_TOP + 3.4)], TL, u(0.7), a);
    worn.slice(0, 5).forEach((kind, i) => {
      s += pendant(q(NECK_X + 0.4 - i * 3.6, NECK_BOT + 4), kind, fx, 3.2, a);
    });
    return s;
  };

  /**
   * The fang: Strike as One's worn mark on the Ranger, one tawny hooked
   * tooth standing on the rim's front toward `v`, gold-rimmed, from r+1.5
   * to r+6.5, for the status's length. @param {Pt} c @param {Pt} v the facing
   */
  const fang = (c, v, a = 1) => {
    const a0 = ang(v);
    const base = on(c, u(BODY + 1.5), a0);
    const side = rot(v, Math.PI / 2);
    const tip = add(on(c, u(BODY + 6.5), a0), side, u(1.2));
    const pts = /** @type {Pt[]} */ ([add(base, side, u(-2)), add(base, side, u(2)), tip]);
    return (
      poly(pts, T, a, `stroke="${TD}" stroke-width="${f(u(0.8))}" stroke-linejoin="round"`) +
      line([pts[1], tip], GOLD, u(0.6), a) +
      line([pts[0], tip], TL, u(0.5), a)
    );
  };

  /**
   * The feed: Predatory Bond's payoff on the Ranger, the drop glyph rising
   * from the chest to the brow over 400 ms (`k` 0..1), fading out. Under
   * the bar line. @param {Pt} c the Ranger's feet
   */
  const feed = (c, k = 0.4) => {
    const p = add(c, [0, -1], u(4 + 7 * k));
    return pendant(p, "predatory", 1, 6, 1 - k * 0.7);
  };

  /**
   * One paw print at `p`, `size` u long, toes toward `v`: a pad and three
   * toes, tawny with a dark outline. @param {Pt} p @param {Pt} v
   */
  const print = (p, v, size = 3.2, a = 1, lit = false) => {
    const side = rot(v, Math.PI / 2);
    const padC = add(p, v, u(-size * 0.15));
    let s = `<ellipse cx="${f(padC[0])}" cy="${f(padC[1])}" rx="${f(u(size * 0.34))}" ry="${f(u(size * 0.3))}" fill="${T}" fill-opacity="${f(a)}" stroke="${TD}" stroke-width="${f(u(0.5))}" transform="rotate(${f((ang(v) * 180) / Math.PI)} ${f(padC[0])} ${f(padC[1])})"/>`;
    for (const off of [-0.3, 0, 0.3]) {
      const t = add(add(p, v, u(size * 0.42 - Math.abs(off) * size * 0.3)), side, u(off * size));
      s += `<circle cx="${f(t[0])}" cy="${f(t[1])}" r="${f(u(size * 0.16))}" fill="${lit ? TL : T}" fill-opacity="${f(a)}" stroke="${TD}" stroke-width="${f(u(0.4))}"/>`;
    }
    return s;
  };

  /**
   * The prints: Run as One's worn mark on the renderer's stance band, at the
   * band's back. Moving, two prints at r+4.6 either side of the way it
   * goes, toes lit; standing, one print on the band behind the facing. The pet wears the same, on its own band (`r` its radius).
   * @param {Pt} c @param {Pt} v the way it moves, or faces while it stands
   * @param {{ moving?: boolean, r?: number, a?: number }} [o]
   */
  const prints = (c, v, o = {}) => {
    const r = o.r ?? BODY;
    const back = /** @type {Pt} */ ([-v[0], -v[1]]);
    const side = rot(back, Math.PI / 2);
    const a = o.a ?? 1;
    if (!(o.moving ?? false)) return print(add(c, back, u(r + 4.2)), v, 4, a);
    let s = "";
    for (const off of [-3.2, 3.2]) {
      const p = add(add(c, back, u(r + 4.6)), side, u(off));
      s += print(p, v, 4.6, a, true);
    }
    return s;
  };

  /**
   * The rakes: the fury stances' worn mark, claw rakes on the band's front
   * toward `v`, from r+2.2 to r+6.8. `crossed` false is Heket's Rampage,
   * three parallel rakes 0.34 rad apart; true is Tiger's Fury and Bestial
   * Fury, two rakes crossing at r+4.5, one look for the twins.
   * `r` is the body's radius (board P puts them on the pet).
   * @param {Pt} c @param {Pt} v the facing @param {{ crossed?: boolean, a?: number, r?: number }} [o]
   */
  const rakes = (c, v, o = {}) => {
    const a0 = ang(v);
    const a = o.a ?? 1;
    const r = o.r ?? BODY;
    if (o.crossed ?? false) {
      let s = "";
      for (const d of [-1, 1]) {
        const p0 = on(c, u(r + 2.2), a0 + d * 0.26);
        const p1 = on(c, u(r + 6.8), a0 - d * 0.26);
        s += stroke([p0, p1], 1.6, a);
        s += line([K.lerp(p0, p1, 0.55), p1], TL, u(0.6), a);
      }
      return s;
    }
    let s = "";
    for (const d of [-0.34, 0, 0.34]) {
      const p0 = on(c, u(r + 2.2), a0 + d);
      const p1 = on(c, u(r + 6.8), a0 + d * 1.1);
      s += stroke([p0, p1], 1.6, a);
      s += line([K.lerp(p0, p1, 0.5), p1], TL, u(0.6), a);
    }
    return s;
  };

  /**
   * Each worn status's mark, `(c, v, moving, a)`, on the body that wears
   * it: `v` the facing, or the way it moves while `moving`. The pet's
   * collar is not here: it takes the pet's facing and the calls worn.
   * @type {Record<string, (c: Pt, v: Pt, moving?: boolean, a?: number) => string>}
   */
  const MARK = {
    "strike-as-one": (c, v, _m, a) => fang(c, v, a),
    "run-as-one": (c, v, m, a) => prints(c, v, { moving: m, a }),
    "hekets-rampage": (c, v, _m, a) => rakes(c, v, { a }),
    "tigers-fury": (c, v, _m, a) => rakes(c, v, { crossed: true, a }),
    "bestial-fury": (c, v, _m, a) => rakes(c, v, { crossed: true, a }),
  };

  /** The status id of each call, in the order the renderer sorts them. */
  const CALL_OF = /** @type {Record<string, Call>} */ ({
    "call-of-haste": "haste",
    "call-of-protection": "protection",
    "otyughs-cry": "otyugh",
    "predatory-bond": "predatory",
    "symbiotic-bond": "symbiotic",
  });

  return {
    ...K,
    SHOUT: W.SHOUT,
    bark: W.bark,
    shoutRing: W.shoutRing,
    shoutChevron: W.shoutChevron,
    band: K.band,
    OUT,
    PET_R,
    reach,
    call,
    pendant,
    collar,
    fang,
    feed,
    print,
    prints,
    rakes,
    MARK,
    CALL_OF,
  };
};
