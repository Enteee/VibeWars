// The Assassin's Dagger Mastery kit for the #5273 study boards: board B, the
// duals (docs/art/5273-steel-duals-study.md). It stacks on board A's dagger
// kit (`steelDaggerVocab`: the dagger, the thrust, the shadow, the landing
// and its band rules, the opening, the answer, the reference dual, the
// spokes) and on Warrior J's block kit for the one guard flare it borrows.
// It adds only what the dual and the board's two elites need:
//
// - THE DUAL'S LAND: A's reference dual as drawn, both thrusts at once from
//   the main hand and the off hand meeting at one landing, the renderer's
//   gold star, no notch and no latch. The dual spends what the answer
//   closed; the role reads from two blades at once. Nothing here is new.
// - THE SECOND STAR: the one-or-two read. A dual is two strikes in one
//   message, and the frame counts them (`damage` 1 or 2) without saying
//   which hand's landed. Both blades are always drawn (the thrust is the
//   skill's); when the count is 2 a second gold star, the renderer's size,
//   sits 5 u further out along the landing's normal. One star, one strike.
// - THE PLEDGE: Fox's Promise worn. The two daggers at rest cast their
//   shadows on the floor, A's shadow in A's place under each blade, with the
//   elite's gold thread along the rim. THE BREAK: on her own miss (the
//   frame's `spentBy` or `endedBySwing`) each shadow is cut across and its
//   halves part along the blade, going. A run-out is the plain fade.
// - THE BLADES UP: Flashing Blades worn. Two daggers stood upright on the
//   stance band at the two flanks (J's places), points up, the gold hairline
//   along each. Its flare is J's `guardFlare` on a `"blocked"` beat, and its
//   COUNTER is A's thrust from the main hand to the attacker when the hand
//   is within the blade's reach (the blade and its blur, 24 u), the star
//   alone when it is not.
//
// Palette: nothing new is mixed. STEEL from A, SHADOW from board A, the
// elites' gold is A's hairline.

import { f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelBlockVocab } from "./steel-block-vocab.mjs";
import { steelDaggerVocab } from "./steel-dagger-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {import("./steel-dagger-vocab.mjs").Landing} Landing */

/** @param {number} S px per game unit */
export const steelDualVocab = (S) => {
  const D = steelDaggerVocab(S);
  const J = steelBlockVocab(S);
  const { u, BODY, STEEL, SHADOW, BLADE, dir, rot, add, on, lerp, hand, offHand, star, ang, dist } =
    D;

  /** How far from the landing a hand may be for the counter's thrust to be drawn: the blade and its blur, u. */
  const REACH = BLADE + 15;
  /** Where the second star sits past the renderer's: 5 u further out along the landing's normal. */
  const STAR_STEP = 5;
  /** The blades-up mark's places on the stance band: J's two flanks, 0.3 rad above level. */
  const FLANKS = [J.PLACES[0], J.PLACES[2]];

  const unit = (/** @type {number} */ a) => /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
  /** Points that lie in no body's band, grown by hw. @param {Pt[]} pts @param {Pt[]} bodies */
  const clearOf = (pts, bodies, hw = 0) =>
    pts.every((p) => !bodies.some((b) => D.inBand(p, b, hw)));

  // ---- the land --------------------------------------------------------------------

  /**
   * The second star: the renderer's gold star again, STAR_STEP u further out
   * along the landing's normal. Drawn when the targeted hit's `damage`
   * counts 2. @param {Landing} L
   */
  const secondStar = (L) => star(add(L.p, unit(L.a), u(4.2 + STAR_STEP)), u(2.6), STEEL.gold);

  /**
   * The dual's whole look at a hit: A's reference dual (both thrusts meeting
   * at one landing and the renderer's star), and the second star when
   * `count` is 2. `elite` is never set by a board-B dual (none is elite) and
   * is kept for D's and F's duals. Nothing when the landing clears no band.
   * @param {Pt} c @param {Pt} t
   * @param {{ count?: 1 | 2, others?: Pt[], k?: number, elite?: boolean }} [o]
   */
  const dualLand = (c, t, o = {}) => {
    const others = o.others ?? [];
    const L = D.landing(t, c, "main", others);
    if (!L.clear) return "";
    return (
      D.thrust(c, t, "main", { k: o.k, elite: o.elite, others, land: L }) +
      D.thrust(c, t, "off", { k: o.k, elite: o.elite, others, land: L }) +
      star(add(L.p, unit(L.a), u(4.2)), u(2.6), STEEL.gold) +
      ((o.count ?? 2) === 2 ? secondStar(L) : "")
    );
  };

  /**
   * A splash hit's stars: A's small star over the neighbour, and a second
   * beside it when that neighbour's own `damage` counts 2 (Death Blossom
   * splashes once per landed strike). @param {Pt} t the foe @param {Pt} n
   */
  const splashStars = (t, n, count = 2) =>
    D.splashBite(t, n) +
    (count === 2
      ? star(
          add(
            add(add(n, dir(n, t), u(BODY - 2)), [0, -1], u(2)),
            rot(dir(n, t), Math.PI / 2),
            u(4.2),
          ),
          u(1.8),
          STEEL.gold,
        )
      : "");

  // ---- Fox's Promise: the pledge -----------------------------------------------------

  /**
   * One rest dagger's shadow: the blade's silhouette as `dagger` holds it
   * (reversed along the forearm, point back and down), dropped 2.8 u down
   * the screen and squashed to half height about the hand, A's charcoal with
   * A's rim and, `elite`, the gold thread along the rim's long side. `split`
   * 0..1 cuts it across the middle and parts the halves along the blade.
   * @param {Pt} h the hand @param {Pt} a unit, hilt to point @param {Pt[]} bodies
   */
  const restShadow = (h, a, bodies, elite = true, split = 0) => {
    const flat = (/** @type {Pt} */ p) =>
      /** @type {Pt} */ ([p[0], h[1] + (p[1] - h[1]) * 0.5 + u(2.8)]);
    const hilt = flat(h);
    const tip0 = flat(add(h, a, u(BLADE)));
    const d = dir(hilt, tip0);
    const side = rot(d, Math.PI / 2);
    const tip = tip0;
    const len = dist(hilt, tip);
    if (!clearOf([hilt, tip, lerp(hilt, tip, 0.5)], bodies, u(1.2))) return "";
    const wide = u(1.9);
    const body = (
      /** @type {Pt} */ from,
      /** @type {Pt} */ to,
      /** @type {number} */ wf,
      /** @type {number} */ wt,
    ) =>
      poly(
        [add(from, side, wf), add(to, side, wt), add(to, side, -wt), add(from, side, -wf)],
        SHADOW.cast,
        0.96,
        `stroke="${SHADOW.rim}" stroke-width="${f(u(0.45))}" stroke-opacity="0.85" stroke-linejoin="round"`,
      );
    const thread = (
      /** @type {Pt} */ from,
      /** @type {Pt} */ to,
      /** @type {number} */ wf,
      /** @type {number} */ wt,
    ) =>
      elite
        ? line(
            [add(from, side, wf + u(0.2)), add(to, side, wt + u(0.2))],
            STEEL.eliteGold,
            u(0.5),
            1,
          )
        : "";
    if (split <= 0) {
      return body(hilt, tip, wide, u(0.5)) + thread(hilt, tip, wide, u(0.5));
    }
    const mid = lerp(hilt, tip, 0.5);
    const gap = u(1 + 5 * split);
    const m1 = add(mid, d, -gap);
    const m2 = add(mid, d, gap);
    const h1 = add(hilt, d, -gap);
    const t2 = add(tip, d, gap);
    const wm = wide * 0.5 + u(0.25);
    return (
      `<g opacity="${f(1 - 0.8 * split)}">` +
      body(h1, m1, wide, wm) +
      thread(h1, m1, wide, wm) +
      body(m2, t2, wm, u(0.5)) +
      thread(m2, t2, wm, u(0.5)) +
      `</g>` +
      (len > 0 ? star(mid, u(2.4 * (1 - 0.5 * split)), STEEL.spark, 0.9 - 0.6 * split, 6) : "")
    );
  };

  /**
   * The pledge: Fox's Promise worn. Both rest daggers' shadows on the floor
   * at the hips, the hands taken from `facing` as A's `hand` and `offHand`
   * take them from a target. Under the renderer's enchantment ring; ground
   * art, drawn under the body. @param {Pt} c @param {Pt} v the way it faces
   * @param {{ others?: Pt[] }} [o]
   */
  const pledge = (c, v, o = {}) => {
    const t = add(c, v, u(40));
    const bodies = [c, ...(o.others ?? [])];
    const main = hand(c, t);
    const off = offHand(c, t);
    const d = dir(c, t);
    return restShadow(main, rot(d, 2.5), bodies) + restShadow(off, rot(d, -2.5), bodies);
  };

  /**
   * The break: the pledge ended by the bearer's own miss (`spentBy` her
   * attack skill, or `endedBySwing`). Each shadow cut across the middle, the
   * halves parting along the blade, a spark at the cut, going; `k` 0..1 over
   * the end's 250 ms. @param {Pt} c @param {Pt} v @param {number} k
   * @param {{ others?: Pt[] }} [o]
   */
  const pledgeBreak = (c, v, k, o = {}) => {
    const t = add(c, v, u(40));
    const bodies = [c, ...(o.others ?? [])];
    const d = dir(c, t);
    return (
      restShadow(hand(c, t), rot(d, 2.5), bodies, true, Math.max(0.05, k)) +
      restShadow(offHand(c, t), rot(d, -2.5), bodies, true, Math.max(0.05, k))
    );
  };

  // ---- Flashing Blades: the blades up --------------------------------------------------

  /**
   * One dagger stood on the band: the grip on the band's line at `a`, the
   * blade straight up 9 u, the guard across, iron outline, steel core, A's
   * edge line and the gold hairline; drawn only when it lies in no band.
   * @param {Pt} c @param {number} a the place @param {Pt[]} bodies
   */
  const bladeUp = (c, a, bodies, elite = true) => {
    const grip = on(c, u(BODY + 1.85), a);
    const up = /** @type {Pt} */ ([0, -1]);
    const tip = add(grip, up, u(BLADE));
    const guard = add(grip, up, u(1.8));
    if (!clearOf([grip, tip, lerp(grip, tip, 0.5)], bodies, u(1.6))) return "";
    return (
      line([grip, tip], STEEL.iron, u(2.8), 1) +
      line([grip, tip], STEEL.steel, u(1.5), 1) +
      line([add(guard, [1, 0], u(2.2)), add(guard, [1, 0], -u(2.2))], STEEL.iron, u(1.3), 1) +
      line(
        [add(add(grip, up, u(2.6)), [1, 0], -u(0.4)), add(add(tip, up, -u(0.8)), [1, 0], -u(0.25))],
        STEEL.edge,
        u(0.5),
        0.95,
      ) +
      (elite
        ? line(
            [
              add(add(grip, up, u(2.6)), [1, 0], u(0.45)),
              add(add(tip, up, -u(0.8)), [1, 0], u(0.3)),
            ],
            STEEL.eliteGold,
            u(0.5),
            1,
          )
        : "") +
      `<circle cx="${f(grip[0])}" cy="${f(grip[1])}" r="${f(u(1.3))}" fill="${STEEL.iron}"/>`
    );
  };

  /**
   * The blades up: Flashing Blades worn. Two daggers upright on the stance
   * band at J's two flanks, whichever way the body faces: the stance stands
   * on the server's test ("while attacking"), which is not on the frame, so
   * the mark never dims. Over the renderer's stance band. @param {Pt} c
   * @param {{ others?: Pt[] }} [o]
   */
  const bladesUp = (c, o = {}) => {
    const bodies = [c, ...(o.others ?? [])];
    return FLANKS.map((a) => bladeUp(c, a, bodies)).join("");
  };

  /**
   * The flare: J's guard flare, A's guard spark and splinters on the place
   * nearest the attacker, on a `"blocked"` beat. @param {Pt} c @param {Pt} v toward the attacker
   * @param {Pt[]} [others]
   */
  const bladesFlare = (c, v, others = []) => J.guardFlare(c, v, others);

  /**
   * The counter: the `bearer-blocks` trigger's own message, one hit on the
   * attacker. When the main hand is within REACH of the landing, A's thrust
   * from it to the attacker with its shadow, and the renderer's star; past
   * that, the star alone (the frame has the hit; the blade does not reach).
   * @param {Pt} c the Assassin @param {Pt} t the attacker @param {{ others?: Pt[] }} [o]
   */
  const counter = (c, t, o = {}) => {
    const others = o.others ?? [];
    const L = D.landing(t, c, "main", others);
    if (!L.clear) return "";
    const s = star(add(L.p, unit(L.a), u(4.2)), u(2.6), STEEL.gold);
    if (dist(hand(c, t), L.p) > u(REACH)) return s;
    return D.thrust(c, t, "main", { others, land: L }) + s;
  };
  /** Whether the counter at `t` from `c` draws the thrust. @param {Pt} c @param {Pt} t */
  const inReach = (c, t) => dist(hand(c, t), D.landing(t, c).p) <= u(REACH);

  return {
    ...D,
    REACH,
    STAR_STEP,
    FLANKS,
    unit,
    clearOf,
    secondStar,
    dualLand,
    splashStars,
    restShadow,
    pledge,
    pledgeBreak,
    bladeUp,
    bladesUp,
    bladesFlare,
    counter,
    inReach,
    guardFlare: J.guardFlare,
    bracket: J.bracket,
    guardMark: J.guardMark,
    heldPoint: J.heldPoint,
    plate: J.plate,
    riposteOn: J.riposteOn,
    gladCounter: J.counter,
    ang,
  };
};
