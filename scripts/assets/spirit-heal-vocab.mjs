// The Spirit family's HAND-HEAL kit, Restoration board E (#5598): the eight
// heals of Restoration Magic left after boards C and D, Draw Spirit and
// Cautery Signet (Ritualist slice of #5273). It chains on board D's kit
// (`spirit-ash-vocab.mjs`), and through it on C's, B's and A's, and adds:
//
//   - the HAND CAST: ash gathers into the reaching hand; no urn forms there
//     (board D's cast fills the off hand and shuts a lid);
//   - the HAND RUN, the Ritualist's own heal: ash spills off the reaching
//     hand to the ground at the caster's feet, runs low along the floor to
//     the ally and climbs it as board C's mend. The spout from the hand to
//     the ground is the tell against a spirit's thread (board C, from the
//     spirit's feet) and the settle (board D, from nowhere, at the feet);
//   - the PRICE (Spirit Light, Flesh of My Flesh): board D's take read at
//     the caster, its flakes leaning into the run;
//   - the BOON LIGHT (Wielder's Boon): the climb forks to the weapon hand;
//   - the GRIP CLEANSE (Mending Grip): one condition drops off the weapon
//     hand, where board C's cleanse lifts two off the shoulders;
//   - the MIRROR (Ghostmirror Light): a second run turns back beside the
//     first and climbs the caster;
//   - the DRAIN (Spirit Transfer): the take at a spirit's feet, the run from
//     there to the ally, the climb;
//   - the ARRIVAL (Draw Spirit): a spirit stands up out of gathered ash
//     beside the caster, no stake and nothing from the air;
//   - the SEAR (Cautery Signet): the cleared conditions char at the chest.
//
// Nothing here recolours a board A to D look. Everything is drawn at `S`
// px per unit from the kit's own `u`.

import { disc, line } from "./skill-signature-study-lib.mjs";
import { spiritAshVocab } from "./spirit-ash-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./spirit-study-vocab.mjs").Kind} Kind */

/** The other professions' heals, drawn only to read apart from. */
const OTHER = {
  darkRim: "#8d74a8",
  darkMaroon: "#a04458",
};

export const spiritHealVocab = (/** @type {number} */ S) => {
  const V = spiritAshVocab(S);
  const {
    u,
    SPIRIT,
    TAU,
    BODY,
    dir,
    step,
    perp,
    at,
    along,
    ellipse,
    flake,
    ashDrift,
    ashGather,
    chest,
    hem,
    hand,
    handOf,
    clamp,
    mend,
    take,
    spirit,
  } = V;

  /** A point on the curve `p0`, `p1`, `p2` at `k`. @param {Pt} p0 @param {Pt} p1 @param {Pt} p2 @param {number} k */
  const quad = (p0, p1, p2, k) => along(along(p0, p1, k), along(p1, p2, k), k);

  /**
   * The ground at a body's foot toward `d`, where a run starts or ends:
   * `k` body radii out from the centre.
   * @param {Pt} b @param {Pt} d @param {number} [k]
   */
  const footOf = (b, d, k = 0.9) => step(b, d, u(BODY) * k);

  /** The bar line over a body, r+8, where nothing of the kit may reach. */
  const BAR = BODY + 8;
  /** How far under the bar line the cast's core point stays, in units. */
  const CAST_CLEAR = 0.8;
  /** The cast's core point radius at the land, in units. */
  const CAST_CORE = 3.2;

  /**
   * The reaching hand for the cast and the spout: board A's `handOf`, but
   * held no higher than r+8 less the core point and its clearance, so that
   * a cast at an ally up the screen keeps the hand under the bar line.
   * The clamp is measured by the board (its r+8 check).
   * @param {Pt} c @param {Pt} d
   */
  const castHand = (c, d) => {
    const h = handOf(c, d);
    return /** @type {Pt} */ ([h[0], Math.max(h[1], c[1] - u(BAR - CAST_CORE - CAST_CLEAR))]);
  };

  // ---- the run, shared by the hand heal, the mirror and the drain -------------------------

  /**
   * Ash runs low along the ground from `g0` to `g1`, `reach` of the way: the
   * dark trail, the flakes on it, the core head where it has arrived. Board
   * C's thread without its start; the callers say where it starts.
   * @param {Pt} g0 @param {Pt} g1 @param {number} reach @param {Rnd} rnd @param {number} a @param {boolean} rimmed
   */
  const run = (g0, g1, reach, rnd, a, rimmed) => {
    if (reach <= 0) return "";
    const side = perp(dir(g0, g1));
    let s = line([g0, along(g0, g1, reach)], SPIRIT.ashDark, u(1.6), 0.35 * a);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n;
      const p = step(along(g0, g1, k), side, (rnd() - 0.5) * u(4));
      const r = u(1.7 + rnd() * 1.0);
      if (k <= reach) s += flake(p, r, rnd, 0.9 * a, rimmed);
    }
    if (reach >= 1) s += disc(g1[0], g1[1], u(2.4), SPIRIT.core, 0.5 * a);
    return s;
  };

  // ---- the hand cast --------------------------------------------------------------------

  /**
   * The cast: ash gathers from round the reaching hand into the palm and a
   * core point forms there. No urn, no lid: the hand stays a hand. `tt` 0
   * the start, 1 the land.
   * @param {Pt} c @param {Pt} t @param {number} tt @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const handCast = (c, t, tt, rnd, rimmed = false) => {
    const h = castHand(c, dir(c, t));
    let s = "";
    const R = u(14) * (1 - tt) + u(2.5);
    const n = 8;
    for (let i = 0; i < n; i++) {
      // a half ring under the hand: the ash rises into it from the ground, the family's direction
      const ang = ((i + 0.5) / n) * Math.PI + (rnd() - 0.5) * 0.3;
      const rr = R * (0.8 + rnd() * 0.5);
      const p = /** @type {Pt} */ ([
        h[0] + Math.cos(ang) * rr * 1.2,
        h[1] + Math.sin(ang) * rr * 0.8,
      ]);
      s += flake(p, u(1.3 + rnd() * 1.1), rnd, 0.5 + tt * 0.4, rimmed);
      s += line([p, along(p, h, 0.25)], SPIRIT.ashPale, u(0.5), 0.5 * (1 - tt));
    }
    s += disc(h[0], h[1], u(1.6 + (CAST_CORE - 1.6) * tt), SPIRIT.core, 0.3 + 0.5 * tt);
    return s;
  };

  // ---- the hand run: the Ritualist's own heal -----------------------------------------------

  /**
   * The spout: a pale fall of ash from the reaching hand to the ground at
   * the caster's foot toward `d`, `k` of the way, with flakes along it. It
   * stays for the whole run: the one mark that says the heal came from a
   * hand and not from a spirit's feet or from nowhere.
   * @param {Pt} c @param {Pt} d @param {number} k @param {Rnd} rnd @param {number} a @param {boolean} rimmed
   */
  const spout = (c, d, k, rnd, a, rimmed) => {
    const h = castHand(c, d);
    const g0 = footOf(c, d, 1.1);
    const bow = /** @type {Pt} */ ([(h[0] + g0[0]) / 2 + d[0] * u(4), (h[1] + g0[1]) / 2 - u(1)]);
    /** @type {Pt[]} */
    const pts = [];
    const n = 6;
    for (let i = 0; i <= n; i++) pts.push(quad(h, bow, g0, (i / n) * k));
    let s = line(pts, SPIRIT.ashPale, u(1.1), 0.45 * a);
    for (let i = 0; i < 4; i++) {
      const kk = ((i + 0.5) / 4) * k;
      const p = quad(h, bow, g0, kk);
      s += flake(at(p, (rnd() - 0.5) * 2.5, 0), u(1.3 + rnd() * 0.6), rnd, 0.85 * a, rimmed);
    }
    return s;
  };

  /**
   * The hand run: the heal lands and ash leaves the caster's reaching hand
   * for the ground (the spout, to 0.3), runs along the floor to the ally
   * (0.2 to 0.7) and climbs it as board C's mend (0.55 on). `tt` 0 the land
   * message, 1 settled. Both ends are one message's: the caster's hand by
   * `casterBounds`, the ally the hit.
   * @param {Pt} c @param {Pt} to @param {number} tt @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed]
   */
  const handRun = (c, to, tt, rnd, a = 1, rimmed = false) => {
    const d = dir(c, to);
    let s = spout(c, d, clamp(tt / 0.3), rnd, a, rimmed);
    s += run(
      footOf(c, d, 1.1),
      step(to, d, -u(BODY) * 0.9),
      clamp((tt - 0.2) / 0.5),
      rnd,
      a,
      rimmed,
    );
    if (tt > 0.55) s += mend(to, (tt - 0.55) / 0.45, rnd, a, rimmed);
    return s;
  };

  // ---- the price ---------------------------------------------------------------------------

  /**
   * The price a heal cost the caster (a `sacrifice`, `casterPaid`): board
   * D's take read at the caster, the ash off its hem and the ground under
   * it darkened, with three more flakes leaning low toward `d`, into the
   * run. Never sized by the amount. `tt` 0 the hit, 1 scattered.
   * @param {Pt} c @param {Pt} d @param {number} tt @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const price = (c, d, tt, rnd, rimmed = false) =>
    take(c, tt, rnd, rimmed) +
    ashDrift(step(hem(c), d, u(5)), 3, [d[0], 0.35], 0.3 + tt * 0.6, rnd, 0.9, rimmed);

  // ---- the boon light -----------------------------------------------------------------------

  /** How high the boon's flakes rise off the hand, in units, with their radius. */
  const BOON_RISE = 8 + 1.3;

  /**
   * The weapon hand for the boon light: board B's `hand`, held no higher
   * than r+8 less the flakes' rise and a clearance, so a bearer facing up
   * the screen keeps the light under the bar line. Measured by the board.
   * @param {Pt} b @param {Pt} t
   */
  const boonHand = (b, t) => {
    const h = hand(b, t);
    return /** @type {Pt} */ ([h[0], Math.max(h[1], b[1] - u(BAR - BOON_RISE - CAST_CLEAR))]);
  };

  /**
   * Wielder's Boon's second heal: the climb forks from the chest to the
   * weapon hand and the core lights there, three flakes off it. Drawn only
   * on a hit with `healed` 2. `t` is who the body faces.
   * @param {Pt} b @param {Pt} t @param {number} tt @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const boonLight = (b, t, tt, rnd, rimmed = false) => {
    const hd = boonHand(b, t);
    let s = line([chest(b), hd], SPIRIT.core, u(1.6), 0.55 * tt);
    s += disc(hd[0], hd[1], u(2.4 + 1.2 * tt), SPIRIT.core, 0.75 * tt);
    for (let i = 0; i < 3; i++)
      s += flake(at(hd, (rnd() - 0.5) * 6, -2 - rnd() * 6 * tt), u(1.3), rnd, 0.8 * tt, rimmed);
    return s;
  };

  // ---- the grip cleanse --------------------------------------------------------------------

  /**
   * Mending Grip's removal: the one condition drops off the weapon hand as
   * two flakes falling outward and down, a dark point on the hand fading.
   * Board C's cleanse lifts two flakes off the shoulders; this falls off
   * the hand. Only on a hit with `removed` above 0.
   * @param {Pt} b @param {Pt} t @param {number} tt @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const gripCleanse = (b, t, tt, rnd, rimmed = false) => {
    const d = dir(b, t);
    const hd = hand(b, t);
    return (
      ashDrift(hd, 2, [d[0] * 0.6, 0.8], tt, rnd, 0.9, rimmed) +
      disc(hd[0], hd[1], u(1.8), SPIRIT.ashDark, 0.5 * (1 - tt))
    );
  };

  // ---- the mirror --------------------------------------------------------------------------

  /**
   * Ghostmirror Light's return: a second run leaves the ally's feet beside
   * the first, back along the ground to the caster, and climbs the caster
   * as the mend. Only on a caster hit with `healed` above 0; both bodies
   * are hits of one message.
   * @param {Pt} from @param {Pt} c @param {number} tt @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed]
   */
  const mirrorRun = (from, c, tt, rnd, a = 1, rimmed = false) => {
    const d = dir(from, c);
    const side = perp(d);
    const g0 = step(footOf(from, d, 0.9), side, u(3));
    const g1 = step(step(c, d, -u(BODY) * 0.9), side, u(3));
    let s = run(g0, g1, clamp(tt / 0.6), rnd, a, rimmed);
    if (tt > 0.55) s += mend(c, (tt - 0.55) / 0.45, rnd, a, rimmed);
    return s;
  };

  // ---- the drain ----------------------------------------------------------------------------

  /**
   * Spirit Transfer: the take at the spirit's feet (its ash off its hem, the
   * ground darkened), the run from there to the ally, the climb. The spirit
   * is the hit with `healthLost`, the ally the `targeted` one: both one
   * message's, so the run may join them. No spout: no hand gave this.
   * @param {Pt} sp @param {Pt} to @param {number} tt @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed]
   */
  const drain = (sp, to, tt, rnd, a = 1, rimmed = false) => {
    const d = dir(sp, to);
    let s = take(sp, clamp(tt / 0.6), rnd, rimmed);
    s += run(
      step(sp, d, u(7)),
      step(to, d, -u(BODY) * 0.9),
      clamp((tt - 0.15) / 0.55),
      rnd,
      a,
      rimmed,
    );
    if (tt > 0.55) s += mend(to, (tt - 0.55) / 0.45, rnd, a, rimmed);
    return s;
  };

  // ---- the arrival ---------------------------------------------------------------------------

  /**
   * Draw Spirit: the spirit stands up out of ash gathering at its new spot
   * beside the caster, its own kind and team, short and thin at first.
   * No stake (board A's bind drives one), nothing falls from the air
   * (Lively's condense). `tt` 0 the snap, 1 standing.
   * @param {Kind} kind @param {Pt} b @param {Pt} d @param {string} team @param {number} tt @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const arrive = (kind, b, d, team, tt, rnd, rimmed = false) =>
    ashGather(b, 10, clamp(tt * 1.4), rnd, 0.9, rimmed) +
    spirit(kind, b, d, team, { k: 0.55 + 0.45 * clamp(tt), a: clamp(tt * 1.2) });

  // ---- the sear -----------------------------------------------------------------------------

  /**
   * Cautery Signet's burn on the caster: the conditions it took off the
   * party close in on the caster's chest as dark flakes and char there, a
   * dark smudge growing under them. The flames are the renderer's Burning;
   * this is the family's ash gone black. Only on the caster's hit with
   * `burned`; never sized by `burnSeconds`.
   * @param {Pt} c @param {number} tt @param {Rnd} rnd
   */
  const sear = (c, tt, rnd) => {
    const ch = chest(c);
    let s = ellipse(ch, u(4.5) * tt, u(2.6) * tt, SPIRIT.ashDark, 0.55 * tt);
    const R = u(9) * (1 - tt) + u(2.5);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.5;
      const p = /** @type {Pt} */ ([ch[0] + Math.cos(ang) * R, ch[1] + Math.sin(ang) * R * 0.5]);
      s += disc(p[0], p[1], u(1.1 + rnd() * 0.5), SPIRIT.ashDark, 0.85);
    }
    s += disc(ch[0], ch[1], u(1.2), SPIRIT.ashPale, 0.6 * tt);
    return s;
  };

  // ---- the others, to read apart ------------------------------------------------------------

  /**
   * A Necromancer's heal as the Blood boards draw it: violet through the
   * air from the caster's hand in an arc onto the ally's chest.
   * @param {Pt} from @param {Pt} to @param {Rnd} rnd
   */
  const necroHeal = (from, to, rnd) => {
    const d = dir(from, to);
    const h = handOf(from, d);
    const ch = chest(to);
    const bow = /** @type {Pt} */ ([(h[0] + ch[0]) / 2, Math.min(h[1], ch[1]) - u(22)]);
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i <= 8; i++) pts.push(quad(h, bow, ch, i / 8));
    let s = line(pts, OTHER.darkRim, u(1.6), 0.55);
    for (let i = 0; i < 6; i++) {
      const p = quad(h, bow, ch, 0.15 + rnd() * 0.7);
      s += disc(
        p[0] + (rnd() - 0.5) * u(4),
        p[1] + (rnd() - 0.5) * u(4),
        u(1.2),
        OTHER.darkMaroon,
        0.9,
      );
    }
    s += disc(ch[0], ch[1], u(3), OTHER.darkRim, 0.5);
    return s;
  };

  return {
    ...V,
    OTHER,
    BAR,
    CAST_CORE,
    BOON_RISE,
    footOf,
    castHand,
    boonHand,
    run,
    spout,
    handCast,
    handRun,
    price,
    boonLight,
    gripCleanse,
    mirrorRun,
    drain,
    arrive,
    sear,
    necroHeal,
  };
};
