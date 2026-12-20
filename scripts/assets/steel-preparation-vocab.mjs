// The Steel preparations vocabulary: Ranger slice of #5273, Marksmanship,
// Expertise and Wilderness Survival board E, the nine preparations: Seeking
// Arrows, Read the Wind, Rapid Fire, Glass Arrows, Marksman's Wager, Expert
// Focus, Trapper's Focus, Barbed Arrows and Melandru's Arrows. It stacks on
// board D's `steel-payoff-vocab.mjs` (the return), on board C's and board
// A's (the point, the smear, the strike) and on the Warrior's steel vocab.
// Everything here is a shape in SVG at `S` px per game unit; the study
// script lays them out.
//
// What the nine add, and where it sits: THE RANGER IS PREPARED, NOT THE
// ARROW. A preparation is a self cast that puts a status on the Ranger, and
// every later arrow rides under it. Nothing on the wire says an arrow in
// flight is prepared, so the look lives at the Ranger and in the rider's
// own land:
// - the take (`cast`): board B's readied spark at the bow hand, growing
//   over the cast, with the preparation's own HEAD lit in its heart over
//   the last third. The spark says "a preparation"; the head says which;
// - the fletch (`onBody`): a short prepared arrow at the QUIVER SLOT, the
//   back shoulder, screen-fixed head-up, for the status's life. Its head is
//   the skill's: the eye (Seeking), the wind (Read the Wind), the pair
//   (Rapid Fire), the glass (Glass Arrows), the stake (Trapper's Focus, no
//   arrow at all), the bracket (Expert Focus), the barb (Barbed), the leaf
//   (Melandru's), the wager's mote (Marksman's Wager). Elites wear a gold
//   band on the shaft, board A's rim moved to the token;
// - the land (`impact` under the preparation's id): the hooks left in the
//   entry (Barbed, Melandru's; not board A's barb, Pin Down's ticks on the
//   shaft at the legs), the leaf-fall when Melandru's found an
//   enchantment, the shatter on a Glass Arrows block, the focus closing on
//   an Expert Focus hit, and the wager at the grip: board D's return won,
//   or the same blue leaving, lost;
// - the end: the snap, the fletch broken in two and falling, when Seeking
//   Arrows ends because an arrow failed (`endedBySwing`, or `spentBy` an
//   attack skill). Run out, stripped or swapped: the token just goes.
import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelPayoffVocab } from "./steel-payoff-vocab.mjs";

/** @typedef {[number, number]} Pt */

/**
 * @param {number} S px per game unit
 */
export const steelPreparationVocab = (S) => {
  const V = steelPayoffVocab(S);
  const { u, BODY, STEEL, ARROW, dir, rot, add, grip, head: headOf, entryOf } = V;

  /** Glass: the edge white at half alpha over an Energy-blue hairline. */
  const GLASS = { pane: STEEL.edge, paneA: 0.55, rim: STEEL.energy };

  /** The token's screen-fixed direction, head up and a little right. */
  const TD = /** @type {Pt} */ ([Math.cos(-1.13), Math.sin(-1.13)]);
  const TS = rot(TD, Math.PI / 2);

  // ---- where it sits ----------------------------------------------------------------

  /**
   * The quiver slot: the back shoulder, opposite the facing at 0.55 of the
   * body's radius, raised 6 u. The renderer has `facing` and `radius` on
   * `OnBodyFrame`, nothing more. @param {Pt} c @param {Pt} t
   */
  const slot = (c, t) => add(add(c, dir(c, t), -u(BODY * 0.55)), [0, -1], u(6));

  // ---- the heads ---------------------------------------------------------------------

  /** @typedef {(tip: Pt, d: Pt, side: Pt) => string} Head */

  /** The plain steel head: a 3.2 u triangle with a lit spine. @type {Head} */
  const plainHead = (tip, d, side) => {
    const base = add(tip, d, -u(3.2));
    return (
      poly([tip, add(base, side, -u(1.5)), add(base, side, u(1.5))], STEEL.iron, 1) +
      poly(
        [
          add(tip, d, -u(0.4)),
          add(add(base, d, u(0.4)), side, -u(1)),
          add(add(base, d, u(0.4)), side, u(1)),
        ],
        STEEL.steel,
        1,
      ) +
      line([add(tip, d, -u(0.6)), add(base, d, u(0.6))], STEEL.edge, u(0.5), 0.9)
    );
  };

  /** Seeking Arrows: the eye, a hollow steel ring for a head. @type {Head} */
  const eyeHead = (tip, d) => {
    const c = add(tip, d, -u(2));
    return (
      `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(2.2))}" fill="none" stroke="${STEEL.iron}" stroke-width="${f(u(2))}"/>` +
      `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(2.2))}" fill="none" stroke="${STEEL.edge}" stroke-width="${f(u(0.9))}"/>`
    );
  };

  /** Read the Wind: the plain head, and two wind lines trailing off the shaft. @type {Head} */
  const windHead = (tip, d, side) => {
    let s = plainHead(tip, d, side);
    for (const [k, sg] of /** @type {Array<[number, number]>} */ ([
      [5, -1],
      [7.5, 1],
    ])) {
      const a = add(add(tip, d, -u(k)), side, sg * u(2.6));
      const b = add(a, d, -u(5));
      s += line([a, b], STEEL.steel, u(0.9), 0.75);
    }
    return s;
  };

  /** Glass Arrows: the head a pane, white at half alpha with a blue rim. @type {Head} */
  const glassHead = (tip, d, side) => {
    const base = add(tip, d, -u(3.6));
    const pts = [tip, add(base, side, -u(1.8)), add(base, side, u(1.8))];
    return (
      poly(pts, GLASS.pane, GLASS.paneA, `stroke="${GLASS.rim}" stroke-width="${f(u(0.7))}"`) +
      disc(...add(tip, d, -u(1.6)), u(0.6), STEEL.edge, 1)
    );
  };

  /** Expert Focus: the plain head inside a steel bracket pair, a sight. @type {Head} */
  const bracketHead = (tip, d, side) => {
    let s = plainHead(tip, d, side);
    for (const sg of [-1, 1]) {
      const a = add(add(tip, d, u(0.8)), side, sg * u(3));
      const b = add(add(tip, d, -u(4)), side, sg * u(3));
      s +=
        line([a, b], STEEL.iron, u(1.8), 1) +
        line([a, b], STEEL.steel, u(0.8), 1) +
        line([a, add(a, side, -sg * u(1.4))], STEEL.steel, u(0.8), 1) +
        line([b, add(b, side, -sg * u(1.4))], STEEL.steel, u(0.8), 1);
    }
    return s;
  };

  /** Barbed Arrows: the plain head with two back-swept barbs at its base. @type {Head} */
  const barbHead = (tip, d, side) => {
    let s = plainHead(tip, d, side);
    const base = add(tip, d, -u(3));
    for (const sg of [-1, 1]) {
      const root = add(base, side, sg * u(0.8));
      const out = add(add(base, d, -u(2.6)), side, sg * u(2.6));
      s +=
        poly([root, out, add(base, d, -u(1.2))], STEEL.iron, 1) +
        line([add(root, d, -u(0.3)), add(out, d, u(0.4))], STEEL.steel, u(0.8), 1);
    }
    return s;
  };

  /** A leaf: a fletch-green ellipse with a dark midrib, `len` u along `d`. @param {Pt} p @param {Pt} d */
  const leaf = (p, d, len = 4, a = 1) => {
    const side = rot(d, Math.PI / 2);
    const tipP = add(p, d, u(len));
    const w = u(len * 0.38);
    return (
      poly(
        [p, add(add(p, d, u(len * 0.45)), side, -w), tipP, add(add(p, d, u(len * 0.45)), side, w)],
        ARROW.fletch,
        a,
        `stroke="${ARROW.fletchDark}" stroke-width="${f(u(0.45))}"`,
      ) + line([p, tipP], ARROW.fletchDark, u(0.4), a * 0.9)
    );
  };

  /** Melandru's Arrows: the barbed head, the vanes grown to leaves (drawn by the token). @type {Head} */
  const melandruHead = barbHead;

  // ---- the fletch, the token at the quiver slot --------------------------------------

  /**
   * The fletch: a 9 u prepared arrow lying at the quiver slot, head up,
   * `head` on it. `elite` bands the shaft gold; `leaves` are Melandru's
   * vanes; `mote` is the wager's blue at the nock; `a` is the whole's
   * opacity. `at` overrides the slot (the take's heart, the snap).
   * @param {Pt} c @param {Pt} t @param {Head} head
   * @param {{ elite?: boolean, leaves?: boolean, mote?: boolean, a?: number, at?: Pt, d?: Pt, len?: number }} [o]
   */
  const fletch = (c, t, head, o = {}) => {
    const d = o.d ?? TD;
    const side = rot(d, Math.PI / 2);
    const len = o.len ?? 9;
    const p = o.at ?? slot(c, t);
    const nock = add(p, d, -u(len / 2));
    const tip = add(p, d, u(len / 2));
    const a = o.a ?? 1;
    let s = line([nock, add(tip, d, -u(2.6))], STEEL.iron, u(2.4), a);
    s += line([nock, add(tip, d, -u(2.6))], ARROW.shaftLit, u(1), a);
    if (o.leaves === true) {
      for (const sg of [-1, 1])
        s += leaf(add(nock, d, u(0.5)), rot(add([0, 0], d, -1), sg * 0.75), 4.2, a);
    } else {
      for (const sg of [-1, 1]) {
        const a0 = add(nock, d, u(0.6));
        const b0 = add(nock, d, u(3.4));
        s += poly(
          [a0, add(a0, side, sg * u(1.8)), add(b0, side, sg * u(0.8)), b0],
          ARROW.fletch,
          0.95 * a,
          `stroke="${ARROW.fletchDark}" stroke-width="${f(u(0.4))}"`,
        );
      }
    }
    if (o.mote === true) s += disc(...add(nock, d, -u(1.2)), u(1.7), STEEL.energy, 0.95 * a);
    if (o.elite === true) {
      const m = add(p, d, -u(0.5));
      s += poly(
        [
          add(add(m, side, -u(1.8)), d, -u(0.8)),
          add(add(m, side, u(1.8)), d, -u(0.8)),
          add(add(m, side, u(1.8)), d, u(0.8)),
          add(add(m, side, -u(1.8)), d, u(0.8)),
        ],
        STEEL.eliteGold,
        a,
      );
    }
    s += head(tip, d, side);
    return a < 1 ? `<g opacity="${f(a)}">${s}</g>` : s;
  };

  /** Rapid Fire: two plain fletches side by side, 1.9 u apart. @param {Pt} c @param {Pt} t */
  const pair = (c, t, /** @type {Partial<Parameters<typeof fletch>[3]>} */ o = {}) => {
    const p = o.at ?? slot(c, t);
    return (
      fletch(c, t, plainHead, { ...o, at: add(p, TS, -u(1.9)) }) +
      fletch(c, t, plainHead, { ...o, at: add(add(p, TS, u(1.9)), TD, u(1.2)) })
    );
  };

  /**
   * Trapper's Focus: no arrow. An iron stake standing at the slot, a green
   * knot at its head and a trap's two teeth at its foot.
   * @param {Pt} c @param {Pt} t
   */
  const stake = (c, t, /** @type {{ a?: number, at?: Pt }} */ o = {}) => {
    const p = o.at ?? slot(c, t);
    const a = o.a ?? 1;
    const foot = add(p, [0, 1], u(4));
    const top = add(p, [0, -1], u(4.5));
    let s =
      line([foot, top], STEEL.ironDark, u(2.6), a) +
      line([foot, top], STEEL.iron, u(1.4), a) +
      line([add(foot, [0, -1], u(1)), add(top, [0, 1], u(1))], STEEL.steel, u(0.5), 0.8 * a);
    for (const sg of [-1, 1]) {
      const r = add(foot, [sg, 0], u(0.8));
      s += poly(
        [r, add(add(foot, [sg, 0], u(3.2)), [0, -1], u(2.2)), add(foot, [sg, 0], u(2.4))],
        STEEL.steel,
        a,
      );
    }
    s +=
      disc(top[0], top[1], u(1.9), ARROW.fletchDark, a) +
      disc(top[0], top[1], u(1.2), ARROW.fletch, a);
    s += poly(
      [
        add(p, [-1.8, -0.7], u(1)),
        add(p, [1.8, -0.7], u(1)),
        add(p, [1.8, 0.7], u(1)),
        add(p, [-1.8, 0.7], u(1)),
      ],
      STEEL.eliteGold,
      a,
    );
    return s;
  };

  // ---- the take ------------------------------------------------------------------------

  /**
   * The take: board B's readied spark at the bow hand, a six-point steel
   * spark growing 3 to 7 u over the cast (`k` 0..1), and over the last
   * third the skill's own token lit in its heart at 0.6 scale, in place of
   * the green heart. `elite` rims the spark gold. `token` draws the token
   * at a point: `(at, a) => svg`.
   * @param {Pt} c @param {Pt} t @param {number} k @param {(at: Pt, a: number) => string} token
   */
  const take = (c, t, k, token, elite = false) => {
    const g = grip(c, t);
    const r = u(3 + 4 * k);
    let s = V.star(g, r + u(1), STEEL.iron, 0.9, 6);
    if (elite) s += V.star(g, r + u(0.4), STEEL.eliteGold, 0.9, 6);
    s += V.star(g, r, STEEL.edge, 1, 6);
    const ka = Math.max(0, Math.min(1, (k - 0.66) / 0.34));
    if (ka <= 0) return s + disc(g[0], g[1], u(1.6), ARROW.fletch, 1);
    return s + token(g, ka);
  };

  // ---- the end -----------------------------------------------------------------------

  /**
   * The snap: Seeking Arrows' fletch broken in two at the slot, the halves
   * tilted apart and falling `k` of the 300 ms, fading. @param {Pt} c @param {Pt} t
   */
  const snap = (c, t, k = 0.5) => {
    const p = slot(c, t);
    const a = 1 - 0.7 * k;
    const drop = u(4 * k);
    const upper = add(add(p, TD, u(2.4)), [0, 1], drop);
    const lower = add(add(p, TD, -u(2.4)), [0, 1], drop * 1.3);
    const dU = rot(TD, -0.5 * k - 0.15);
    const dL = rot(TD, 0.7 * k + 0.2);
    let s = fletch(c, t, eyeHead, { at: upper, d: dU, len: 4.6, a });
    // the lower half: shaft and vanes only, no head
    const nock = add(lower, dL, -u(2.3));
    const brk = add(lower, dL, u(2.3));
    const side = rot(dL, Math.PI / 2);
    s += `<g opacity="${f(a)}">`;
    s += line([nock, brk], STEEL.iron, u(2.4), 1) + line([nock, brk], ARROW.shaftLit, u(1), 1);
    for (const sg of [-1, 1]) {
      const a0 = add(nock, dL, u(0.6));
      const b0 = add(nock, dL, u(3.4));
      s += poly(
        [a0, add(a0, side, sg * u(1.8)), add(b0, side, sg * u(0.8)), b0],
        ARROW.fletch,
        0.95,
        `stroke="${ARROW.fletchDark}" stroke-width="${f(u(0.4))}"`,
      );
    }
    s += `</g>`;
    return s;
  };

  // ---- the lands -----------------------------------------------------------------------

  /**
   * The hooks: Barbed and Melandru's rider on the hit, two back-swept iron
   * hooks standing out of the entry either side of the flight's line, lit
   * tips. Only on `applied` bleeding. Not board A's barb: that is Pin Down's
   * two ticks on the shaft, at the legs. @param {Pt} t @param {Pt} c
   */
  const hooks = (t, c) => {
    const e = entryOf(t, c);
    const d = dir(c, t);
    const side = rot(d, Math.PI / 2);
    let s = "";
    for (const sg of [-1, 1]) {
      const root = add(add(e, d, -u(1)), side, sg * u(1.2));
      const out = add(add(e, d, -u(6)), side, sg * u(5));
      const inner = add(add(e, d, -u(3)), side, sg * u(1.4));
      s +=
        poly([root, out, inner], STEEL.iron, 1) +
        line([add(root, d, -u(0.4)), add(out, d, u(0.5))], STEEL.edge, u(1.1), 0.95) +
        disc(out[0], out[1], u(1), STEEL.edge, 1);
    }
    return s;
  };

  /**
   * The leaf-fall: Melandru's found an enchantment, `damage >= 1` in its own
   * message. Three leaves scattering off the entry, up and away from the
   * flight. @param {Pt} t @param {Pt} c
   */
  const leafFall = (t, c, k = 1) => {
    const e = entryOf(t, c);
    const d = dir(c, t);
    let s = "";
    for (const [ang, far, len] of /** @type {Array<[number, number, number]>} */ ([
      [-2.3, 5, 4],
      [-1.6, 8, 3.4],
      [-2.9, 7.5, 3],
    ])) {
      const dd = rot(d, ang);
      const p = add(e, dd, u(far) * k);
      s += leaf(p, rot(dd, 0.9), len, 1 - 0.3 * k);
    }
    return s;
  };

  /**
   * The shatter: Glass Arrows' rider on a block, the blocker with `applied`
   * bleeding. Five glass shards bursting off the guard point, a pane core.
   * @param {Pt} t @param {Pt} c
   */
  const shatter = (t, c, k = 1) => {
    const d = dir(c, t);
    const g = add(entryOf(t, c), d, -u(3));
    let s = disc(g[0], g[1], u(2.6), GLASS.pane, GLASS.paneA);
    for (const [ang, far, len] of /** @type {Array<[number, number, number]>} */ ([
      [-2.2, 4, 4.5],
      [-1.4, 6, 3.4],
      [-2.9, 6.5, 3.8],
      [2.4, 5, 3.2],
      [3.4, 7, 2.8],
    ])) {
      const dd = rot(d, ang);
      const p = add(g, dd, u(far) * k);
      const side = rot(dd, Math.PI / 2);
      const tipP = add(p, dd, u(len));
      s += poly(
        [
          p,
          add(add(p, dd, u(len * 0.35)), side, -u(0.9)),
          tipP,
          add(add(p, dd, u(len * 0.35)), side, u(0.9)),
        ],
        GLASS.pane,
        GLASS.paneA + 0.2,
        `stroke="${GLASS.rim}" stroke-width="${f(u(0.5))}"`,
      );
    }
    return s;
  };

  /**
   * The focus: Expert Focus's rider on an attack skill's hit, one `damage`
   * in its own message. The worn bracket pair at the entry, twice the size,
   * closing over 300 ms (`k` 0 open, 1 closed). @param {Pt} t @param {Pt} c
   */
  const focus = (t, c, k = 1) => {
    const e = entryOf(t, c);
    const d = dir(c, t);
    const side = rot(d, Math.PI / 2);
    const gap = u(6.5 - 2.5 * k);
    let s = "";
    for (const sg of [-1, 1]) {
      const a = add(add(e, d, u(3)), side, sg * gap);
      const b = add(add(e, d, -u(5)), side, sg * gap);
      s +=
        line([a, b], STEEL.iron, u(2.2), 1) +
        line([a, b], STEEL.steel, u(1), 1) +
        line([a, add(a, side, -sg * u(2.4))], STEEL.steel, u(1), 1) +
        line([b, add(b, side, -sg * u(2.4))], STEEL.steel, u(1), 1);
    }
    return s;
  };

  /**
   * The wager lost: Marksman's Wager's `energy-loss` on the Ranger, nobody
   * hit. Board D's return in reverse: the blue star at the grip and two
   * motes leaving up off the bow hand, fading. @param {Pt} c @param {Pt} t
   */
  const wagerLost = (c, t, k = 1) => {
    const g = grip(c, t);
    const m1 = add(g, [0.3, -1], u(5 + 5 * k));
    const m2 = add(g, [-0.4, -1], u(10 + 7 * k));
    return (
      V.star(g, u(3.6), STEEL.energy, 0.95) +
      disc(m1[0], m1[1], u(1.7), STEEL.energy, 0.9 - 0.4 * k) +
      disc(m2[0], m2[1], u(1.3), STEEL.energy, 0.55 - 0.3 * k)
    );
  };

  /** The wager won: board D's return, the Energy drawn in along the shot's line. */
  const wagerWon = V.returned;

  // ---- the nine, named -----------------------------------------------------------------

  /**
   * Each skill's token at a point, `(c, t, o) => svg`, for the worn mark,
   * the take's heart and the reads-apart row.
   * @type {Record<string, (c: Pt, t: Pt, o?: { at?: Pt, a?: number }) => string>}
   */
  const TOKEN = {
    "seeking-arrows": (c, t, o = {}) => fletch(c, t, eyeHead, o),
    "read-the-wind": (c, t, o = {}) => fletch(c, t, windHead, o),
    "rapid-fire": (c, t, o = {}) => pair(c, t, o),
    "glass-arrows": (c, t, o = {}) => fletch(c, t, glassHead, { ...o, elite: true }),
    "marksmans-wager": (c, t, o = {}) => fletch(c, t, plainHead, { ...o, elite: true, mote: true }),
    "expert-focus": (c, t, o = {}) => fletch(c, t, bracketHead, o),
    "trappers-focus": (c, t, o = {}) => stake(c, t, o),
    "barbed-arrows": (c, t, o = {}) => fletch(c, t, barbHead, o),
    "melandrus-arrows": (c, t, o = {}) =>
      fletch(c, t, melandruHead, { ...o, elite: true, leaves: true }),
  };
  /** The elites, for the take's gold rim. */
  const ELITE = new Set(["glass-arrows", "marksmans-wager", "trappers-focus", "melandrus-arrows"]);

  /**
   * A skill's take at `k` of the cast: the spark with its token in the heart.
   * @param {string} id @param {Pt} c @param {Pt} t @param {number} k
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
      ELITE.has(id),
    );
  };

  return {
    ...V,
    GLASS,
    TD,
    TS,
    slot,
    plainHead,
    eyeHead,
    windHead,
    glassHead,
    bracketHead,
    barbHead,
    melandruHead,
    leaf,
    fletch,
    pair,
    stake,
    take,
    takeOf,
    TOKEN,
    ELITE,
    snap,
    hooks,
    leafFall,
    shatter,
    focus,
    wagerLost,
    wagerWon,
    headOf,
  };
};
