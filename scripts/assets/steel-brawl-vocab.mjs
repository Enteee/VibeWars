// The Steel brawl vocabulary: board M (#5637, the no-attribute skills), the
// last Warrior board, on top of board L's shouts (`steel-shout-vocab.mjs`,
// which sits on K's footing, J's blocks, H's sword, G's smashes, F's hammer,
// E's sweeps, D's axe, A's Steel, B's stance band and C's signets). A's edge,
// bite, stamp, fall, parry and hairline, B's band and teeth, C's bark, E's
// crit mark and breaker, J's guard places and flare, K's push, self-fall and
// clamp, and L's plate, owner rule, sweep and bark toward a foe are reused
// unchanged. M adds only four things:
//
// - the feint (Distracting Blow, Distracting Strike): A's parry alone on a
//   hit with `interrupted`, with no edge, no bite and no stamp. A's parry has
//   no clamp of its own, and with the foe due north of the Warrior its hand
//   sits in the Warrior's bar band. The feint keeps K's rule: drawn as A
//   draws it when it clears every bar band; else mirrored across the
//   Warrior's line of swing; else stepped at full size, down by up to 9 u or
//   up the foe's rim by up to 24 u, 3 u at a time, plain then mirrored; else
//   the same steps squashed toward level about its cross (K's 0.75, then
//   0.55, then 0.4); left out if nothing clears. `TRIES` holds that order.
// - the clinch (Grapple): K's push from the hand to the foe's near rim, A's
//   fall under the foe on its `knocked`, K's self-fall under the Warrior on
//   its own `knocked`, ticks thrown away from the foe, both with K's clamp.
//   No hairline: Grapple is not an elite.
// - a seventh plate shape ("For Great Justice!"): L's plate on the rim at L's
//   `rallyPlaces`, engraved with crossed blades (an X), apart from L's eye,
//   chevrons, bracket, capped bar and sawtooth. It joins L's owner rule: one
//   plate per body, the first rally id in `worn`, seven ids now.
// - a tenth guard shape (Frenzied Defense): J's guard at J's three places in
//   B's band, a swallowtail (a stud with a V cut into its outer side), apart
//   from J's stud, wedge, buckler, bars, bell, lens, lozenge, slant and hook.
//
// B's nicks (Frenzy's double damage) turn with the facing and J's places do
// not, so they meet: `nickShares` measures it. They are dropped from
// Frenzied Defense (the study's decision); `nickShares` is kept only to draw
// the alternative and show its cost.
//
// M ships no new hex: the plate and the guard are A's steel, edge and iron.

import { f } from "./skill-signature-study-lib.mjs";
import { RALLY, steelShoutVocab } from "./steel-shout-vocab.mjs";
import { steelSignetVocab } from "./steel-signet-vocab.mjs";
import { steelStanceVocab } from "./steel-stance-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./steel-shout-vocab.mjs").RallyKind | "justice"} PlateKind */

/** L's six plate statuses and "For Great Justice!", sorted by id as `worn` is. */
export const RALLY7 = /** @type {Array<[string, PlateKind]>} */ (
  [...RALLY, ["for-great-justice", "justice"]].sort((p, q) => (p[0] < q[0] ? -1 : 1))
);

/**
 * L's owner rule with seven ids: the first plate id in `worn` (sorted by id),
 * or `undefined` with none. @param {string[]} worn
 */
export const plateOwner = (worn) => {
  const hit = [...worn].sort().find((id) => RALLY7.some(([r]) => r === id));
  return RALLY7.find(([r]) => r === hit)?.[1];
};

export const steelBrawlVocab = (/** @type {number} */ S) => {
  const L = steelShoutVocab(S);
  const C2 = steelSignetVocab(S);
  const B = steelStanceVocab(S);
  const { u, BODY, STEEL, add, rot, on, dir, hand, clearOfLines, skin, PLACES } = L;
  const { RIM_IN, RIM_OUT } = L;

  // ---- the feint -------------------------------------------------------------------

  /** The points that bound A's parry on `t` from `c`, as A draws it (`steel-study-vocab.mjs`). @param {Pt} t @param {Pt} c */
  const parryShape = (t, c) => {
    const h = hand(t, c);
    const ours = dir(c, t);
    const cross = add(h, ours, -u(2));
    const slant = rot(ours, 0.35);
    return {
      h,
      ours,
      cross,
      pts: /** @type {Pt[]} */ ([
        h,
        add(h, rot(dir(t, c), 1.9), u(16)),
        add(cross, slant, -u(9)),
        add(cross, slant, u(9)),
      ]),
    };
  };
  /** A's spark at the cross: its box. @param {Pt} p */
  const sparkBox = (p) =>
    /** @type {Pt[]} */ ([
      [0, -1],
      [0, 1],
      [1, 0],
      [-1, 0],
    ]).map((v) => add(p, v, u(5)));

  /** The feint's tries, in order: [squash, step in u, mirrored]. */
  const TRIES = /** @type {Array<[number, number, boolean]>} */ ([
    [1, 0, false],
    [1, 0, true],
  ]);
  for (const k of [1, 0.75, 0.55, 0.4])
    for (const dy of [3, -3, 6, -6, 9, -9, -12, -15, -18, -21, -24])
      for (const m of [false, true]) TRIES.push([k, dy, m]);

  /**
   * The mirror across the line through `h` along `v`: the 2x3 matrix.
   * @param {Pt} h @param {Pt} v @returns {[number, number, number, number, number, number]}
   */
  const mirrorOf = (h, v) => {
    const [dx, dy] = v;
    const a = dx * dx - dy * dy,
      b = 2 * dx * dy,
      d = dy * dy - dx * dx;
    return [a, b, b, d, h[0] - (a * h[0] + b * h[1]), h[1] - (b * h[0] + d * h[1])];
  };
  /** @param {[number, number, number, number, number, number]} M @param {Pt} p @returns {Pt} */
  const apply = (M, p) => [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]];

  /**
   * Where the feint may sit: the first try whose blades and spark clear every
   * bar band (K's measure), or null. @param {Pt} t the foe @param {Pt} c the Warrior
   * @param {Pt[]} [others] @returns {{ k: number, dy: number, m: boolean } | null}
   */
  const feintPlace = (t, c, others = []) => {
    const { h, ours, cross, pts } = parryShape(t, c);
    const M = mirrorOf(h, ours);
    const bodies = [t, c, ...others];
    for (const [k, dy, m] of TRIES) {
      const at = (/** @type {Pt} */ p) => {
        const q = m ? apply(M, p) : p;
        return /** @type {Pt} */ ([q[0], cross[1] + (q[1] - cross[1]) * k + u(dy)]);
      };
      const box = [...pts.map(at), ...sparkBox(at(cross))];
      if (clearOfLines(box, u(1.5), bodies)) return { k, dy, m };
    }
    return null;
  };

  /**
   * The feint: A's parry alone, at the foe's hand, on a hit with
   * `interrupted`; no edge, no bite, no stamp, even when a flat bonus made a
   * small `damage`. Placed by `feintPlace`; nothing if no place clears.
   * @param {Pt} t the foe @param {Pt} c the Warrior @param {Pt[]} [others]
   */
  const feint = (t, c, others = []) => {
    const p = feintPlace(t, c, others);
    if (p === null) return "";
    const s = L.parry(t, c);
    if (p.k === 1 && p.dy === 0 && !p.m) return s;
    const { h, ours, cross } = parryShape(t, c);
    const M = mirrorOf(h, ours);
    const mat = p.m ? ` matrix(${M.map((n) => f(n)).join(" ")})` : "";
    const squash =
      p.k === 1
        ? ""
        : ` translate(0 ${f(cross[1])}) scale(1 ${f(p.k)}) translate(0 ${f(-cross[1])})`;
    return (
      `<g class="m-feint" transform="translate(0 ${f(u(p.dy))})${squash}${mat}">` +
      `<style>.m-feint * { vector-effect: non-scaling-stroke; }</style>${s}</g>`
    );
  };

  // ---- the clinch ------------------------------------------------------------------

  /**
   * The clinch: Grapple's strike. K's push from the hand onto the foe's near
   * rim (the targeted hit, always there with `emptyTarget`), A's fall under
   * the foe on its `knocked`, K's self-fall under the Warrior on the hit at
   * `casterFeet` with its own `knocked`, both clamped. The push never lands
   * on the Warrior's own hit. Ground and air apart, for the draw order.
   * @param {Pt} c the Warrior @param {Pt} t the foe @param {Rnd} rnd
   * @param {{ foeDown?: boolean, selfDown?: boolean, others?: Pt[] }} [o]
   */
  const clinch = (c, t, rnd, o = {}) => {
    const others = o.others ?? [];
    let ground = "";
    if (o.foeDown ?? true) ground += L.fall(t, c, rnd, [c, ...others]);
    if (o.selfDown ?? true) ground += L.selfFall(c, t, rnd, others);
    return { ground, air: L.push(c, t, { others, elite: false }) };
  };

  // ---- the seventh plate -----------------------------------------------------------

  /** L's plate's half width, rad. */
  const HALF = 0.24;

  /** The crossed blades at the plate's middle `m`: `r` out, `t` along. @param {Pt} m @param {Pt} r @param {Pt} t */
  const blades = (m, r, t) => {
    const p = (/** @type {number} */ x, /** @type {number} */ y) =>
      /** @type {Pt} */ ([
        m[0] + (t[0] * x + r[0] * y) * u(1),
        m[1] + (t[1] * x + r[1] * y) * u(1),
      ]);
    const w = f(u(0.75));
    const seg = (/** @type {Pt} */ a, /** @type {Pt} */ b) =>
      `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${STEEL.iron}" stroke-width="${w}" stroke-linecap="round"/>`;
    return seg(p(-1.5, -1.1), p(1.5, 1.1)) + seg(p(-1.5, 1.1), p(1.5, -1.1));
  };

  /** One seventh plate at `a0`. @param {Pt} c @param {number} a0 */
  const justiceAt = (c, a0) => {
    const outer = C2.arc(c, u(RIM_OUT), a0 + HALF, a0 - HALF, 6);
    let s = skin([...C2.arc(c, u(RIM_IN), a0 - HALF, a0 + HALF, 6), ...outer]);
    const lit = C2.arc(c, u(RIM_OUT - 0.5), a0 - HALF * 0.8, a0 + HALF * 0.8, 6);
    s += `<polyline points="${lit.map((p) => `${f(p[0])},${f(p[1])}`).join(" ")}" fill="none" stroke="${STEEL.edge}" stroke-width="${f(u(0.5))}"/>`;
    const mid = on(c, u((RIM_IN + RIM_OUT) / 2), a0);
    return s + blades(mid, [Math.cos(a0), Math.sin(a0)], [-Math.sin(a0), Math.cos(a0)]);
  };

  /**
   * A plate of any of the seven: L's own for L's six, the crossed blades for
   * "For Great Justice!", at L's `rallyPlaces`, faded by each place's share.
   * @param {Pt} c @param {Pt} v the facing @param {PlateKind} kind @param {{ a?: number }} [o]
   */
  const plate7 = (c, v, kind, o = {}) => {
    if (kind !== "justice") return L.rally(c, v, kind, o);
    const a = o.a ?? 1;
    return L.rallyPlaces(v)
      .map(({ a: a0, w }) =>
        w * a < 1 ? `<g opacity="${f(w * a)}">${justiceAt(c, a0)}</g>` : justiceAt(c, a0),
      )
      .join("");
  };

  /**
   * The plate the owner rule draws for a body wearing `worn`, seven ids:
   * the owner's once, or nothing. @param {Pt} c @param {Pt} v @param {string[]} worn
   * @param {{ a?: number }} [o]
   */
  const plateFor = (c, v, worn, o = {}) => {
    const kind = plateOwner(worn);
    return kind === undefined ? "" : plate7(c, v, kind, o);
  };

  // ---- the tenth guard -------------------------------------------------------------

  /** J's mark's middle, r+1.85, and J's scale over the unit sketch. */
  const MID = L.BAND + 0.6;
  const K = 1.2;

  /** The swallowtail at `m`: `d` outward, `p` along the band. @param {Pt} m @param {Pt} d @param {Pt} p @returns {Pt[]} */
  const swallowPts = (m, d, p) => {
    const at = (/** @type {number} */ a, /** @type {number} */ b) =>
      add(add(m, d, u(a * K)), p, u(b * K));
    return [at(-2.2, -2.3), at(2.4, -2.3), at(0.9, 0), at(2.4, 2.3), at(-2.2, 2.3)];
  };
  /** The swallowtail's outline at place `a` round `c`. @param {Pt} c @param {number} a @returns {Pt[]} */
  const swallowAt = (c, a) => {
    const d = /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
    return swallowPts(on(c, u(MID), a), d, rot(d, Math.PI / 2));
  };

  /**
   * The tenth guard: Frenzied Defense worn. J's three places, the swallowtail
   * at each, lit along its two outer points. Not an elite: no hairline.
   * @param {Pt} c @param {{ a?: number }} [o]
   */
  const frenziedGuard = (c, o = {}) => {
    let s = "";
    for (const a of PLACES) {
      const pts = swallowAt(c, a);
      s += skin(pts);
      const tip = pts[2] ?? c;
      for (const q of [pts[1] ?? c, pts[3] ?? c])
        s += `<line x1="${f(q[0])}" y1="${f(q[1])}" x2="${f(tip[0])}" y2="${f(tip[1])}" stroke="${STEEL.edge}" stroke-width="${f(u(0.6))}"/>`;
    }
    return o.a !== undefined && o.a < 1 ? `<g opacity="${f(o.a)}">${s}</g>` : s;
  };

  /** One swallowtail for a key. @param {Pt} m */
  const swallowGlyph = (m, a = Math.PI / 2) => {
    const d = /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
    return skin(swallowPts(m, d, rot(d, Math.PI / 2)));
  };

  // ---- the nicks against the guard (the rejected alternative) -----------------------

  /** B's nick turn off the facing (`NICK_TURN`), and the gaps, rad, where a nick touches a guard and is clear of it. */
  const NICK_TURN = Math.PI / 2 + 0.15;
  const TOUCH = 0.37;
  const CLEAR = 0.47;
  const away = (/** @type {number} */ a, /** @type {number} */ b) =>
    Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

  /**
   * What is left of each of B's two nicks beside J's three guards, 0..1, for
   * a body facing `v`: each fades out (smoothstep) as it comes within CLEAR of
   * a place and is gone at TOUCH. [the left nick, the right]. @param {Pt} v
   */
  const nickShares = (v) => {
    const a0 = Math.atan2(v[1], v[0]);
    return [-1, 1].map((side) => {
      const gap = Math.min(...PLACES.map((p) => away(a0 + side * NICK_TURN, p)));
      const x = Math.min(1, Math.max(0, (gap - TOUCH) / (CLEAR - TOUCH)));
      return x * x * (3 - 2 * x);
    });
  };

  /** Clip ids for the half nicks. */
  let clipCount = 0;

  /**
   * The rejected alternative: B's nicks, unchanged, each faded by its share
   * beside the guards. Each half is B's own drawing clipped to its side of
   * the facing. @param {Pt} c @param {Pt} v
   */
  const yieldingNicks = (c, v) => {
    const shares = nickShares(v);
    const n = B.nicks(c, v);
    const far = u(BODY * 4);
    const side = rot(v, Math.PI / 2);
    let s = "";
    [-1, 1].forEach((sd, i) => {
      const w = shares[i] ?? 0;
      if (w <= 0) return;
      clipCount += 1;
      const id = `m-nick-${String(S).replace(".", "_")}-${String(clipCount)}`;
      const a = add(c, v, -far),
        b = add(c, v, far);
      const q = [a, b, add(b, side, sd * far), add(a, side, sd * far)];
      s +=
        `<clipPath id="${id}"><polygon points="${q.map((p) => `${f(p[0])},${f(p[1])}`).join(" ")}"/></clipPath>` +
        `<g clip-path="url(#${id})" opacity="${f(w)}">${n}</g>`;
    });
    return s;
  };

  return {
    ...L,
    nicks: B.nicks,
    parryShape,
    feintPlace,
    feint,
    clinch,
    plate7,
    plateFor,
    justiceAt,
    MID,
    swallowAt,
    swallowGlyph,
    frenziedGuard,
    NICK_TURN,
    TOUCH,
    CLEAR,
    nickShares,
    yieldingNicks,
  };
};
