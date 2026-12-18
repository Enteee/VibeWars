// The Arcane marks of Illusion Magic: Mesmer slice 4 of #5273, built on the
// Arcane vocabulary of `arcane-study-vocab.mjs` (#5350's pane, thread,
// shards, motes, ghost) and the hex board's `arcane-status-vocab.mjs` (the
// pane hung at the hex slot, the shatter, the end).
//
// Domination is the mind under attack: a shard of mirror hung beside the
// head. Illusion is the mind deceived: what the foe sees is not there. Its
// mark is **the phantasm**, a ghost of the body's own outline standing a
// half-step off it, lilac on plum, faint, with a pale face: the thing the foe
// believes in. Where the ghost stands says what the hex does:
//   behind    degeneration: the phantasm stands up and behind the body and
//             feeds on it, motes rising from the head into the ghost (board A)
//   ahead     the misstep: the phantasm steps into the swing; the foe strikes
//             the image and the image shatters (board B)
//   trailing  the burden: the phantasm drags behind, a glass chain from its
//             heel to the body's (board C)
//   over      the mask: the phantasm stands on the body, larger and brighter:
//             an illusion worn (the Visages, the self illusions; board C)
// The hex itself still hangs the pane at the slot, in the hex board's three
// silhouettes (whole, cocked, frosted), with one tell: an Illusion pane is
// **silvered**, a second highlight bar along its lower right. A window shows
// what is there; a mirror shows what is not. The glyph on the pane is a tiny
// figure, the phantasm again, varied by skill.
import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { arcaneVocab } from "./arcane-study-vocab.mjs";
import { arcaneStatusVocab } from "./arcane-status-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {import("./arcane-status-vocab.mjs").Kind} Kind */
/**
 * @typedef {"phantasm" | "nightmare" | "phantom" | "shrinking" | "anguish" | "migraine" | "pain" | "remorse" | "recurring" | "accumulated"} IllusionGlyph
 */
/** @typedef {"behind" | "ahead" | "trailing" | "over"} Stand */
/** @typedef {{ k?: number, a?: number, kind?: Kind, rnd?: Rnd, elite?: boolean, lit?: boolean, fan?: number, crack?: number }} IllusionMarkOpts */
/** @typedef {{ k?: number, a?: number, scale?: number, face?: boolean }} PhantasmOpts */

export const arcaneIllusionVocab = (/** @type {number} */ S) => {
  const K = arcaneStatusVocab(S);
  const G = arcaneVocab(S);
  const { u, BODY, TAU, ARCANE, GOLD, hand, head, feet, slot, flashAt } = K;
  const { sheet, ering, motes } = G;
  const R = BODY * S;
  const PANE_W = 5.2;
  const PANE_H = 7.2;
  const tiltOf = (/** @type {Kind} */ kind) => (kind === "cocked" ? 0.5 : 0.25);
  /** The pane's centre for a kind, as the hex board hangs it. @param {Pt} b @param {Kind} kind */
  const paneAt = (b, kind) => {
    const s = slot(b);
    return /** @type {Pt} */ (kind === "cocked" ? [s[0] + u(0.6), s[1] + u(0.4)] : s);
  };

  // ---- the phantasm -----------------------------------------------------------------

  /** Where the phantasm stands, in body radii from the body centre. @type {Record<Stand, [number, number]>} */
  const STAND = {
    behind: [-0.75, -0.5],
    ahead: [0.7, 0.25],
    trailing: [-1.35, 0.15],
    over: [0, 0],
  };
  /** The phantasm's centre for a body `b` standing `where`. @param {Pt} b @param {Stand} where */
  const standAt = (b, where) => {
    const [dx, dy] = STAND[where];
    return /** @type {Pt} */ ([b[0] + R * dx, b[1] + R * dy]);
  };
  /** The phantasm's head point. @param {Pt} b @param {Stand} where */
  const ghostHead = (b, where) => {
    const c = standAt(b, where);
    return /** @type {Pt} */ ([c[0], c[1] - R * 0.42 * (where === "over" ? 1.15 : 1)]);
  };
  /**
   * The phantasm: a ghost of the body's outline standing `where`, plum under
   * lilac, with a pale face. `k` forms it (0 a point at the body's centre,
   * 1 standing), `scale` its size against the body (the mask's is 1.15),
   * `face` the pale disc at its head.
   * @param {Pt} b @param {Stand} where @param {PhantasmOpts} [o]
   */
  const phantasm = (b, where, o = {}) => {
    const { k = 1, a = 1, scale = where === "over" ? 1.15 : 1, face = true } = o;
    const on = Math.min(1, Math.max(0, k));
    const t = standAt(b, where);
    const c = /** @type {Pt} */ ([b[0] + (t[0] - b[0]) * on, b[1] + (t[1] - b[1]) * on]);
    const r = R * scale * (0.3 + 0.7 * on);
    const aa = a * (where === "over" ? 0.85 : 0.9);
    // a filled plum disc (the mask's is thinner, so the body under it keeps
    // its team ring), a plum outer ring, the lilac outline, a faint inner ring
    let s =
      disc(c[0], c[1], r, ARCANE.plum, (where === "over" ? 0.25 : 0.45) * aa) +
      ering(c, r, r, ARCANE.plum, u(2), 0.7 * aa) +
      ering(c, r, r, ARCANE.pane, u(1), 0.95 * aa) +
      ering(c, r * 0.7, r * 0.7, ARCANE.pane, u(0.5), 0.3 * aa);
    if (face) {
      // the pale face sits inside the outline, in the hood of it: not above
      // the silhouette, where the body's bars are
      const hd = /** @type {Pt} */ ([c[0], c[1] - r * 0.42]);
      s += disc(hd[0], hd[1], u(3.4) * scale * on, ARCANE.glass, 0.85 * aa);
      s += disc(hd[0], hd[1], u(2.1) * scale * on, ARCANE.pane, 0.8 * aa);
    }
    return s;
  };
  /**
   * The feed: `n` motes rising from the body's head into the phantasm behind
   * it, `k` of the way. Health degeneration: the image eats what it is fed.
   * @param {Pt} b @param {number} n @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const feed = (b, n, rnd, k = 0.6, a = 1) => {
    // from the body's rim on the ghost's side into the ghost's chest: the line
    // stays below the bars, which the renderer owns
    const to = standAt(b, "behind");
    const d = Math.hypot(to[0] - b[0], to[1] - b[1]) || 1;
    const dir = /** @type {Pt} */ ([(to[0] - b[0]) / d, (to[1] - b[1]) / d]);
    const from = /** @type {Pt} */ ([b[0] + dir[0] * R * 0.45, b[1] + dir[1] * R * 0.45]);
    let s = "";
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n + k) % 1;
      const p = /** @type {Pt} */ ([
        from[0] + (to[0] - from[0]) * t - dir[1] * (rnd() - 0.5) * u(5),
        from[1] + (to[1] - from[1]) * t + dir[0] * (rnd() - 0.5) * u(5),
      ]);
      const sz = u(1.7) * (1 - t * 0.3);
      s += poly(
        [
          [p[0] - sz, p[1] - sz],
          [p[0] + sz, p[1] - sz],
          [p[0] + sz, p[1] + sz],
          [p[0] - sz, p[1] + sz],
        ],
        ARCANE.mote,
        (0.95 - t * 0.35) * a,
        ` stroke="${ARCANE.plum}" stroke-width="${f(u(0.4))}" stroke-opacity="${f(0.8 * a)}"`,
      );
    }
    return s;
  };
  /**
   * The phantasm shattering: it was never there. Its outline breaks into
   * `n` shards flying off the body, `k` 1 the burst, 1.5 falling.
   * @param {Pt} b @param {Stand} where @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const dispel = (b, where, rnd, k = 1, a = 1) => {
    const c = standAt(b, where);
    const n = 7;
    let s = "";
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.4;
      const d = R * (0.6 + 0.9 * (k - 0.6)) + rnd() * u(2);
      const p = /** @type {Pt} */ ([
        c[0] + Math.cos(ang) * d,
        c[1] + Math.sin(ang) * d * 0.7 + u(4) * Math.max(0, k - 1),
      ]);
      const sz = u(1.6) * (1.4 - k * 0.5);
      const fade = Math.max(0, 1.3 - k * 0.6) * a;
      s += poly(
        [
          [p[0], p[1] - sz],
          [p[0] + sz * 0.6, p[1]],
          [p[0], p[1] + sz],
          [p[0] - sz * 0.6, p[1]],
        ],
        ARCANE.pane,
        0.8 * fade,
        ` stroke="${ARCANE.plum}" stroke-width="${f(u(0.4))}" stroke-opacity="${f(0.8 * fade)}"`,
      );
    }
    if (k <= 1.1)
      s += ering(c, R * 0.9 * k, R * 0.9 * k, ARCANE.pink, u(0.8), 0.6 * a * (1.1 - k) * 3);
    return s;
  };

  // ---- the pane and its glyphs ------------------------------------------------------

  /** Glyph points in pane units round `c`, scaled `s`. @param {Pt} c @param {number} s @param {Array<[number, number]>} pts */
  const at = (c, s, pts) =>
    pts.map(([x, y]) => /** @type {Pt} */ ([c[0] + u(x) * s, c[1] + u(y) * s]));
  /** A glyph stroke: plum under glass. @param {Pt[]} pts @param {number} a @param {boolean} [closed] */
  const gstroke = (pts, a, closed = false) => {
    const P = closed ? [...pts, pts[0]] : pts;
    return line(P, ARCANE.plum, u(1.1), 0.9 * a) + line(P, ARCANE.glass, u(0.45), 0.9 * a);
  };
  /** A glyph dot. @param {Pt} c @param {number} r @param {number} a */
  const gdot = (c, r, a) =>
    disc(c[0], c[1], u(r), ARCANE.plum, 0.9 * a) +
    disc(c[0], c[1], u(r) * 0.5, ARCANE.glass, 0.9 * a);
  /** The little figure every Illusion glyph varies: a head dot and a shoulder arc. @param {Pt} c @param {number} s @param {number} a @param {number} [dx] @param {number} [dy] */
  const fig = (c, s, a, dx = 0, dy = 0) => {
    const o = /** @type {Pt} */ ([c[0] + u(dx) * s, c[1] + u(dy) * s]);
    return (
      gdot(/** @type {Pt} */ ([o[0], o[1] - u(1.4) * s]), 0.55, a) +
      gstroke(
        at(o, s, [
          [-1.3, 1.6],
          [-1.1, 0.1],
          [0, -0.4],
          [1.1, 0.1],
          [1.3, 1.6],
        ]),
        a,
      )
    );
  };
  /** @type {Record<IllusionGlyph, (c: Pt, s: number, a: number) => string>} */
  const GLYPH = {
    // the phantasm: the figure alone
    phantasm: (c, s, a) => fig(c, s, a),
    // the nightmare: the figure under a jagged crown
    nightmare: (c, s, a) =>
      fig(c, s, a, 0, 0.5) +
      gstroke(
        at(c, s, [
          [-1.3, -1.3],
          [-0.7, -2.2],
          [0, -1.4],
          [0.7, -2.2],
          [1.3, -1.3],
        ]),
        a,
      ),
    // phantom pain: the figure with the deep wound's notch cut in its side
    phantom: (c, s, a) =>
      fig(c, s, a) +
      gstroke(
        at(c, s, [
          [1.6, -0.2],
          [0.6, 0.6],
          [1.6, 1.4],
        ]),
        a,
      ),
    // shrinking armor: two chevrons closing in on the figure's head
    shrinking: (c, s, a) =>
      gdot(/** @type {Pt} */ ([c[0], c[1] - u(0.2) * s]), 0.55, a) +
      gstroke(
        at(c, s, [
          [-1.6, -1.2],
          [0, -2.2],
          [1.6, -1.2],
        ]),
        a,
      ) +
      gstroke(
        at(c, s, [
          [-1.6, 2.2],
          [0, 1.2],
          [1.6, 2.2],
        ]),
        a,
      ),
    // crippling anguish: the figure with a chain link under it
    anguish: (c, s, a) =>
      fig(c, s, a, 0, -0.6) +
      gstroke(
        at(c, s, [
          [-0.9, 1.6],
          [-0.9, 2.4],
          [0.9, 2.4],
          [0.9, 1.6],
        ]),
        a,
        true,
      ),
    // migraine: a zigzag through the head
    migraine: (c, s, a) =>
      fig(c, s, a, 0, 0.4) +
      gstroke(
        at(c, s, [
          [-1.8, -1.2],
          [-0.9, -1.8],
          [0, -1.0],
          [0.9, -1.8],
          [1.8, -1.2],
        ]),
        a,
      ),
    // illusion of pain: the figure over a pulse line
    pain: (c, s, a) =>
      fig(c, s, a, 0, -0.7) +
      gstroke(
        at(c, s, [
          [-1.8, 2.0],
          [-0.8, 2.0],
          [-0.4, 1.1],
          [0.2, 2.6],
          [0.6, 2.0],
          [1.8, 2.0],
        ]),
        a,
      ),
    // images of remorse: two figures, one a step behind
    remorse: (c, s, a) => fig(c, s * 0.8, a * 0.6, -0.7, -0.6) + fig(c, s * 0.8, a, 0.6, 0.6),
    // recurring insecurity: the figure inside a loop with an arrowhead
    recurring: (c, s, a) => {
      const r = u(2.4) * s;
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const ang = -TAU * 0.15 + (i / 10) * TAU * 0.78;
        pts.push(/** @type {Pt} */ ([c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r]));
      }
      const e = pts[pts.length - 1];
      return (
        fig(c, s * 0.7, a) +
        gstroke(pts, a) +
        gstroke(
          [
            /** @type {Pt} */ ([e[0] - u(0.9) * s, e[1] - u(0.2) * s]),
            e,
            /** @type {Pt} */ ([e[0] + u(0.2) * s, e[1] - u(0.9) * s]),
          ],
          a,
        )
      );
    },
    // accumulated pain: the deep wound's notch alone, two hairlines beside it (the two hexes)
    accumulated: (c, s, a) =>
      gstroke(
        at(c, s, [
          [-0.2, -1.6],
          [-1.2, 0],
          [-0.2, 1.6],
        ]),
        a,
      ) +
      gstroke(
        at(c, s, [
          [0.8, -1.2],
          [0.8, 1.2],
        ]),
        a,
      ) +
      gstroke(
        at(c, s, [
          [1.6, -1.2],
          [1.6, 1.2],
        ]),
        a,
      ),
  };

  /**
   * The silvered pane: the hex board's pane at the slot with a second
   * highlight bar along its lower right (a mirror, not a window) and an
   * Illusion glyph. Options as the hex board's mark: `kind`, `k` forms it,
   * `crack`, `elite` gold edge, `lit` flash, `fan` for the stack.
   * @param {Pt} b @param {IllusionGlyph} glyph @param {IllusionMarkOpts} [o]
   */
  const mark = (b, glyph, o = {}) => {
    const {
      k = 1,
      a = 1,
      kind = "frosted",
      rnd = () => 0.5,
      elite = false,
      lit = false,
      fan = 0,
      crack = 0,
    } = o;
    const on = Math.min(k, 1);
    const sc = 0.3 + 0.7 * on;
    const tilt = tiltOf(kind);
    const p0 = paneAt(b, kind);
    const p = /** @type {Pt} */ ([p0[0] - u(2.4) * fan, p0[1] - u(2.6) * fan]);
    let s = K.pane(p, PANE_W, PANE_H, on + crack, a, tilt, rnd);
    const q = sheet(p, u(PANE_W), u(PANE_H), tilt, sc * 0.86);
    if (kind === "frosted")
      s += poly(sheet(p, u(PANE_W), u(PANE_H), tilt, sc * 0.84), ARCANE.weary, 0.5 * a);
    // the silvering: the lower-right edge of the sheet (corners 2 -> 3) carries a glass bar
    s += line([q[2], q[3]], ARCANE.glass, u(0.7), 0.85 * a * on);
    if (kind === "cocked") {
      s += line(
        [p, /** @type {Pt} */ ([(q[0][0] + p[0]) / 2, (q[0][1] + p[1]) / 2])],
        ARCANE.plum,
        u(0.8),
        0.8 * a,
      );
      s += line(
        [p, /** @type {Pt} */ ([(q[0][0] + p[0]) / 2, (q[0][1] + p[1]) / 2])],
        ARCANE.glass,
        u(0.35),
        0.8 * a,
      );
    }
    if (elite)
      s += poly(
        sheet(p, u(PANE_W), u(PANE_H), tilt, sc * 1.12),
        "none",
        0,
        ` stroke="${GOLD}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(0.8 * a)}" stroke-linejoin="round"`,
      );
    s += GLYPH[glyph](p, sc, a * on);
    if (lit) s += flashAt(p, 4.5, 0.7 * a);
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  /**
   * The strike pane with the deep wound's notch: Accumulated Pain's hit,
   * the hex board's pane round the head point at `k`, 20 u wide, with the
   * notch glyph on it. @param {Pt} b @param {number} [k] @param {number} [a] @param {Rnd} [rnd]
   */
  const strikePane = (b, k = 1, a = 1, rnd = () => 0.5) => {
    const hd = head(b);
    return K.pane(hd, 20, 16, k, a, 0.25, rnd) + GLYPH.accumulated(hd, 2.2 * Math.min(1, k), a);
  };

  /**
   * The end that wounds: the pane dissolving as the hex board's `leave`,
   * and the phantasm stepping into the body (k 0 behind, 1 gone into it),
   * leaving the condition's cue behind. @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const stepIn = (b, rnd, k = 0.5, a = 1) => {
    const t = standAt(b, "behind");
    const c = /** @type {Pt} */ ([t[0] + (b[0] - t[0]) * k, t[1] + (b[1] - t[1]) * k]);
    const r = R * (1 - 0.35 * k);
    return (
      ering(c, r, r, ARCANE.plum, u(1.6), 0.55 * a * (1 - k * 0.6)) +
      ering(c, r, r, ARCANE.pane, u(0.8), 0.8 * a * (1 - k * 0.6)) +
      ering(b, R * (1 + 0.25 * k), R * (1 + 0.25 * k), ARCANE.pink, u(0.8), 0.7 * a * k) +
      K.leave(b, rnd, k, a)
    );
  };

  /**
   * The pulse: Illusion of Pain's second. A pink ring leaving the body
   * (`k` 0..1) and one mote rising into the phantasm: damage that is also
   * degeneration. @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const pulse = (b, rnd, k = 0.5, a = 1) =>
    ering(
      b,
      R * (0.9 + 0.5 * k),
      R * (0.9 + 0.5 * k) * 0.8,
      ARCANE.pink,
      u(0.8),
      0.8 * a * (1 - k),
    ) +
    K.spark(head(b), 2.2 * (1 - k * 0.5), a * (1 - k * 0.5)) +
    feed(b, 1, rnd, k, a);

  /**
   * The cast of an Illusion hex: the hex board's cast (glyph ring at the
   * hand, thread to the slot) and the phantasm forming behind the target,
   * `k` of the way. @param {Pt} c @param {Pt} t @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const castIllusion = (c, t, rnd, k = 0.6, a = 1) =>
    K.castHex(c, t, rnd, a) + phantasm(t, "behind", { k, a });

  return {
    ...K,
    sheet,
    ering,
    motes,
    hand,
    feet,
    u,
    R,
    STAND,
    standAt,
    ghostHead,
    phantasm,
    feed,
    dispel,
    mark,
    strikePane,
    stepIn,
    pulse,
    castIllusion,
    fig,
    gstroke,
    gdot,
    gat: at,
    shards: G.shards,
    GLYPH,
    PANE_W,
    PANE_H,
  };
};
