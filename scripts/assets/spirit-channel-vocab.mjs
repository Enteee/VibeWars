// The Spirit family's CHANNEL kit, Channeling board F (#5620): the four
// binding spirits that hurt foes, Signet of Spirits and the six weapon spells
// of Channeling Magic (Ritualist slice of #5273). It chains on board E's kit
// (`spirit-heal-vocab.mjs`), and through it on D's, C's, B's and A's, and
// adds:
//
//   - the four CHANNELERS on board A's stances (Fury and Bloodsong on one
//     stake, Agony on three) and board C's lidded urn (Destruction), each
//     with its own chest mark in board A's 6 by 6 unit grammar;
//   - the SHARD, Channeling's hurt: board A's shot in the air and ONE
//     splinter of ash standing in the foe's near rim at the land, under the
//     chest. Straight, single and ash, never a jagged line;
//   - the PINCH (Agony): two shards close on a foe's chest from both sides,
//     no flight, the spirit's pinch mark in small;
//   - the LID BLOWN (Destruction): board C's lid thrown off on the departure
//     and the shards flying flat out of the mouth to each foe hit;
//   - the TURN (Gaze of Fury): the old spirit's mark knocked off and falling
//     while Fury condenses on the same spot, the old one thinning;
//   - the GATHER (Signet of Spirits): ash drawn in from a full ring round
//     the caster to the reaching hand (board E's cast rises in a half ring
//     from below);
//   - the six weapon spells on board B's cuff and one shared plain band, the
//     tag naming the skill; Aggression's lay WRAPS the caster's own wrist;
//   - the SPLINTER, the CAST CUT and the SWING CUT (Splinter, Warmonger's,
//     Wailing): a shard from the bearer's side, a link shut on the foe's
//     casting hand, a link shut on its weapon hand with the swing caught at
//     its wind.
//
// Nothing here recolours a board A to E look. Everything is drawn at `S`
// px per unit from the kit's own `u`.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { spiritHealVocab } from "./spirit-heal-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./spirit-study-vocab.mjs").Kind} Kind */
/** @typedef {"fury" | "bloodsong" | "destruction" | "agony"} Channeler */
/** @typedef {"shot" | "aura" | "lid"} ChannelStance */
/** @typedef {"aggression" | "splinter" | "warmongers" | "wailing" | "nightmare" | "fury"} Rider */

/** The four, their stance (board A's, or board C's lidded urn) and the mark each wears at the chest. */
export const CHANNELERS =
  /** @type {Record<Channeler, { stance: ChannelStance, mark: string }>} */ ({
    fury: { stance: "shot", mark: "the crossed shards" },
    bloodsong: { stance: "shot", mark: "the cup" },
    destruction: { stance: "lid", mark: "the star" },
    agony: { stance: "aura", mark: "the pinch" },
  });

/** The six, the links in their cuff and the tag each hangs. */
export const RIDERS = /** @type {Record<Rider, { links: number, mark: string }>} */ ({
  aggression: { links: 2, mark: "the spur" },
  splinter: { links: 2, mark: "the fan" },
  warmongers: { links: 2, mark: "the stop" },
  wailing: { links: 2, mark: "the cry" },
  nightmare: { links: 2, mark: "the crescent" },
  fury: { links: 2, mark: "the rising bars" },
});

export const spiritChannelVocab = (/** @type {number} */ S) => {
  const V = spiritHealVocab(S);
  const {
    u,
    BODY,
    BAR,
    SPIRIT,
    TAU,
    dir,
    step,
    perp,
    at,
    along,
    flake,
    ashDrift,
    ashGather,
    ashPile,
    chain,
    stanceShot,
    stanceAura,
    lidUrn,
    plate,
    ghost,
    chest,
    cuff,
    weapon,
    hand,
    offHand,
    tipOf,
    bladeDir,
    castHand,
    clamp,
    rot,
    shot,
  } = V;

  // ---- the chest marks: four channelers ---------------------------------------------
  // Board A's grammar: an iron glyph on a 4.2 u ash disc in a 6 by 6 unit
  // box, swapped to the core tone on the beat the payoff happened.

  /** @param {Channeler} kind @param {Pt} p @param {number} [k] @param {boolean} [lit] @param {number} [a] */
  const chanMark = (kind, p, k = 1, lit = false, a = 1) => {
    const m = (/** @type {number} */ n) => u(n) * k;
    const col = lit ? SPIRIT.core : SPIRIT.iron;
    const w = m(1.0);
    let s = disc(p[0], p[1], m(4.2), lit ? SPIRIT.green : SPIRIT.ash, 0.9 * a);
    if (lit) s += disc(p[0], p[1], m(5.6), SPIRIT.core, 0.25 * a);
    const L = (/** @type {Pt[]} */ pts, ww = w) =>
      line(
        pts.map((q) => /** @type {Pt} */ ([p[0] + m(q[0]), p[1] + m(q[1])])),
        col,
        ww,
        a,
      );
    const P = (/** @type {Pt[]} */ pts) =>
      poly(
        pts.map((q) => /** @type {Pt} */ ([p[0] + m(q[0]), p[1] + m(q[1])])),
        col,
        a,
      );
    switch (kind) {
      case "fury": // the crossed shards: Pain's shard twice, crossed, heads up
        s += L(
          [
            [-2.2, 2.4],
            [2.0, -2.2],
          ],
          m(1.2),
        );
        s += L(
          [
            [2.2, 2.4],
            [-2.0, -2.2],
          ],
          m(1.2),
        );
        s += P([
          [2.6, -2.8],
          [0.9, -2.4],
          [2.2, -1.0],
        ]);
        s += P([
          [-2.6, -2.8],
          [-0.9, -2.4],
          [-2.2, -1.0],
        ]);
        break;
      case "bloodsong": // the cup: a bowl on a stem, the drink in it
        s += P([
          [-2.6, -2.4],
          [2.6, -2.4],
          [1.6, 0.2],
          [-1.6, 0.2],
        ]);
        s += L([
          [0, 0.2],
          [0, 2.0],
        ]);
        s += L(
          [
            [-1.8, 2.4],
            [1.8, 2.4],
          ],
          m(1.1),
        );
        break;
      case "destruction": // the star: six rays out of a full core, the burst
        s += disc(p[0], p[1], m(1.3), col, a);
        for (let i = 0; i < 6; i++) {
          const ang = -TAU / 4 + (i / 6) * TAU;
          s += L([
            [Math.cos(ang) * 1.6, Math.sin(ang) * 1.6],
            [Math.cos(ang) * 2.9, Math.sin(ang) * 2.9],
          ]);
        }
        break;
      case "agony": // the pinch: two chevrons closing on a point
        s += L([
          [-2.8, -2.0],
          [-1.0, 0],
          [-2.8, 2.0],
        ]);
        s += L([
          [2.8, -2.0],
          [1.0, 0],
          [2.8, 2.0],
        ]);
        s += disc(p[0], p[1], m(0.9), col, a);
        break;
    }
    return s;
  };

  // ---- the channeler: board A's figure on a stance with its own mark ---------------

  /** @param {Channeler} kind @param {Pt} b @param {Pt} d @param {number} [taut] @param {number} [a] @param {number} [lift] */
  const chanStance = (kind, b, d, taut = 1, a = 1, lift = 0) => {
    const st = CHANNELERS[kind].stance;
    if (st === "shot") return stanceShot(b, d, taut, a);
    if (st === "aura") return stanceAura(b, taut, a);
    return lidUrn(b, lift, d, a);
  };

  /**
   * A Channeling spirit standing: the stance, the plate, the ghost, the mark.
   * @param {Channeler} kind @param {Pt} b @param {Pt} d @param {string} team
   * @param {{ k?: number, a?: number, lit?: boolean, taut?: number, lift?: number }} [o]
   */
  const chanSpirit = (kind, b, d, team, o = {}) => {
    const k = o.k ?? 1,
      a = o.a ?? 1;
    const isLid = CHANNELERS[kind].stance === "lid";
    let s = isLid ? "" : chanStance(kind, b, d, o.taut ?? 1, a);
    s += plate(b, team, a);
    s += ghost(b, d, k, a);
    if (isLid) s += chanStance(kind, b, d, 1, a, o.lift ?? 0);
    const c = chest(b);
    s += chanMark(kind, [c[0], b[1] - (b[1] - c[1]) * k], 1, o.lit ?? false, a);
    return s;
  };

  /**
   * The arrival, board A's: ash gathers inward, the figure condenses from
   * above onto its stance, the chains draw taut over the last third.
   * @param {Channeler} kind @param {Pt} b @param {Pt} d @param {string} team @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const chanArrive = (kind, b, d, team, t, rnd, rimmed = false) => {
    const kFig = Math.max(0.3, Math.min(1, 0.5 + t * 0.5));
    const lift = u(10) * (1 - t);
    const taut = clamp((t - 0.65) / 0.35);
    const isLid = CHANNELERS[kind].stance === "lid";
    let s = isLid ? "" : chanStance(kind, b, d, taut, Math.min(1, 0.3 + t));
    s += plate(b, team, Math.min(1, t * 1.5));
    s += `<g opacity="${f(Math.min(1, t * 1.2))}">${ghost([b[0], b[1] - lift], d, kFig, 1)}</g>`;
    if (isLid) s += chanStance(kind, b, d, 1, Math.min(1, 0.3 + t));
    if (t < 0.95) s += ashGather(b, 10, t, rnd, 0.9, rimmed);
    if (t > 0.5) {
      const c = chest(b);
      s += chanMark(kind, [c[0], c[1] + lift * 0.5], 1, t > 0.9, Math.min(1, (t - 0.5) * 2));
    }
    return s;
  };

  /**
   * The departure, board A's wind: the figure thins, its ash drifts up and
   * away, the chains go slack. `lift` blows Destruction's lid.
   * @param {Channeler} kind @param {Pt} b @param {Pt} d @param {string} team @param {number} t @param {Rnd} rnd
   * @param {{ rimmed?: boolean, lift?: number }} [o]
   */
  const chanDepart = (kind, b, d, team, t, rnd, o = {}) => {
    const a = Math.max(0, 1 - t * 1.1);
    const isLid = CHANNELERS[kind].stance === "lid";
    let s = isLid ? "" : chanStance(kind, b, d, 1 - t, Math.max(0.25, 1 - t * 0.8));
    s += plate(b, team, a);
    s += `<g opacity="${f(a)}">${ghost(b, d, 1 - t * 0.35, 1)}</g>`;
    if (isLid) s += chanStance(kind, b, d, 1, Math.max(0.25, 1 - t * 0.8), o.lift ?? 0);
    s += chanMark(kind, chest(b), 1, false, a);
    s += ashDrift(at(b, 0, -14), 7, [0.35, -1], t, rnd, 0.9, o.rimmed ?? false);
    s += ashPile(b, Math.round(t * 10), rnd, 1);
    return s;
  };

  // ---- the shard: Channeling's hurt ----------------------------------------------

  /** How far under the body centre the shard stands, in units: under the chest, far under r+8. */
  const SHARD_DROP = 2;
  /** The shard's length and width at the land, in units. */
  const SHARD_LEN = 9;
  const SHARD_W = 1.9;

  /**
   * The shard standing in a foe at `t`, thrown from `from`: one splinter of
   * ash with a core edge in the near rim, a puff of ash off it. Board A's
   * `secondShard` once, at the middle. `lit` spends the core edge.
   * @param {Pt} t @param {Pt} from @param {Rnd} rnd @param {{ rimmed?: boolean, lit?: boolean, a?: number, k?: number }} [o]
   */
  const shardIn = (t, from, rnd, o = {}) => {
    const a = o.a ?? 1,
      k = o.k ?? 1;
    const d = dir(from, t);
    const tip = step(at(t, 0, SHARD_DROP), d, -u(BODY) * 0.45);
    const tail = step(tip, d, -u(SHARD_LEN) * k);
    let s = line([tail, tip], SPIRIT.ashDark, u(SHARD_W + 0.8) * k, 0.8 * a);
    s += line([tail, tip], SPIRIT.ash, u(SHARD_W) * k, 0.95 * a);
    s += line(
      [step(tip, d, -u(5) * k), tip],
      (o.lit ?? true) ? SPIRIT.core : SPIRIT.ashPale,
      u(0.9) * k,
      0.95 * a,
    );
    s += ashDrift(step(tip, d, -u(2)), 3, [-d[0] * 0.4, -1], 0.4, rnd, 0.8 * a, o.rimmed ?? false);
    return s;
  };

  /**
   * A flat flight: board A's shot carried low, from `from` to the foe's rim
   * at `to`, `t` along it. Destruction's and Splinter's shards fly with it.
   * @param {Pt} from @param {Pt} to @param {number} t
   */
  const flight = (from, to, t) => {
    const end = step(at(to, 0, SHARD_DROP), dir(from, to), -u(BODY) * 0.45);
    return shot(from, end, clamp(t));
  };

  /**
   * Bloodsong's steal at the foe: the shard in, and three flakes pulled out
   * of the foe back toward the shot. Keyed on `life-stolen`; the run back to
   * the spirit (board C's steal back) is the caller's, on the spirit's heal.
   * @param {Pt} t @param {Pt} from @param {number} k @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const drink = (t, from, k, rnd, rimmed = false) => {
    let s = shardIn(t, from, rnd, { rimmed });
    const d = dir(t, from);
    const side = perp(d);
    for (let i = 0; i < 3; i++) {
      const p = step(
        step(at(t, 0, SHARD_DROP), d, u(BODY) * 0.4 + u(3 + 6 * k) * (i + 1) * 0.5),
        side,
        (i - 1) * u(2.6),
      );
      s += flake(p, u(1.5), rnd, 0.9 * (1 - k * 0.3), rimmed);
    }
    return s;
  };

  /**
   * Agony's prick on a foe at `t`: two shards close on the chest from both
   * sides, a core point where they meet. No flight: a holder does not throw.
   * `k` 0 open, 1 shut. Keyed on `healthLost`.
   * @param {Pt} t @param {number} k @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const pinch = (t, k, rnd, rimmed = false) => {
    const c = at(t, 0, -6);
    const gap = u(4) + u(8) * (1 - clamp(k));
    let s = "";
    for (const sx of [-1, 1]) {
      const tip = /** @type {Pt} */ ([c[0] + sx * gap * 0.5, c[1]]);
      const tail = /** @type {Pt} */ ([tip[0] + sx * u(7), tip[1] - u(1.5)]);
      s += line([tail, tip], SPIRIT.ashDark, u(2.4), 0.8);
      s += line([tail, tip], SPIRIT.ash, u(1.6), 0.95);
      s += line([along(tail, tip, 0.5), tip], SPIRIT.ashPale, u(0.7), 0.9);
    }
    if (k >= 0.95) {
      s += disc(c[0], c[1], u(2.6), SPIRIT.core, 0.4);
      s += disc(c[0], c[1], u(1.2), SPIRIT.core, 0.95);
    }
    s += ashDrift(c, 2, [0, -1], 0.3 * k, rnd, 0.7, rimmed);
    return s;
  };

  /** The top of Agony's pinch over the body centre, in units: its tails' height and the core point's radius. */
  const PINCH_TOP = 6 + 1.5 + 1.2;

  /**
   * Destruction's end at `b`: board C's lid blown off and a puff out of the
   * mouth; with `foes` and `joined`, the shards fly flat from the mouth to
   * each foe and stand in it. Not joined: each foe's shard alone, no flight.
   * `t` 0 the lid shut, 1 every shard in.
   * @param {Pt} b @param {Pt} d @param {Pt[]} foes @param {number} t @param {Rnd} rnd @param {{ joined?: boolean, rimmed?: boolean }} [o]
   */
  const lidBlown = (b, d, foes, t, rnd, o = {}) => {
    const lift = clamp(t * 2.2);
    let s = lidUrn(b, lift, d, 1);
    const U = (/** @type {number} */ n) => n * S * 1.3;
    const mouth = /** @type {Pt} */ ([b[0], b[1] + U(1.5) - U(4.2)]);
    s += ashDrift(mouth, 6, [0, -1], clamp(t * 1.5), rnd, 0.9, o.rimmed ?? false);
    s += disc(mouth[0], mouth[1], u(3.2) * lift, SPIRIT.core, 0.35 * (1 - t * 0.5));
    for (const fo of foes) {
      const k = clamp((t - 0.25) / 0.6);
      if ((o.joined ?? true) && k > 0 && k < 1) s += flight(mouth, fo, k);
      if (k >= 1 || (!(o.joined ?? true) && t > 0.5))
        s += shardIn(fo, mouth, rnd, { rimmed: o.rimmed });
    }
    return s;
  };

  /**
   * Gaze of Fury's turn at `b`: the old spirit (board A's `kind`) thins on
   * the spot, its mark knocked off and tumbling to the ground, and Fury
   * condenses in its place. `t` 0 the old one standing, 1 Fury standing.
   * @param {Kind} kind @param {Pt} b @param {Pt} d @param {string} team @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const turn = (kind, b, d, team, t, rnd, rimmed = false) => {
    const old = Math.max(0, 1 - t * 1.6);
    let s = "";
    if (old > 0) s += V.spirit(kind, b, d, team, { a: old, taut: 1 - t, k: 1 - t * 0.3 });
    // the old mark, knocked off: thrown up and out, then falling to the feet
    const c = chest(b);
    const fall = clamp(t * 1.2);
    const mp = /** @type {Pt} */ ([
      c[0] - d[0] * u(14) * fall,
      c[1] + u(18) * fall * fall - u(6) * Math.sin(fall * Math.PI),
    ]);
    const ang = 120 * fall;
    s += `<g transform="rotate(${f(ang)} ${f(mp[0])} ${f(mp[1])})">${V.mark(kind, mp, 1, false, Math.max(0.55, 1 - t * 0.4))}</g>`;
    s += chanArrive("fury", b, d, team, clamp((t - 0.2) / 0.8), rnd, rimmed);
    return s;
  };

  /**
   * Signet of Spirits' gather on a caster at `c` facing `d`: ash drawn in
   * from a full ring round the body to the reaching hand, the core point
   * forming there at the end. Keyed on `energy`. `t` 0 the ring, 1 in.
   * @param {Pt} c @param {Pt} d @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const gather = (c, d, t, rnd, rimmed = false) => {
    const h = castHand(c, d);
    const mid = at(c, 0, -4);
    let s = "";
    const n = 10;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + 0.3;
      const p0 = /** @type {Pt} */ ([
        mid[0] + Math.cos(ang) * u(34),
        mid[1] + Math.sin(ang) * u(20),
      ]);
      const k = clamp(t * (0.8 + (i % 3) * 0.15));
      const p = along(p0, h, k * 0.9);
      s += flake(p, u(1.6 + (1 - k) * 0.6), rnd, 0.9, rimmed);
      if (k < 0.85) s += line([p, along(p, h, 0.18)], SPIRIT.ash, u(0.7), 0.5);
    }
    if (t > 0.7) {
      const k = (t - 0.7) / 0.3;
      s += disc(h[0], h[1], u(V.CAST_CORE) * k, SPIRIT.core, 0.45);
      s += disc(h[0], h[1], u(1.5) * k, SPIRIT.core, 0.95);
    }
    return s;
  };

  // ---- the tags: six riders ------------------------------------------------------
  // Board B's grammar: a 5 u iron glyph on a 3.6 u ash disc, lit to the core
  // on the one beat the payoff happened.

  /** @param {Rider} kind @param {Pt} p @param {number} [k] @param {boolean} [lit] @param {number} [a] */
  const riderTag = (kind, p, k = 1, lit = false, a = 1) => {
    const g = (/** @type {number} */ n) => n * S * k;
    const ink = lit ? SPIRIT.core : SPIRIT.iron;
    const [x, y] = p;
    let s = disc(x, y, g(3.6), SPIRIT.ash, 0.9 * a);
    s += disc(x + g(0.5), y + g(0.5), g(3.2), SPIRIT.ashDark, 0.5 * a);
    const st = (/** @type {Pt[]} */ pts, w = 1.2) =>
      line(
        pts.map((q) => /** @type {Pt} */ ([x + g(q[0]), y + g(q[1])])),
        ink,
        g(w),
        a,
      );
    switch (kind) {
      case "aggression": // the spur: two chevrons forward
        s += st([
          [-2.4, -2.0],
          [-0.6, 0],
          [-2.4, 2.0],
        ]);
        s += st([
          [0.2, -2.0],
          [2.0, 0],
          [0.2, 2.0],
        ]);
        break;
      case "splinter": // the fan: three shards out of one point
        for (const ang of [-0.65, 0, 0.65]) {
          const dx = Math.sin(ang),
            dy = -Math.cos(ang);
          s += st(
            [
              [0, 2.2],
              [dx * 4.4, 2.2 + dy * 4.4],
            ],
            1.0,
          );
        }
        break;
      case "warmongers": // the stop: a ring struck through
        s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(g(2.2))}" fill="none" stroke="${ink}" stroke-width="${f(g(1.0))}" opacity="${f(a)}"/>`;
        s += st(
          [
            [-1.6, 1.6],
            [1.6, -1.6],
          ],
          1.0,
        );
        break;
      case "wailing": // the cry: an open mouth and its sound
        s += `<ellipse cx="${f(x - g(1.0))}" cy="${f(y)}" rx="${f(g(1.1))}" ry="${f(g(2.0))}" fill="${ink}" opacity="${f(a)}"/>`;
        s += st(
          [
            [1.0, -1.6],
            [1.8, 0],
            [1.0, 1.6],
          ],
          0.8,
        );
        s += st(
          [
            [2.2, -2.4],
            [3.2, 0],
            [2.2, 2.4],
          ],
          0.8,
        );
        break;
      case "nightmare": // the crescent: a moon with its bite
        s += disc(x - g(0.4), y, g(2.6), ink, a);
        s += disc(x + g(0.9), y - g(0.5), g(2.1), SPIRIT.ash, a);
        break;
      case "fury": // the rising bars: three bars, short to tall
        for (let i = 0; i < 3; i++) {
          const hgt = 1.6 + i * 1.3;
          s += poly(
            [
              [x + g(-2.4 + i * 1.7), y + g(2.2)],
              [x + g(-1.3 + i * 1.7), y + g(2.2)],
              [x + g(-1.3 + i * 1.7), y + g(2.2 - hgt)],
              [x + g(-2.4 + i * 1.7), y + g(2.2 - hgt)],
            ],
            ink,
            a,
          );
        }
        break;
    }
    return s;
  };

  /** How far the tag may rise over the body centre, in units: its disc's top stays 0.5 u under r+8. */
  const TAG_CEIL = BAR - 0.5 - 3.6 * 0.85;

  /**
   * The cuff with a rider's tag: board B's links shut round the hand, the
   * tag hanging outward along `d`, held down under r+8 (board B's
   * `underLine` in game) when the facing lifts the hand.
   * @param {Pt} h @param {Pt} d @param {Rider} kind @param {Pt} c
   * @param {{ lit?: boolean, open?: number, a?: number }} [o]
   */
  const riderCuff = (h, d, kind, c, o = {}) => {
    const a = o.a ?? 1,
      open = o.open ?? 0;
    const g = (/** @type {number} */ n) => n * S;
    let s = cuff(h, d, "vital", { lit: o.lit, a, open, links: RIDERS[kind].links, tagged: false });
    const tp = /** @type {Pt} */ ([
      h[0] + d[0] * g(7) * (1 - open * 0.5),
      Math.max(c[1] - u(TAG_CEIL), h[1] + d[1] * g(7) + open * g(9)),
    ]);
    s += line([step(h, d, g(3)), step(tp, dir(h, tp), -g(3.4))], SPIRIT.iron, g(1.0), a);
    s += riderTag(kind, tp, 0.85, o.lit ?? false, a);
    return s;
  };

  /**
   * The one band the six share: board B's plain ash along the blade, hand
   * to tip. A per-skill band shape does not measure apart at game zoom.
   * @param {Pt} h @param {Pt} tip @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed]
   */
  const riderBand = (h, tip, rnd, a = 1, rimmed = false) => {
    const d = dir(h, tip);
    const side = perp(d);
    const from = step(h, d, u(4));
    let s = line([from, tip], SPIRIT.ash, u(2.0), 0.7 * a);
    for (let i = 0; i < 5; i++) {
      const t = 0.1 + ((i + 0.5) / 5) * 0.85;
      const p = step(along(from, tip, t), side, (rnd() - 0.5) * u(2.6));
      s += flake(p, u(1.5 + rnd() * 0.7), rnd, a, rimmed);
    }
    return s;
  };

  /**
   * The whole worn rider on a body at `c` facing `t`: the weapon as posed,
   * the band on it, the cuff with its tag outward.
   * @param {Pt} c @param {Pt} t @param {Rider} kind @param {Rnd} rnd
   * @param {{ lit?: boolean, a?: number, rimmed?: boolean, open?: number, pose?: "wind" | "strike" | "rest" }} [o]
   */
  const wornRider = (c, t, kind, rnd, o = {}) => {
    const pose = o.pose ?? "rest";
    const h = hand(c, t);
    const a = o.a ?? 1;
    const tip = step(h, bladeDir(c, t, pose), u(17));
    let s = weapon(c, t, pose);
    s += riderBand(h, tip, rnd, a, o.rimmed ?? false);
    s += riderCuff(h, dir(c, h), kind, c, { lit: o.lit, a, open: o.open ?? 0 });
    return s;
  };

  /**
   * The settle, board B's land: ash condenses from a ring onto the blade's
   * middle, the band under it, the cuff shutting at `k` 1 with the core.
   * @param {Pt} c @param {Pt} t @param {Rider} kind @param {number} k @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const settleRider = (c, t, kind, k, rnd, rimmed = false) => {
    const h = hand(c, t);
    const tip = tipOf(c, t);
    const mid = along(h, tip, 0.5);
    let s = weapon(c, t, "rest");
    s += riderBand(h, tip, rnd, 0.3 + 0.7 * k, rimmed);
    s += ashGather(/** @type {Pt} */ ([mid[0], mid[1] + u(12)]), 8, k, rnd, 1, rimmed);
    s += riderCuff(h, dir(c, h), kind, c, { lit: k >= 0.95, a: 0.4 + 0.6 * k });
    return s;
  };

  /**
   * The shed, board B's end: the cuff springs open unlit, the links and the
   * tag drop, the band's ash drifts up off the blade. `k` 0 worn, 1 bare.
   * @param {Pt} c @param {Pt} t @param {Rider} kind @param {number} k @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const shedRider = (c, t, kind, k, rnd, rimmed = false) => {
    const h = hand(c, t);
    const tip = tipOf(c, t);
    let s = weapon(c, t, "rest");
    s += riderBand(h, tip, rnd, 1 - k * 0.8, rimmed);
    s += ashDrift(along(h, tip, 0.55), 5, [0.3, -1], k, rnd, 0.9, rimmed);
    s += riderCuff(h, dir(c, h), kind, c, { open: k, a: 1 - k * 0.4 });
    return s;
  };

  /** How far the coil's links reach from its centre, in units: the side swing, the drop, the link. */
  const WRAP_REACH = 4.8 + 1 + 1.3 + 3.45;
  /** How high the coil's centre may sit over the body centre: its links stay 0.5 u under r+8. */
  const WRAP_CEIL = BAR - 0.5 - WRAP_REACH;

  /**
   * Weapon of Aggression's lay, the profession's one self-cast weapon spell:
   * no chain through the air. Three links coil round the caster's own
   * weapon wrist at once, ash rising off it, the last link flashing at `k` 1.
   * @param {Pt} c @param {Pt} t @param {number} k @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const wristWrap = (c, t, k, rnd, rimmed = false) => {
    const hw = hand(c, t);
    const d = dir(c, hw);
    // the coil slides down the forearm when the facing lifts the hand
    const h = /** @type {Pt} */ ([hw[0], Math.max(hw[1], c[1] - u(WRAP_CEIL))]);
    const side = perp(d);
    let s = weapon(c, t, "rest");
    const n = 3;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU * clamp(k * 1.2) + 0.4;
      const p = step(step(h, side, Math.cos(ang) * u(4.2)), d, Math.sin(ang) * u(2.4) - u(1));
      const q = step(p, rot(side, 0.9), u(2.6));
      s += chain(p, q, 1, 0, 0.4 + 0.6 * k);
    }
    s += ashDrift(h, 3, [0.1, -1], 0.3 + k * 0.3, rnd, 0.8, rimmed);
    if (k >= 0.95) {
      s += disc(h[0], h[1], u(4), SPIRIT.core, 0.3);
      s += disc(h[0], h[1], u(1.8), SPIRIT.core, 0.9);
    }
    return s;
  };

  /**
   * Splinter's payoff at a splashed foe `to`: a shard from the bearer's side
   * (its feet, `casterFeet`) flying flat and standing in the foe, two chips
   * dropping off at the land. No thread from the foe struck: it is not in
   * the message. `t` 0 the start, 1 in.
   * @param {Pt} bearer @param {Pt} to @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const splinter = (bearer, to, t, rnd, rimmed = false) => {
    const from = step(at(bearer, 0, 4), dir(bearer, to), u(BODY));
    if (t < 1) return flight(from, to, t);
    let s = shardIn(to, from, rnd, { rimmed });
    for (const sx of [-1, 1]) {
      const p = at(to, sx * 5, 6 + rnd() * 3);
      s += flake(p, u(1.2), rnd, 0.9, rimmed);
    }
    return s;
  };

  /**
   * The cut, Warmonger's and Wailing's interrupt: one iron link shut on a
   * hand with a core flash. `cast` true is Warmonger's on the foe's casting
   * hand, the cast's ash dropping off it; false is Wailing's on the weapon
   * hand, the swing caught at its wind. `t` the foe's facing target.
   * @param {Pt} c @param {Pt} t @param {boolean} cast @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const cut = (c, t, cast, rnd, rimmed = false) => {
    const h = cast ? offHand(c, t) : hand(c, t);
    const d = dir(c, h);
    // the swing caught at its wind (Wailing), or the blade at rest while the
    // other hand casts (Warmonger's)
    let s = weapon(c, t, cast ? "rest" : "wind", true);
    s += ashDrift(at(h, 0, 2), cast ? 4 : 3, [0, 1], 0.5, rnd, 0.8, rimmed);
    if (cast) s += disc(h[0], h[1], u(3.4), SPIRIT.ashPale, 0.25);
    s += cuff(h, d, "vital", { lit: true, links: 1, tagged: false });
    s += disc(h[0], h[1], u(4.6), SPIRIT.core, 0.3);
    s += disc(h[0], h[1], u(1.8), SPIRIT.core, 0.95);
    return s;
  };

  // ---- the others, to read apart ------------------------------------------------

  /** Elementalist Air's bolt as #5273's air board draws it: a pale violet-white jagged line with its halo. @param {Pt} from @param {Pt} to @param {Rnd} rnd */
  const airBolt = (from, to, rnd) => {
    const d = dir(from, to);
    const side = perp(d);
    /** @type {Pt[]} */
    const pts = [from];
    for (let i = 1; i < 7; i++) pts.push(step(along(from, to, i / 7), side, (rnd() - 0.5) * u(9)));
    pts.push(to);
    return (
      line(pts, "#a77bff", u(3.2), 0.45) +
      line(pts, "#e9e2ff", u(1.4), 0.95) +
      line(pts, "#ffffff", u(0.6), 1)
    );
  };

  /** A Mesmer's interrupt as the Arcane boards draw it: two pink hairlines crossed over the cast glow at the hand. @param {Pt} c @param {Pt} t */
  const mesmerCut = (c, t) => {
    const h = offHand(c, t);
    let s = disc(h[0], h[1], u(3.6), "#8a8a96", 0.5);
    s += line([at(h, -4, -4), at(h, 4, 4)], "#ff8fd0", u(0.7), 0.95);
    s += line([at(h, 4, -4), at(h, -4, 4)], "#ff8fd0", u(0.7), 0.95);
    return s;
  };

  /** A Steel interrupt as the Steel boards draw it: a shaft through the hand and the six-point spark. @param {Pt} c @param {Pt} t @param {Pt} from */
  const steelPin = (c, t, from) => {
    const h = offHand(c, t);
    const d = dir(from, h);
    let s = line([step(h, d, -u(9)), step(h, d, u(4))], "#8b6a43", u(1.3), 1);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU;
      s += line(
        [h, [h[0] + Math.cos(ang) * u(4), h[1] + Math.sin(ang) * u(4)]],
        "#fff6d6",
        u(0.8),
        0.95,
      );
    }
    return s;
  };

  /** A Ranger's Splinter Shot as the volleys board draws it: wood slivers in a fan off the struck foe's guard. @param {Pt} struck @param {Pt} from @param {Pt[]} others */
  const rangerSplinter = (struck, from, others) => {
    const d = dir(from, struck);
    const g = step(struck, d, -u(BODY) * 0.9);
    let s = line([step(g, d, -u(8)), g], "#8b6a43", u(1.4), 1);
    for (const o of others) {
      const e = step(o, dir(g, o), -u(BODY) * 0.5);
      s += line([g, along(g, e, 0.3)], "#c9a46a", u(0.6), 0.6);
      s += line([step(e, dir(g, e), -u(5)), e], "#c9a46a", u(1.2), 1);
    }
    return s;
  };

  return {
    ...V,
    CHANNELERS,
    RIDERS,
    SHARD_DROP,
    SHARD_LEN,
    PINCH_TOP,
    TAG_CEIL,
    WRAP_REACH,
    WRAP_CEIL,
    chanMark,
    chanStance,
    chanSpirit,
    chanArrive,
    chanDepart,
    shardIn,
    flight,
    drink,
    pinch,
    lidBlown,
    turn,
    gather,
    riderTag,
    riderCuff,
    riderBand,
    wornRider,
    settleRider,
    shedRider,
    wristWrap,
    splinter,
    cut,
    airBolt,
    mesmerCut,
    steelPin,
    rangerSplinter,
  };
};
