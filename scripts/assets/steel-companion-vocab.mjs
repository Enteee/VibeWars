// The Steel companions vocabulary: Ranger board P (#5273), the care and the
// as One. The seven Beast Mastery skills of `type: "skill"`: Charm Animal
// (never cast), Comfort Animal, Revive Animal, Companionship and Heal as One
// (the heals and the raises), Rampage as One and Feral Aggression (the fury
// on the pet, Rampage on both bodies). It stacks on board O's
// `steel-bond-vocab.mjs` and adds the one idea the seven share: THE RANGER
// TENDS THE BEAST, AND THE BEAST RUNS WITH THE RANGER. A heal is the tend:
// the Ranger's hand passing across the body, a tawny band swept sideways
// with fur ticks left behind it, on whichever body the message says was
// healed. A raise is the rouse: the beast shaking itself up, a low tawny
// ring flung out at the feet with fur flecks. The as One is the hackles: a
// serrated ridge of raised fur along the spine, on both bodies. Feral
// Aggression is board O's fury rakes, worn by the pet. Everything is tawny
// and every shape is one the family already owns (a hand's pass, fur, a
// ridge, a claw). Nothing is drawn between the two bodies.
//
// Direction is the family's tell: the Monk's heal falls from above (board
// 3A's pour), the Ritualist's rises off the ground (board C's mend), the
// Ranger's goes across. Nothing else in the game heals sideways.
//
// Every function takes feet in panel px and sizes in game units through
// `u`, so one kit draws every zoom.

import { f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelBondVocab } from "./steel-bond-vocab.mjs";

/** @typedef {[number, number]} Pt */

/**
 * The kit at `S` px per game unit.
 * @param {number} S
 */
export const steelCompanionVocab = (S) => {
  const K = steelBondVocab(S);
  const { u, BODY, POUNCE, PET_R, add, on, rot, lerp } = K;
  const T = POUNCE.tawny,
    TL = POUNCE.tawnyLit,
    TD = POUNCE.tawnyDark,
    GOLD = POUNCE.elite;

  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  const clamp = (/** @type {number} */ k) => Math.max(0, Math.min(1, k));
  /** A thick stroke with a dark outline under it. @param {Pt[]} pts @param {number} w @param {number} [a] */
  const stroke = (pts, w, a = 1, fill = T) =>
    line(pts, TD, u(w + 1.2), a) + line(pts, fill, u(w), a);
  /** Fade for a beat's age `k`: whole to 1, gone by `end`. */
  const fadeOf = (/** @type {number} */ k, end = 1.6) =>
    k > 1 ? Math.max(0, 1 - (k - 1) / (end - 1)) : 1;
  /** The side of `v` that points up the screen, for teeth and ticks. @param {Pt} v */
  const upOf = (v) => {
    const s = rot(v, Math.PI / 2);
    return s[1] > 0 ? /** @type {Pt} */ ([-s[0], -s[1]]) : s;
  };

  /** The tend's length on a body of radius `r`: rim to rim and a hand past each. */
  const TEND_LEN = (/** @type {number} */ r) => 2 * r + 4;

  /**
   * The tend: a heal landed. The Ranger's hand passes across the body at
   * `c`, along `v`, over `len` u, in 400 ms (`k` 0..1), then fades out by
   * 1.6: a tawny band with a dark outline, bulging a hair up the screen,
   * the hand a lit point at its leading end, and fur ticks left behind it
   * every 4 u, leaning back off the band. On the pet `c` is the spine and
   * `v` runs head to tail (with the fur); on the Ranger `c` is the chest
   * and `v` her facing. Under the bar line on every body: the band sits
   * at the chest, never above the head.
   * @param {Pt} c the band's middle @param {Pt} v the way the hand goes
   * @param {number} len u @param {number} k @param {{ a?: number, elite?: boolean }} [o] `elite` lays the gold hairline along the band
   */
  const tend = (c, v, len, k, o = {}) => {
    const a = (o.a ?? 1) * fadeOf(k);
    if (a <= 0) return "";
    const kk = clamp(k);
    const up = upOf(v);
    const start = add(c, v, -u(len / 2));
    const n = 9;
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = (i / (n - 1)) * kk;
      pts.push(add(add(start, v, u(len) * t), up, u(1.6) * Math.sin(Math.PI * t)));
    }
    let s = stroke(pts, 2.4, a);
    s += line(pts.slice(-3), TL, u(1), a);
    if (o.elite) s += line(pts, GOLD, u(0.6), a);
    const hand = pts[n - 1];
    s += `<circle cx="${f(hand[0])}" cy="${f(hand[1])}" r="${f(u(1.7))}" fill="${TL}" fill-opacity="${f(a)}" stroke="${TD}" stroke-width="${f(u(0.6))}"/>`;
    const back = /** @type {Pt} */ ([-v[0], -v[1]]);
    for (let d = 3; d < len * kk - 3; d += 4) {
      const t = d / len;
      const p0 = add(add(start, v, u(d)), up, u(1.6) * Math.sin(Math.PI * t) + u(1.3));
      const p1 = add(add(p0, back, u(1.4)), up, u(1.8));
      s += line([p0, p1], TL, u(0.8), a * 0.9);
    }
    return s;
  };

  /**
   * The tend's cast at the hand: three fur ticks gathering into the hand
   * over the activation (`k` 0..1), from 5 u out to 1.5 u, 3 u long, and the hand
   * point forming. `v` is the facing. @param {Pt} h the hand @param {Pt} v
   * @param {number} k @param {number} [a]
   */
  const tendCast = (h, v, k, a = 1) => {
    const kk = clamp(k);
    const a0 = ang(v);
    let s = `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="${f(u(1.8))}" fill="${TL}" fill-opacity="${f(a * (0.25 + 0.75 * kk))}" stroke="${TD}" stroke-width="${f(u(0.5))}"/>`;
    for (const d of [-0.7, 0, 0.7]) {
      const r0 = 5 - 3.5 * kk;
      const p0 = on(h, u(r0 + 3), a0 + d);
      const p1 = on(h, u(r0), a0 + d);
      s += stroke([p0, p1], 1.3, a);
      s += line([lerp(p0, p1, 0.5), p1], TL, u(0.6), a);
    }
    return s;
  };

  /**
   * The rouse: a raise landed. The beast shakes itself up at `d` (its feet):
   * a low tawny ring flung out from the rim, r+1 to r+7 over 500 ms (the flecks too, never past r+7) (`k`
   * 0..1), its upper half lit, fading out by 1.6, and six fur flecks
   * thrown with it. Nothing on the body itself: the renderer stands it
   * up. The ring is flat on the ground, so it never nears the bar line.
   * @param {Pt} d the feet @param {number} k @param {{ r?: number, a?: number, elite?: boolean }} [o] `elite` lays the gold hairline on the lit arc
   */
  const rouse = (d, k, o = {}) => {
    const r = o.r ?? PET_R;
    const a = (o.a ?? 1) * fadeOf(k);
    if (a <= 0) return "";
    const kk = clamp(k);
    const rx = u(r + 1 + 6 * kk),
      ry = rx * 0.38;
    const c = /** @type {Pt} */ ([d[0], d[1] + u(2)]);
    let s = `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${TD}" stroke-width="${f(u(2.6))}" stroke-opacity="${f(a)}"/>`;
    s += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${T}" stroke-width="${f(u(1.4))}" stroke-opacity="${f(a)}"/>`;
    s += `<path d="M ${f(c[0] - rx)} ${f(c[1])} A ${f(rx)} ${f(ry)} 0 0 1 ${f(c[0] + rx)} ${f(c[1])}" fill="none" stroke="${TL}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(a)}"/>`;
    if (o.elite)
      s += `<path d="M ${f(c[0] - rx)} ${f(c[1])} A ${f(rx)} ${f(ry)} 0 0 1 ${f(c[0] + rx)} ${f(c[1])}" fill="none" stroke="${GOLD}" stroke-width="${f(u(0.4))}" stroke-opacity="${f(a)}"/>`;
    for (let i = 0; i < 6; i++) {
      const th = 0.3 + (i * Math.PI) / 3;
      const p = add(c, [Math.cos(th), Math.sin(th) * 0.5], u(r + 1.5 + 5.5 * kk));
      s += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(u(1.1))}" fill="${i % 2 ? TL : T}" fill-opacity="${f(a)}" stroke="${TD}" stroke-width="${f(u(0.4))}"/>`;
    }
    return s;
  };

  /**
   * The hackles: Rampage as One's worn mark, on both bodies. A ridge of
   * raised fur along the spine: a tawny band 1.4 u wide and 1.1 r long,
   * with four lit teeth standing 2.2 u up the screen off it. `k` under 1
   * is the land, the teeth rising; `moving` leans the teeth 1.1 u back.
   * On the pet (`r` PET_R) the ridge runs along `v`, from 0.25 r ahead of
   * `c` to 0.85 r behind it, 3.6 u up the screen from the feet, behind the
   * collar. A player's spine stands, so on a body the ridge runs across
   * the screen through `c`, 0.55 r either side, whatever `v` is, the
   * teeth up and the lean against `v`'s screen-x; the renderer lifts it
   * to the figure's shoulders, 1.7 r up from the feet (#5683). Inside r
   * on the pet; the lifted ridge's teeth top out at 1.7 r + 2.2 u, past
   * r+8 upward but under the head's crown and the bar line.
   * @param {Pt} c the body's centre on the spine @param {Pt} v the facing
   * @param {{ r?: number, k?: number, a?: number, moving?: boolean, elite?: boolean }} [o] `elite` lays the gold hairline along the ridge
   */
  const hackles = (c, v, o = {}) => {
    const r = o.r ?? BODY;
    const kk = clamp(o.k ?? 1);
    const a = o.a ?? 1;
    const pet = r === PET_R;
    /** The ridge's way: along the facing on the pet, across the screen on a standing body. */
    const w = pet ? v : /** @type {Pt} */ ([v[0] < 0 ? -1 : 1, 0]);
    const up = upOf(w);
    const back = /** @type {Pt} */ ([-w[0], -w[1]]);
    const p0 = add(c, w, u(r * (pet ? 0.25 : 0.55)));
    const p1 = add(c, back, u(r * (pet ? 0.85 : 0.55)));
    let s = stroke([p0, p1], 1.4, a);
    if (o.elite) s += line([p0, p1], GOLD, u(0.5), a);
    for (const t of [0.12, 0.37, 0.62, 0.87]) {
      const b = lerp(p0, p1, t);
      const base0 = add(b, w, u(0.9)),
        base1 = add(b, back, u(0.9));
      const apex = add(add(b, up, u(2.2 * kk)), back, (o.moving ?? false) ? u(1.1) : 0);
      s += poly(
        [base0, base1, apex],
        TL,
        a,
        `stroke="${TD}" stroke-width="${f(u(0.5))}" stroke-linejoin="round"`,
      );
    }
    return s;
  };

  /**
   * Each worn status's mark, `(c, v, moving, a)`, board O's table with the
   * two of this board. Rampage as One is on both bodies, with the pet's
   * radius when the body is the pet (the caller passes `r` through `c`'s
   * body: see the board's `wornOn`). Feral Aggression is the pet's only:
   * board O's crossed rakes at the pet's radius.
   * @type {Record<string, (c: Pt, v: Pt, moving?: boolean, a?: number, r?: number) => string>}
   */
  const MARK = {
    ...K.MARK,
    "rampage-as-one": (c, v, m, a, r) => hackles(c, v, { moving: m, a, r, elite: true }),
    "feral-aggression": (c, v, _m, a) => K.rakes(c, v, { crossed: true, a, r: PET_R }),
  };

  return { ...K, TEND_LEN, tend, tendCast, rouse, hackles, MARK };
};
