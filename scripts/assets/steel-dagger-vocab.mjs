// The Assassin's Dagger Mastery kit for the #5273 study boards: board A, the
// chain (docs/art/5273-steel-daggers-study.md). It stacks on the Warrior's
// whole Steel kit through `steelSlashVocab` (A's edge, bite, parry, glint and
// speed; D's opener and the cues; E's crit and unstance; H's slash and vein;
// I's twin pass) and adds only what the dagger needs:
//
// - THE DAGGER in each hand, 9 u, half a sword, reversed at rest.
// - THE THRUST: the blade at full stretch along the line from the hand to the
//   landing, three blur strokes behind its hilt, and under it THE SHADOW: the
//   blade's own silhouette dropped flat on the floor, hard-edged, unlit, the
//   figure's charcoal `#24262e`, rimmed in A's steel edge so it holds on the
//   hall. The shadow is the Assassin's accent, in that one place.
// - THE OPENING: the lead's land, a charcoal notch cut into the foe's rim at
//   the landing with lit lips, beside the renderer's gold star. A still for
//   the strike's life, never held.
// - THE ANSWER: the off-hand's land, the same notch with a steel latch laid
//   across its mouth: the answer closes what its own hit proves was open.
// - THE DUAL, a plain reference for board B: both thrusts at once meeting at
//   one point, no notch, no latch.
// - THE SPOKES: Jungle Strike's splash, flat charcoal spokes from the foe's
//   feet to each neighbour the frame lists as a hit.
//
// The main hand is A's `hand` (0.55 rad right of the line), the off hand A's
// `offHand` (0.75 rad left); the landing is A's chest point turned toward the
// flank in 0.1 rad steps until it and the blade's tip lie in no bar band
// (#5652's `overBand`: everything over a body's r+8 line within its column,
// r+8 either side, open upward), and the blade, the blur and the shadow are
// cut where they would enter one. When no turn clears the landing, the band
// wins and nothing of ours is drawn: the renderer's own pieces carry the hit.
//
// Palette: nothing new is mixed. STEEL from A; the shadow is the figure's
// cloth; elites take A's gold hairline.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelSlashVocab } from "./steel-slash-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {"main" | "off"} Hand */
/** @typedef {{ p: Pt, a: number, turned: number, clear: boolean }} Landing */

/** @param {number} S px per game unit */
export const steelDaggerVocab = (S) => {
  const V = steelSlashVocab(S);
  const { u, BODY, STEEL, dir, rot, add, on, lerp, hand, offHand, star } = V;

  /** The accent: the blade's cast shadow, hard-edged and unlit, rimmed in A's edge. */
  const SHADOW = { cast: "#24262e", rim: STEEL.edge };
  /** The renderer's attack-skill arc, SKILL_ARC_COLOUR (arena-snapshot.ts). */
  const ARC = "#ff8a3d";
  /** The blade, u: half of A's sword. */
  const BLADE = 9;
  /**
   * The bar band over a body, #5652's `overBand` (steel-vocab.ts): everything
   * over the r+8 line (`lineY`) within the body's column, r+8 (`COLUMN`)
   * either side, with no top: the health bar sits some 30 u higher still.
   */
  const BAND_LINE = BODY + 8;
  const COLUMN = BODY + 8;

  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  /** Whether `p`, grown by `hw` px, lies over body `b`'s r+8 line in its column. @param {Pt} p @param {Pt} b */
  const inBand = (p, b, hw = 0) =>
    Math.abs(p[0] - b[0]) <= u(COLUMN) + hw && p[1] - hw <= b[1] - u(BAND_LINE);
  /** @param {Pt} p @param {Pt[]} bodies */
  const inAnyBand = (p, bodies, hw = 0) => bodies.some((b) => inBand(p, b, hw));
  /** The hand a thrust comes from. @param {Pt} c @param {Pt} t @param {Hand} which */
  const handOf = (c, t, which) => (which === "off" ? offHand(c, t) : hand(c, t));

  /**
   * The landing: where the dagger meets the foe. A's chest point (r-3 in
   * from the rim on the caster's side, 3 u up), turned about the foe's
   * centre in 0.1 rad steps until it lies in no body's bar band: the
   * shorter way round of the two, at most 2.2 rad either way, as #5652's
   * `clearingTurn` tries both ways for the sword's edge. `clear` is false
   * when neither way clears, and the lead, the answer and the dual then
   * draw nothing. The hand plays no part, so the answer lands where the
   * lead opened. @param {Pt} t the foe @param {Pt} c the Assassin
   * @param {Hand} [_which] unused, kept for the callers' shape
   * @param {Pt[]} [others] neighbours whose bands count
   * @returns {Landing}
   */
  const landing = (t, c, _which = "main", others = []) => {
    const bodies = [c, t, ...others];
    const a0 = ang(dir(t, c));
    const at = (/** @type {number} */ a) => add(on(t, u(BODY - 3), a), [0, -1], u(3));
    /** The steps that clear going `sign`-wise, or Infinity. */
    const steps = (/** @type {number} */ sign) => {
      for (let i = 0; i <= 22; i++) {
        if (!inAnyBand(at(a0 + sign * 0.1 * i), bodies, u(1.5))) return i;
      }
      return Infinity;
    };
    const right = steps(-1); // -0.1 rad turns toward the right of the line between the bodies
    const left = steps(1);
    const n = Math.min(right, left);
    if (n === Infinity) return { p: at(a0), a: a0, turned: 0, clear: false };
    const a = a0 + (right <= left ? -0.1 : 0.1) * n;
    return { p: at(a), a, turned: 0.1 * n, clear: true };
  };

  /**
   * The farthest point from `from` toward `to` before a bar band, sampled
   * every 1/24 of the way; `from` itself when the first step is already in
   * one. @param {Pt} from @param {Pt} to @param {Pt[]} bodies
   */
  const reach = (from, to, bodies, hw = 0) => {
    let last = from;
    for (let i = 1; i <= 24; i++) {
      const p = lerp(from, to, i / 24);
      if (inAnyBand(p, bodies, hw)) break;
      last = p;
    }
    return last;
  };

  /**
   * The dagger at rest in a hand, reversed along the forearm as the figure
   * holds it (#5171): the point back and down, a short guard, the grip at
   * the hand. `dim` is a foe's. @param {Pt} c @param {Pt} t @param {Hand} which
   */
  const dagger = (c, t, which, dim = false) => {
    const h = handOf(c, t, which);
    const d = dir(c, t);
    const a = rot(d, which === "main" ? 2.5 : -2.5);
    const tip = add(h, a, u(BLADE));
    const guard = add(h, a, u(1.6));
    const side = rot(a, Math.PI / 2);
    return (
      line([h, tip], STEEL.iron, u(2.6), 1) +
      line([h, tip], dim ? STEEL.foeSteel : STEEL.steel, u(1.3), 1) +
      line([add(guard, side, u(2)), add(guard, side, -u(2))], STEEL.iron, u(1.3), 1) +
      disc(h[0], h[1], u(1.4), STEEL.iron, 1)
    );
  };

  /**
   * Where a thrust lies: its landing, the blade's direction (hilt to tip),
   * how far it swung and how much of the blade shows. The blade points from
   * the hand to the landing. When its hilt or its blur would lie in a bar
   * band (the foe north of the Assassin, mostly), the blade is turned about
   * the landing toward the landing's inward normal, so its hilt stays
   * outside the foe on the flank the landing turned to, in 0.1 rad steps
   * (#5549's rule for the chop), until it is clear; if 2 rad do not clear
   * it, it keeps the line and is cut at the band. @param {Pt} c @param {Pt} t
   * @param {Hand} [which] @param {Pt[]} [others] @param {Landing} [land]
   * @returns {{ land: Landing, h: Pt, d: Pt, swung: number, hilt: Pt, shown: number }}
   */
  const plan = (c, t, which = "main", others = [], land) => {
    const bodies = [c, t, ...others];
    const h = handOf(c, t, which);
    const L = land ?? landing(t, c, which, others);
    const tip = L.p;
    let d = dir(h, tip);
    const clear = (/** @type {Pt} */ dd) => {
      const hilt = add(tip, dd, -u(BLADE));
      const tail = add(hilt, dd, -u(13));
      return (
        !inAnyBand(hilt, bodies, u(1.6)) &&
        !inAnyBand(lerp(tip, hilt, 0.5), bodies, u(1.6)) &&
        !inAnyBand(tail, bodies, u(1)) &&
        !inAnyBand(lerp(hilt, tail, 0.5), bodies, u(1))
      );
    };
    let swung = 0;
    if (!clear(d)) {
      const a0 = ang(d);
      const aG = L.a + Math.PI; // the inward normal at the landing: the hilt outside the foe
      let delta = aG - a0;
      while (delta > Math.PI) delta -= 2 * Math.PI;
      while (delta < -Math.PI) delta += 2 * Math.PI;
      const step = 0.1 * Math.sign(delta || 1);
      for (let i = 1; i <= 20; i++) {
        const dd = /** @type {Pt} */ ([Math.cos(a0 + step * i), Math.sin(a0 + step * i)]);
        if (clear(dd)) {
          d = dd;
          swung = Math.abs(step * i);
          break;
        }
      }
    }
    const hilt = reach(tip, add(tip, d, -u(BLADE)), bodies, u(1.6));
    return { land: L, h, d, swung, hilt, shown: dist(tip, hilt) / u(BLADE) };
  };

  /**
   * The thrust: the blade at full stretch, its tip at the landing, the hilt
   * 9 u back along the line from the hand; three blur strokes behind the
   * hilt (STEEL.motion); and the shadow under it, the blade and its travel
   * dropped 2.8 u down the screen and squashed to half height, charcoal
   * with the steel rim. The blade swings clear of bar bands by `plan`, and
   * blade, blur and shadow stop where they would still enter one. `k` 0..1
   * is the strike's life, the blur fading with it; `elite` lays the gold
   * hairline along the blade's back.
   * @param {Pt} c @param {Pt} t @param {Hand} [which]
   * @param {{ k?: number, elite?: boolean, others?: Pt[], land?: Landing, noShadow?: boolean }} [o]
   */
  const thrust = (c, t, which = "main", o = {}) => {
    const others = o.others ?? [];
    const bodies = [c, t, ...others];
    const P = plan(c, t, which, others, o.land);
    if (!P.land.clear) return "";
    const { h, d, hilt, shown } = P;
    const tip = P.land.p;
    const side = rot(d, Math.PI / 2);
    const k = o.k ?? 1;
    let s = "";
    // the shadow: the blade and its travel, hand to landing, on the floor
    if (!o.noShadow) {
      const flat = (/** @type {Pt} */ p) =>
        /** @type {Pt} */ ([p[0], tip[1] + (p[1] - tip[1]) * 0.5 + u(2.8)]);
      const sTip = flat(tip);
      const back = P.swung > 0 ? add(tip, d, -u(BLADE + 12)) : add(h, d, -u(3));
      const sHilt = reach(sTip, flat(back), bodies, u(1.4));
      const sd = dir(sTip, sHilt);
      const ss = rot(sd, Math.PI / 2);
      const wide = Math.min(1, dist(sTip, sHilt) / dist(sTip, flat(back))) * u(1.8);
      if (dist(sTip, sHilt) > u(1.5))
        s += poly(
          [sTip, add(sHilt, ss, wide), add(sHilt, ss, -wide)],
          SHADOW.cast,
          0.96,
          `stroke="${SHADOW.rim}" stroke-width="${f(u(0.45))}" stroke-opacity="0.85" stroke-linejoin="round"`,
        );
    }
    // the blur behind the hilt, three strokes, fading with the strike
    const blurA = 0.85 * (1 - 0.6 * k);
    for (const [off, len, a] of [
      [0, 12, blurA],
      [1.6, 8.5, blurA * 0.7],
      [-1.6, 8.5, blurA * 0.7],
    ]) {
      const from = add(add(hilt, side, u(off)), d, -u(1));
      const to = reach(from, add(from, d, -u(len * (0.6 + 0.4 * shown))), bodies, u(0.6));
      if (dist(from, to) > u(1)) s += line([from, to], STEEL.motion, u(0.9), a);
    }
    // the blade
    if (shown > 0.08) {
      const guard = add(hilt, d, u(1.4));
      s +=
        line([hilt, tip], STEEL.iron, u(3), 1) +
        line([hilt, tip], STEEL.steel, u(1.7), 1) +
        line(
          [add(add(hilt, d, u(1)), side, -u(0.45)), add(add(tip, d, -u(0.8)), side, -u(0.3))],
          STEEL.edge,
          u(0.55),
          0.95,
        );
      if (shown > 0.3)
        s += line([add(guard, side, u(2.2)), add(guard, side, -u(2.2))], STEEL.iron, u(1.4), 1);
      if (o.elite)
        s += line(
          [add(add(hilt, d, u(1)), side, u(0.5)), add(add(tip, d, -u(0.8)), side, u(0.35))],
          STEEL.eliteGold,
          u(0.5),
          1,
        );
    }
    return s;
  };

  /**
   * The notch at a landing: a charcoal wedge cut 5.4 u wide at the rim and
   * 4.8 u deep into the body, its two lips lit in A's edge. Internal to the
   * opening and the answer. @param {Landing} L @param {Pt} t
   */
  const notch = (L, t, elite = false) => {
    const out = /** @type {Pt} */ ([Math.cos(L.a), Math.sin(L.a)]);
    const side = rot(out, Math.PI / 2);
    const mouth = add(L.p, out, u(3));
    const ml = add(mouth, side, u(2.7));
    const mr = add(mouth, side, -u(2.7));
    const deep = add(L.p, out, -u(1.8));
    return {
      ml,
      mr,
      deep,
      mouth,
      out,
      side,
      svg:
        poly(
          [ml, mr, deep],
          SHADOW.cast,
          1,
          `stroke="${STEEL.iron}" stroke-width="${f(u(0.5))}" stroke-linejoin="round"`,
        ) +
        line([ml, deep], STEEL.edge, u(0.7), 0.95) +
        line([mr, deep], STEEL.edge, u(0.7), 0.95) +
        (elite
          ? line([add(ml, out, u(0.7)), add(mr, out, u(0.7))], STEEL.eliteGold, u(0.6), 1)
          : ""),
    };
  };

  /**
   * The opening: the lead's land. The renderer's gold star at the rim, then
   * the notch: the dark cut opened in the foe where the dagger went in,
   * nothing left in it. A still for the strike's life. @param {Pt} t @param {Pt} c
   * @param {{ elite?: boolean, others?: Pt[], land?: Landing, which?: Hand }} [o]
   */
  const opening = (t, c, o = {}) => {
    const L = o.land ?? landing(t, c, o.which ?? "main", o.others ?? []);
    if (!L.clear) return "";
    const n = notch(L, t, o.elite);
    return star(add(n.mouth, n.out, u(1.2)), u(2.6), STEEL.gold) + n.svg;
  };

  /**
   * The answer: the off-hand's land. The same notch, redrawn from this hit
   * alone, and a steel latch laid level across its mouth, 8.4 u, iron-edged:
   * the answer closes the opening its own hit proves was there. Elite: the
   * gold hairline along the latch. @param {Pt} t @param {Pt} c
   * @param {{ elite?: boolean, others?: Pt[], land?: Landing }} [o]
   */
  const answer = (t, c, o = {}) => {
    const L = o.land ?? landing(t, c, "off", o.others ?? []);
    if (!L.clear) return "";
    const n = notch(L, t);
    const a = add(n.mouth, n.side, u(4.2));
    const b = add(n.mouth, n.side, -u(4.2));
    return (
      star(add(n.mouth, n.out, u(1.2)), u(2.6), STEEL.gold) +
      n.svg +
      line([a, b], STEEL.iron, u(2.6), 1) +
      line([a, b], STEEL.steel, u(1.3), 1) +
      line([add(a, n.side, -u(0.8)), add(b, n.side, u(0.8))], STEEL.edge, u(0.5), 0.95) +
      (o.elite
        ? line([add(a, n.out, u(1.1)), add(b, n.out, u(1.1))], STEEL.eliteGold, u(0.6), 1)
        : "")
    );
  };

  /**
   * The plain reference dual, for board B: both thrusts at once, main and
   * off, meeting at one landing, the gold star, no notch and no latch.
   * @param {Pt} c @param {Pt} t @param {{ others?: Pt[], k?: number }} [o]
   */
  const dual = (c, t, o = {}) => {
    const L = landing(t, c, "main", o.others ?? []);
    if (!L.clear) return "";
    return (
      thrust(c, t, "main", { ...o, land: L }) +
      thrust(c, t, "off", { ...o, land: L }) +
      star(add(L.p, [Math.cos(L.a), Math.sin(L.a)], u(4.2)), u(2.6), STEEL.gold)
    );
  };

  /**
   * Jungle Strike's splash: a flat charcoal spoke from the foe's feet to
   * each neighbour's near rim, 6 u wide at the foe and 3 u at the neighbour,
   * rimmed, and a small gold star where each arrives. Ground art: it goes
   * under the bodies. @param {Pt} t the foe @param {Pt[]} hits the neighbours
   */
  const spokes = (t, hits) => {
    let s = "";
    for (const n of hits) {
      const d = dir(t, n);
      const side = rot(d, Math.PI / 2);
      const from = add(t, d, u(BODY - 2));
      const to = add(n, d, -u(BODY + 1));
      s += poly(
        [
          add(from, side, u(3)),
          add(to, side, u(1.5)),
          add(to, side, -u(1.5)),
          add(from, side, -u(3)),
        ],
        SHADOW.cast,
        0.96,
        `stroke="${SHADOW.rim}" stroke-width="${f(u(0.45))}" stroke-opacity="0.85" stroke-linejoin="round"`,
      );
    }
    return s;
  };
  /** The small star on a splash hit, over the body. @param {Pt} t @param {Pt} n */
  const splashBite = (t, n) =>
    star(add(add(n, dir(n, t), u(BODY - 2)), [0, -1], u(2)), u(1.8), STEEL.gold);

  /**
   * The renderer's attack-skill arc, for context: orange, 6 u wide, r+6
   * outside the attacker on the foe's side, 0.2 s (arena-snapshot.ts
   * SKILL_ARC_WIDTH, SWING_FLASH_GAP). @param {Pt} c @param {Pt} t
   */
  const skillArc = (c, t) => {
    const a0 = ang(dir(c, t));
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 10; i++) pts.push(on(c, u(BODY + 9), a0 - 0.6 + (1.2 * i) / 10));
    return line(pts, ARC, u(6), 0.55);
  };

  return {
    ...V,
    SHADOW,
    ARC,
    BLADE,
    ang,
    dist,
    inBand,
    handOf,
    landing,
    plan,
    dagger,
    thrust,
    opening,
    answer,
    dual,
    spokes,
    splashBite,
    skillArc,
  };
};
