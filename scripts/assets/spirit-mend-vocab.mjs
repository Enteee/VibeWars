// The Spirit mending vocabulary for the signature studies (#5273):
// Restoration board C (#5559) on top of board A's kit (`spirit-study-vocab.mjs`,
// the bound spirit) and board B's (`spirit-weapon-vocab.mjs`, the weapon
// spell). Board A pinned a dead thing to the ground; board B laid its power on
// a living body's weapon. This board makes the dead thing MEND: a Restoration
// spirit stands on board A's stances with its own chest mark, and its work
// runs out of it as ash ALONG THE GROUND to the ally and climbs into the body
// from the feet (the MEND): Spirit settles, so the Ritualist's heal rises
// from the ground where a Monk's falls from above. Life stands on board A's
// urn under an iron LID, shut while it lives (it does nothing alive), and at
// its end the lid lifts and the ash goes up and RAINS onto every ally it
// heals, where Restoration tips its urn and pours along the ground to the
// dead.
//
// The seven weapon spells take board B's cuff, tag and shed as they are. The
// band is the GUARD: board B's ash runs along the blade from hand to tip (a
// power in the edge); board C's lies ACROSS the blade at the hand, a bar, a
// crossguard of ash (a guard on the hand). The three steal-backs wear a
// one-link cuff (one use, board B's Ghostly rule) and pay back along the
// ground, foe to bearer, in grey ash: never the Necromancer's violet smoke
// through the air.
//
// Nothing here recolours boards A or B: this imports both kits and adds to
// them. Channeling board F's spirits take `mendSpirit` with their own marks;
// Restoration D's items take board B's held urn.

import { C, disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { spiritWeaponVocab } from "./spirit-weapon-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {"recuperation" | "life" | "preservation" | "rejuvenation" | "recovery"} Mender */
/** @typedef {"warding" | "light" | "remedy" | "vengeful" | "xinrae" | "resilient" | "shadow"} Guard */
/** @typedef {"aura" | "shot" | "lid"} MendStance */

/** The five, their stance (board A's, or the lidded urn) and the mark each wears at the chest. */
export const MENDERS = /** @type {Record<Mender, { stance: MendStance, mark: string }>} */ ({
  recuperation: { stance: "aura", mark: "the ladder" },
  life: { stance: "lid", mark: "the hourglass" },
  preservation: { stance: "shot", mark: "the drop" },
  rejuvenation: { stance: "aura", mark: "the pulse" },
  recovery: { stance: "aura", mark: "the taper" },
});

/** The seven, the links in their cuff (one for a one-use spell) and the tag each hangs. */
export const GUARDS = /** @type {Record<Guard, { links: number, mark: string }>} */ ({
  warding: { links: 2, mark: "the shield" },
  light: { links: 2, mark: "the lantern" },
  remedy: { links: 1, mark: "the hook" },
  vengeful: { links: 1, mark: "the fang" },
  xinrae: { links: 1, mark: "the barred fang" },
  resilient: { links: 2, mark: "the knot" },
  shadow: { links: 2, mark: "the veil" },
});

export const spiritMendVocab = (/** @type {number} */ S) => {
  const V = spiritWeaponVocab(S);
  const {
    u,
    BODY,
    SPIRIT,
    TAU,
    dir,
    step,
    perp,
    at,
    along,
    ellipse,
    ringAt,
    flake,
    ashDrift,
    ashGather,
    ashPile,
    chain,
    urn,
    ghost,
    plate,
    stanceAura,
    stanceShot,
    chest,
    hem,
    cuff,
    weapon,
    hand,
    restDir,
  } = V;

  /** The other professions' tones, only to read apart. */
  const OTHERS = {
    holyLight: "#ffe9b0",
    holyMote: "#ffd978",
    holyGold: "#e8c060",
    darkSmoke: "#4a3660",
    darkRim: "#8d74a8",
    darkMaroon: "#a04458",
  };

  /** Rotate a unit direction by `r` radians. @param {Pt} d @param {number} r */
  const rot = (d, r) =>
    /** @type {Pt} */ ([
      d[0] * Math.cos(r) - d[1] * Math.sin(r),
      d[0] * Math.sin(r) + d[1] * Math.cos(r),
    ]);
  const clamp = (/** @type {number} */ x) => Math.max(0, Math.min(1, x));

  // ---- the chest marks: five menders ---------------------------------------------
  // Board A's grammar: an iron glyph on a 4.2 u ash disc in a 6 by 6 unit
  // box, the glyph swapped to the core tone on the beat the payoff happened.

  /** @param {Mender} kind @param {Pt} p @param {number} [k] @param {boolean} [lit] @param {number} [a] */
  const mendMark = (kind, p, k = 1, lit = false, a = 1) => {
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
      case "recuperation": // the ladder: two rails, three rungs, the pips climbing
        s += L([
          [-1.7, -2.7],
          [-1.7, 2.7],
        ]);
        s += L([
          [1.7, -2.7],
          [1.7, 2.7],
        ]);
        for (const y of [-1.7, 0, 1.7])
          s += L(
            [
              [-1.7, y],
              [1.7, y],
            ],
            m(0.8),
          );
        break;
      case "life": // the hourglass: the heal is the seconds it lived
        s += L(
          [
            [-2.3, -2.6],
            [2.3, -2.6],
            [-2.3, 2.6],
            [2.3, 2.6],
            [-2.3, -2.6],
          ],
          m(0.9),
        );
        s += P([
          [-1.1, 1.6],
          [1.1, 1.6],
          [0, 0.3],
        ]);
        break;
      case "preservation": // the drop: one heal, the most hurt
        s += P([
          [0, -2.8],
          [1.7, 0.6],
          [0, 1.4],
          [-1.7, 0.6],
        ]);
        s += disc(p[0], p[1] + m(0.8), m(1.75), col, a);
        break;
      case "rejuvenation": // the pulse: once a second
        s += L([
          [-2.9, 0.5],
          [-1.5, 0.5],
          [-0.8, -2.5],
          [0.4, 2.7],
          [1.1, 0.5],
          [2.9, 0.5],
        ]);
        break;
      case "recovery": // the taper: three bars, each shorter, the condition running out
        s += L(
          [
            [-2.7, -1.9],
            [2.7, -1.9],
          ],
          m(1.1),
        );
        s += L(
          [
            [-1.8, 0],
            [1.8, 0],
          ],
          m(1.1),
        );
        s += L(
          [
            [-0.9, 1.9],
            [0.9, 1.9],
          ],
          m(1.1),
        );
        break;
    }
    return s;
  };

  // ---- the lidded urn: Life's stance -----------------------------------------------

  /**
   * Board A's urn under an iron lid: shut while Life lives, nothing leaks.
   * `lift` 0 shut, 1 blown clear: the lid rises and tilts off toward `d`.
   * @param {Pt} b @param {number} [lift] @param {Pt} [d] @param {number} [a]
   */
  const lidUrn = (b, lift = 0, d = [1, 0], a = 1) => {
    let s = urn(b, 0, d, a);
    const U = (/** @type {number} */ n) => n * S * 1.3;
    const mouth = /** @type {Pt} */ ([b[0], b[1] + U(1.5) - U(4.2)]);
    const c = /** @type {Pt} */ ([
      mouth[0] + d[0] * U(11) * lift,
      mouth[1] - U(16) * lift * (1 - lift * 0.3),
    ]);
    const ang = lift * 60 * Math.sign(d[0] || 1);
    const la = a * (1 - lift * 0.3);
    const tr = `transform="rotate(${f(ang)} ${f(c[0])} ${f(c[1])})"`;
    s += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(U(4.6))}" ry="${f(U(1.9))}" fill="${SPIRIT.iron}" opacity="${f(la)}" ${tr}/>`;
    s += `<ellipse cx="${f(c[0])}" cy="${f(c[1] - U(0.3))}" rx="${f(U(3.9))}" ry="${f(U(1.3))}" fill="none" stroke="${SPIRIT.ironLit}" stroke-width="${f(U(0.8))}" opacity="${f(la)}" ${tr}/>`;
    s += `<rect x="${f(c[0] - U(0.9))}" y="${f(c[1] - U(2.9))}" width="${f(U(1.8))}" height="${f(U(2.0))}" fill="${SPIRIT.iron}" opacity="${f(la)}" ${tr}/>`;
    s += `<rect x="${f(c[0] - U(0.9))}" y="${f(c[1] - U(2.9))}" width="${f(U(1.8))}" height="${f(U(0.5))}" fill="${SPIRIT.ironLit}" opacity="${f(la)}" ${tr}/>`;
    return s;
  };

  // ---- the mender: board A's figure on a stance with its own mark --------------------

  /** @param {Mender} kind @param {Pt} b @param {Pt} d @param {number} [taut] @param {number} [a] @param {number} [lift] */
  const mendStance = (kind, b, d, taut = 1, a = 1, lift = 0) => {
    const st = MENDERS[kind].stance;
    if (st === "shot") return stanceShot(b, d, taut, a);
    if (st === "aura") return stanceAura(b, taut, a);
    return lidUrn(b, lift, d, a);
  };

  /**
   * A Restoration spirit standing: the stance, the plate, the ghost, the mark.
   * @param {Mender} kind @param {Pt} b @param {Pt} d @param {string} team
   * @param {{ k?: number, a?: number, lit?: boolean, taut?: number, lift?: number }} [o]
   */
  const mendSpirit = (kind, b, d, team, o = {}) => {
    const k = o.k ?? 1,
      a = o.a ?? 1;
    const isLid = MENDERS[kind].stance === "lid";
    let s = isLid ? "" : mendStance(kind, b, d, o.taut ?? 1, a);
    s += plate(b, team, a);
    s += ghost(b, d, k, a);
    if (isLid) s += mendStance(kind, b, d, 1, a, o.lift ?? 0);
    const c = chest(b);
    s += mendMark(kind, [c[0], b[1] - (b[1] - c[1]) * k], 1, o.lit ?? false, a);
    return s;
  };

  /**
   * The arrival, board A's: ash gathers inward, the figure condenses from
   * above onto its stance, the chains draw taut over the last third.
   * @param {Mender} kind @param {Pt} b @param {Pt} d @param {string} team @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const mendArrive = (kind, b, d, team, t, rnd, rimmed = false) => {
    const kFig = Math.max(0.3, Math.min(1, 0.5 + t * 0.5));
    const lift = u(10) * (1 - t);
    const taut = clamp((t - 0.65) / 0.35);
    const isLid = MENDERS[kind].stance === "lid";
    let s = isLid ? "" : mendStance(kind, b, d, taut, Math.min(1, 0.3 + t));
    s += plate(b, team, Math.min(1, t * 1.5));
    s += `<g opacity="${f(Math.min(1, t * 1.2))}">${ghost([b[0], b[1] - lift], d, kFig, 1)}</g>`;
    if (isLid) s += mendStance(kind, b, d, 1, Math.min(1, 0.3 + t));
    if (t < 0.95) s += ashGather(b, 10, t, rnd, 0.9, rimmed);
    if (t > 0.5) {
      const c = chest(b);
      s += mendMark(kind, [c[0], c[1] + lift * 0.5], 1, t > 0.9, Math.min(1, (t - 0.5) * 2));
    }
    return s;
  };

  /**
   * The departure, board A's: the figure thins, its ash drifts up and away,
   * the chains go slack. `snapped` adds the broken links of a killed spirit.
   * @param {Mender} kind @param {Pt} b @param {Pt} d @param {string} team @param {number} t @param {Rnd} rnd
   * @param {{ snapped?: boolean, rimmed?: boolean, lift?: number }} [o]
   */
  const mendDepart = (kind, b, d, team, t, rnd, o = {}) => {
    const a = Math.max(0, 1 - t * 1.1);
    const isLid = MENDERS[kind].stance === "lid";
    let s = isLid ? "" : mendStance(kind, b, d, 1 - t, Math.max(0.25, 1 - t * 0.8));
    s += plate(b, team, a);
    s += `<g opacity="${f(a)}">${ghost(b, d, 1 - t * 0.35, 1)}</g>`;
    if (isLid) s += mendStance(kind, b, d, 1, Math.max(0.25, 1 - t * 0.8), o.lift ?? 0);
    const c = chest(b);
    s += mendMark(kind, c, 1, false, a);
    s += ashDrift(at(b, 0, -14), 7, [0.35, -1], t, rnd, 0.9, o.rimmed ?? false);
    s += ashPile(b, Math.round(t * 10), rnd, 1);
    if (o.snapped) {
      for (let i = 0; i < 3; i++) {
        const q = /** @type {Pt} */ ([
          b[0] + (rnd() - 0.5) * u(18),
          b[1] + u(2) + (rnd() - 0.5) * u(5),
        ]);
        s += chain(q, step(q, [1, 0.2], u(3)), 1, 0, 0.9);
      }
    }
    return s;
  };

  // ---- the mend: ash climbs into a living body -------------------------------------

  /**
   * The mend on a living body at `b`: ash condenses inward at the feet and
   * a thread of the core climbs from the hem to the chest and settles in.
   * `t` 0 nothing, 1 settled. The Monk's heal falls from above; this rises
   * from the ground, the family's direction.
   * @param {Pt} b @param {number} t @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed]
   */
  const mend = (b, t, rnd, a = 1, rimmed = false) => {
    let s = "";
    const k = clamp(t);
    s += ashGather(b, 8, Math.min(1, k * 1.3), rnd, 0.9 * a, rimmed);
    if (k > 0.25) {
      const h = (k - 0.25) / 0.75;
      const top = at(b, 0, -6 - 12 * h);
      s += line([at(b, 0, -3), top], SPIRIT.core, u(2.2), 0.5 * a * (1 - h * 0.3));
      s += line([at(b, -2.6, -4), at(b, -2.6, -4 - 9 * h)], SPIRIT.green, u(1.3), 0.6 * a);
      s += line([at(b, 2.6, -4), at(b, 2.6, -4 - 9 * h)], SPIRIT.green, u(1.3), 0.6 * a);
      s += disc(top[0], top[1], u(2.8 + 1.4 * h), SPIRIT.core, 0.75 * a * (1 - h * 0.25));
    }
    for (let i = 0; i < 3; i++)
      s += flake(
        at(b, (rnd() - 0.5) * 14, 2 + rnd() * 3),
        u(1.3 + rnd() * 0.6),
        rnd,
        0.8 * a * k,
        rimmed,
      );
    return s;
  };

  /**
   * The thread: ash runs along the ground from a spirit's feet at `from` to
   * the ally's feet at `to` over `t`, and the mend climbs the body once it
   * arrives. A spirit's heal is a message with the spirit as source and the
   * ally as target, so the thread's two ends are one message's.
   * `o.fromOut` moves the start out from `from` (units; 7 by default, a
   * spirit's feet; board E's hand run starts at the caster's foot) and
   * `o.climb` false leaves the mend off (board E: a heal that found the
   * ally at full Health runs and does not climb).
   * @param {Pt} from @param {Pt} to @param {number} t @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed]
   * @param {{ fromOut?: number, climb?: boolean }} [o]
   */
  const mendThread = (from, to, t, rnd, a = 1, rimmed = false, o = {}) => {
    const d = dir(from, to);
    const side = perp(d);
    const reach = clamp(t * 1.5);
    const a0 = step(from, d, u(o.fromOut ?? 7));
    const a1 = step(to, d, -u(BODY) * 0.9);
    let s = "";
    const trail = step(a0, side, 0);
    s += line([trail, along(a0, a1, reach)], SPIRIT.ashDark, u(1.6), 0.35 * a);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const tt = ((i + 0.5) / n) * reach;
      const p = step(along(a0, a1, tt), side, (rnd() - 0.5) * u(4));
      s += flake(p, u(1.7 + rnd() * 1.0), rnd, 0.9 * a, rimmed);
    }
    if (reach >= 1) {
      const head = along(a0, a1, 1);
      s += disc(head[0], head[1], u(2.4), SPIRIT.core, 0.5 * a);
    }
    if (o.climb !== false && t > 0.5) s += mend(to, (t - 0.5) / 0.5, rnd, a, rimmed);
    return s;
  };

  /**
   * Life's end: the lid lifts off the urn, a column of ash rises out of it,
   * arcs over and rains down onto every ally the burst healed, where the
   * mend climbs. `t` 0 the lid shut, 1 every ally settled. Restoration pours
   * along the ground to the dead; Life goes up and comes down on the living.
   * @param {Pt} b @param {Pt} d @param {Pt[]} healed @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const lifeRain = (b, d, healed, t, rnd, rimmed = false) => {
    let s = lidUrn(b, clamp(t * 1.6), d, 1);
    const U = (/** @type {number} */ n) => n * S * 1.3;
    const mouth = /** @type {Pt} */ ([b[0], b[1] + U(1.5) - U(4.2)]);
    const rise = clamp(t * 1.8);
    const top = at(mouth, 0, -26 * rise);
    if (rise > 0) {
      s += line([mouth, top], SPIRIT.ash, u(3.0), 0.55);
      s += line([mouth, top], SPIRIT.core, u(1.0), 0.5);
      for (let i = 0; i < 6; i++) {
        const p = along(mouth, top, rnd() * rise);
        s += flake(at(p, (rnd() - 0.5) * 6, 0), u(1.6 + rnd()), rnd, 0.9, rimmed);
      }
    }
    if (t > 0.35) {
      const k = clamp((t - 0.35) / 0.65);
      for (const h of healed) {
        const n = 7;
        for (let i = 0; i < n; i++) {
          const tt = ((i + 0.5) / n) * Math.min(1, k * 1.25);
          const p = along(top, at(h, 0, -4), tt, u(22));
          s += flake(
            [p[0] + (rnd() - 0.5) * u(4), p[1] + (rnd() - 0.5) * u(3)],
            u(1.7 + rnd() * 0.9),
            rnd,
            0.9,
            rimmed,
          );
        }
        if (k > 0.55) s += mend(h, (k - 0.55) / 0.45, rnd, 1, rimmed);
      }
    }
    return s;
  };

  /**
   * Rejuvenation pays quiet: one flake off the torso a payment instead of
   * board A's amount-keyed fall, keyed on its id. `t` the fall.
   * @param {Pt} b @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const quietCrumble = (b, t, rnd, rimmed = false) => {
    const p = at(b, (rnd() - 0.5) * 6, -14 + 14 * t);
    return flake(p, u(1.6), rnd, 0.9 * (1 - t * 0.3), rimmed);
  };

  // ---- the tags: seven guards --------------------------------------------------------
  // Board B's grammar: a 5 u iron glyph on a 3.6 u ash disc, lit to the core
  // on the one beat the payoff happened.

  /** @param {Guard} kind @param {Pt} p @param {number} [k] @param {boolean} [lit] @param {number} [a] */
  const guardTag = (kind, p, k = 1, lit = false, a = 1) => {
    const g = (/** @type {number} */ n) => n * S * k;
    const ink = lit ? SPIRIT.core : SPIRIT.iron;
    const [x, y] = p;
    let s = disc(x, y, g(3.6), SPIRIT.ash, 0.9 * a);
    s += disc(x + g(0.5), y + g(0.5), g(3.2), SPIRIT.ashDark, 0.5 * a);
    if (lit) s += disc(x, y, g(4.6), SPIRIT.core, 0.25 * a);
    const L = (/** @type {Pt[]} */ pts, w = 1.2) =>
      line(
        pts.map((q) => /** @type {Pt} */ ([x + g(q[0]), y + g(q[1])])),
        ink,
        g(w),
        a,
      );
    const P = (/** @type {Pt[]} */ pts) =>
      poly(
        pts.map((q) => /** @type {Pt} */ ([x + g(q[0]), y + g(q[1])])),
        ink,
        a,
      );
    switch (kind) {
      case "warding": // the shield
        s += L([
          [-2.1, -2.3],
          [2.1, -2.3],
          [2.1, 0.3],
          [0, 2.5],
          [-2.1, 0.3],
          [-2.1, -2.3],
        ]);
        break;
      case "light": // the lantern: a ring with its flame
        s += ringAt([x, y], g(2.1), ink, g(1.0), a);
        s += disc(x, y, g(0.95), lit ? SPIRIT.core : SPIRIT.green, a);
        break;
      case "remedy": // the hook: it takes back
        s += L([
          [0.9, -2.5],
          [0.9, 1.0],
          [0, 2.2],
          [-1.2, 1.8],
          [-1.7, 0.5],
        ]);
        break;
      case "vengeful": // the fang
        s += P([
          [-1.9, -2.1],
          [1.9, -2.1],
          [0, 2.5],
        ]);
        break;
      case "xinrae": // the barred fang: a fang under a cap
        s += L(
          [
            [-2.3, -2.2],
            [2.3, -2.2],
          ],
          1.2,
        );
        s += P([
          [-1.7, -0.7],
          [1.7, -0.7],
          [0, 2.5],
        ]);
        break;
      case "resilient": // the knot: two strokes through a ring
        s += L(
          [
            [-2.3, -2.3],
            [2.3, 2.3],
          ],
          1.0,
        );
        s += L(
          [
            [2.3, -2.3],
            [-2.3, 2.3],
          ],
          1.0,
        );
        s += ringAt([x, y], g(1.5), ink, g(1.0), a);
        break;
      case "shadow": // the veil: a bar with its hanging folds
        s += L(
          [
            [-2.6, -2.1],
            [2.6, -2.1],
          ],
          1.2,
        );
        for (const [dx, len] of /** @type {[number, number][]} */ ([
          [-1.6, 3.4],
          [0, 4.4],
          [1.6, 3.4],
        ]))
          s += L(
            [
              [dx, -2.1],
              [dx, -2.1 + len],
            ],
            0.8,
          );
        break;
    }
    return s;
  };

  // ---- the guard: the band across the blade at the hand -----------------------------

  /**
   * The guard band: ash laid ACROSS the blade just past the hand, a bar of
   * flakes side to side, by kind. Warding's is heavy and dark; Spirit
   * Light's pale with the core in its middle; the three steal-backs' thin,
   * Remedy's hooked back toward the body, Xinrae's doubled by the cap bar;
   * Resilient's is two bars crossed, a knot, brighter when `active` (a hex
   * or condition on the bearer); Shadow's hangs its folds under the bar.
   * @param {Pt} h @param {Pt} bd @param {Guard} kind @param {Rnd} rnd
   * @param {{ a?: number, rimmed?: boolean, lit?: boolean, active?: boolean }} [o]
   */
  const guardBand = (h, bd, kind, rnd, o = {}) => {
    const a = o.a ?? 1;
    const rimmed = o.rimmed ?? false;
    const side = perp(bd);
    const c = step(h, bd, u(6));
    let s = "";
    const bar = (
      /** @type {Pt} */ at0,
      /** @type {number} */ half,
      /** @type {number} */ n,
      /** @type {number} */ r,
      pale = false,
      al = a,
    ) => {
      s += line(
        [step(at0, side, -u(half)), step(at0, side, u(half))],
        pale ? SPIRIT.ash : SPIRIT.ashDark,
        u(r * 1.6),
        0.55 * al,
      );
      for (let i = 0; i < n; i++) {
        const tt = -half + ((i + 0.5) / n) * 2 * half;
        const p = step(step(at0, side, u(tt)), bd, (rnd() - 0.5) * u(1.4));
        const core = o.lit && i % 2 === 0;
        if (pale && !core) {
          s += disc(p[0], p[1], u(r), SPIRIT.ashPale, 0.9 * al);
        } else if (core) {
          s += disc(p[0], p[1], u(r * 1.1), SPIRIT.core, 0.95 * al);
        } else s += flake(p, u(r), rnd, al, rimmed);
      }
    };
    switch (kind) {
      case "warding":
        bar(c, 7, 7, 2.2);
        break;
      case "light":
        bar(c, 6, 6, 1.8, true);
        s += disc(c[0], c[1], u(2.0), SPIRIT.core, 0.95 * a);
        break;
      case "remedy": {
        bar(c, 5.5, 5, 1.7);
        const end = step(c, side, -u(5.5));
        for (let i = 1; i <= 3; i++) {
          const p = step(step(end, bd, -u(i * 2.6)), side, -u(i * 0.7));
          s += flake(p, u(1.6), rnd, a * (1 - i * 0.15), rimmed);
        }
        break;
      }
      case "vengeful":
        bar(c, 5.5, 5, 1.7);
        break;
      case "xinrae":
        bar(c, 5.5, 5, 1.7);
        bar(step(c, bd, u(5.5)), 4.5, 4, 1.5);
        break;
      case "resilient": {
        const d1 = rot(bd, 0.75),
          d2 = rot(bd, -0.75);
        const al = o.active ? a : 0.7 * a;
        for (const dd of [d1, d2]) {
          s += line([step(c, dd, -u(6)), step(c, dd, u(6))], SPIRIT.ashDark, u(2.6), 0.55 * al);
          for (let i = 0; i < 5; i++) {
            const p = step(c, dd, u(-6 + (i + 0.5) * 2.4));
            if (o.active && i % 2 === 0) s += disc(p[0], p[1], u(1.9), SPIRIT.core, 0.95 * a);
            else s += flake(p, u(1.8), rnd, al, rimmed);
          }
        }
        break;
      }
      case "shadow": {
        bar(c, 6, 6, 1.8);
        for (const dx of [-4, 0, 4]) {
          const p0 = step(c, side, u(dx));
          const p1 = at(p0, 0, 6 + (4 - Math.abs(dx)) * 0.5);
          s += line([p0, p1], SPIRIT.ashDark, u(1.6), 0.8 * a);
          s += flake(p1, u(1.6), rnd, 0.9 * a, rimmed);
        }
        break;
      }
    }
    return s;
  };

  /**
   * The cuff with a guard's tag: board B's links shut around the hand, the
   * tag hanging outward along `d`. @param {Pt} h @param {Pt} d @param {Guard} kind
   * @param {{ lit?: boolean, open?: number, a?: number }} [o]
   */
  const guardCuff = (h, d, kind, o = {}) => {
    const a = o.a ?? 1,
      open = o.open ?? 0;
    const g = (/** @type {number} */ n) => n * S;
    let s = cuff(h, d, "vital", { lit: o.lit, a, open, links: GUARDS[kind].links, tagged: false });
    const tp = /** @type {Pt} */ ([
      h[0] + d[0] * g(7) * (1 - open * 0.5),
      h[1] + d[1] * g(7) + open * g(9),
    ]);
    s += line([step(h, d, g(3)), step(tp, d, -g(3.4))], SPIRIT.iron, g(1.0), a);
    s += guardTag(kind, tp, 0.85, o.lit ?? false, a);
    return s;
  };

  /** The blade's direction in a pose. @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} pose */
  const bladeDir = (c, t, pose) =>
    pose === "wind"
      ? rot(dir(c, t), -2.2)
      : pose === "strike"
        ? rot(dir(c, t), -0.42)
        : restDir(c, t);

  /**
   * The whole worn guard on a body at `c` facing `t`: the weapon as posed,
   * the band across it at the hand, the cuff with its tag outward.
   * @param {Pt} c @param {Pt} t @param {Guard} kind @param {Rnd} rnd
   * @param {{ lit?: boolean, a?: number, rimmed?: boolean, active?: boolean, open?: number, pose?: "wind" | "strike" | "rest", foe?: boolean }} [o]
   */
  const wornGuard = (c, t, kind, rnd, o = {}) => {
    const pose = o.pose ?? "rest";
    const h = hand(c, t);
    const a = o.a ?? 1;
    const bd = bladeDir(c, t, pose);
    let s = weapon(c, t, pose, o.foe ?? false);
    s += guardBand(h, bd, kind, rnd, { a, rimmed: o.rimmed, lit: o.lit, active: o.active });
    s += guardCuff(h, dir(c, h), kind, { lit: o.lit, a, open: o.open ?? 0 });
    return s;
  };

  /**
   * The settle, board B's land on a guard: ash condenses from a ring onto
   * the hand, the bar laid under it, the cuff shutting at `k` 1 with the core.
   * @param {Pt} c @param {Pt} t @param {Guard} kind @param {number} k @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const settleGuard = (c, t, kind, k, rnd, rimmed = false) => {
    const h = hand(c, t);
    const bd = restDir(c, t);
    const mid = step(h, bd, u(5.5));
    let s = weapon(c, t, "rest");
    s += guardBand(h, bd, kind, rnd, { a: 0.3 + 0.7 * k, rimmed });
    s += ashGather(/** @type {Pt} */ ([mid[0], mid[1] + u(10)]), 8, k, rnd, 1, rimmed);
    s += guardCuff(h, dir(c, h), kind, { lit: k >= 0.95, a: 0.4 + 0.6 * k });
    return s;
  };

  /**
   * The shed, board B's end on a guard: the cuff springs open, the links and
   * the tag drop, the bar's ash drifts up off the hand. `k` 0 worn, 1 bare.
   * @param {Pt} c @param {Pt} t @param {Guard} kind @param {number} k @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const shedGuard = (c, t, kind, k, rnd, rimmed = false) => {
    const h = hand(c, t);
    const bd = restDir(c, t);
    let s = weapon(c, t, "rest");
    s += guardBand(h, bd, kind, rnd, { a: 1 - k * 0.8, rimmed });
    s += ashDrift(step(h, bd, u(5.5)), 5, [0.3, -1], k, rnd, 0.9, rimmed);
    s += guardCuff(h, dir(c, h), kind, { open: k, a: 1 - k * 0.4 });
    return s;
  };

  /**
   * The steal back: ash runs along the ground from the offender's feet to
   * the bearer's and the mend climbs the bearer; the bearer's cuff is spent
   * in the same message (the shed starts). Grey ash on the ground, never
   * violet smoke through the air. `t` 0 the hit, 1 settled.
   * @param {Pt} foe @param {Pt} bearer @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const stealBack = (foe, bearer, t, rnd, rimmed = false) => {
    let s = mendThread(foe, bearer, t, rnd, 1, rimmed);
    // the taking: a few flakes lift off the offender's feet toward the thread
    const d = dir(foe, bearer);
    for (let i = 0; i < 4; i++) {
      const p = step(
        at(foe, (rnd() - 0.5) * 10, 2 + rnd() * 2),
        d,
        u(2 + rnd() * 5) * clamp(t * 2),
      );
      s += flake(p, u(1.4), rnd, 0.9, rimmed);
    }
    return s;
  };

  /**
   * The cleanse: Remedy's two conditions leave the bearer as two flakes
   * drifting off the shoulders. `t` their drift.
   * @param {Pt} b @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const cleanse = (b, t, rnd, rimmed = false) =>
    ashDrift(at(b, -7, -16), 2, [-0.5, -1], t, rnd, 0.9, rimmed) +
    ashDrift(at(b, 7, -16), 2, [0.5, -1], t, rnd, 0.9, rimmed);

  // ---- the others, to read apart -----------------------------------------------------

  /** A Monk's heal as the Holy boards draw it: light falling from above onto the body. @param {Pt} b @param {Rnd} rnd */
  const monkHeal = (b, rnd) => {
    let s = "";
    const top = at(b, 0, -40);
    s += line([top, at(b, 0, -20)], OTHERS.holyLight, u(4), 0.35);
    s += line([top, at(b, 0, -20)], OTHERS.holyMote, u(1.4), 0.6);
    for (let i = 0; i < 6; i++)
      s += disc(
        b[0] + (rnd() - 0.5) * u(14),
        b[1] - u(18) - rnd() * u(20),
        u(1.2),
        OTHERS.holyMote,
        0.9,
      );
    s += ellipse(at(b, 0, -BODY - 3), u(7), u(2.2), OTHERS.holyLight, 0.5);
    return s;
  };

  /** A Monk's Guardian as holy-guard.ts ships it: a gold arc ±45° before the body, flared on a block. @param {Pt} b @param {Pt} d @param {boolean} [flared] */
  const monkGuard = (b, d, flared = false) => {
    const a0 = Math.atan2(d[1], d[0]);
    const r = u(BODY) + u(5);
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 10; i++) {
      const a = a0 - TAU / 8 + (i / 10) * (TAU / 4);
      pts.push([b[0] + Math.cos(a) * r, b[1] + Math.sin(a) * r * 0.5 - u(8)]);
    }
    let s = line(pts, OTHERS.holyGold, u(flared ? 3 : 2), flared ? 1 : 0.8);
    if (flared) s += line(pts, OTHERS.holyLight, u(1.2), 0.9);
    return s;
  };

  /** A Necromancer's life steal as the Dark boards draw it: violet smoke pulled through the air from the foe to the caster. @param {Pt} foe @param {Pt} to @param {number} t @param {Rnd} rnd */
  const necroSteal = (foe, to, t, rnd) => {
    let s = "";
    const n = 7;
    for (let i = 0; i < n; i++) {
      const tt = ((i + 0.5) / n) * clamp(t * 1.3);
      const p = along(at(foe, 0, -12), at(to, 0, -14), tt, u(10));
      s += ellipse(
        [p[0] + (rnd() - 0.5) * u(5), p[1] + (rnd() - 0.5) * u(4)],
        u(3.2),
        u(2.0),
        OTHERS.darkSmoke,
        0.75,
      );
      s += disc(p[0], p[1], u(1.0), OTHERS.darkRim, 0.8);
    }
    s += disc(to[0], to[1] - u(14), u(3), OTHERS.darkMaroon, 0.6 * clamp(t));
    return s;
  };

  return {
    ...V,
    OTHERS,
    rot,
    clamp,
    mendMark,
    lidUrn,
    mendStance,
    mendSpirit,
    mendArrive,
    mendDepart,
    mend,
    mendThread,
    lifeRain,
    quietCrumble,
    guardTag,
    guardBand,
    guardCuff,
    bladeDir,
    wornGuard,
    settleGuard,
    shedGuard,
    stealBack,
    cleanse,
    monkHeal,
    monkGuard,
    necroSteal,
    hemOf: hem,
    stanceRingOf: V.stanceRing,
    foeTone: C.foe,
  };
};
