// The Arcane marks worn on a body: Mesmer slice 2 of #5273, the Domination
// Magic hexes, built on the Arcane vocabulary of `arcane-study-vocab.mjs`
// (#5350's pane, glyph ring, thread, shards, motes, snap). Each worn mark
// returns what lies under the body (`under`: nothing, Arcane draws nothing on
// the ground but dust) and what sits on it (`over`: the pane), as the Holy,
// Earth and Dark statuses boards did, so a body can wear several at once.
//
// The Arcane hex is a pane of glass hung beside the head, at the right
// shoulder slot (the hex's place since Rodgort's Mark): a shard of mirror
// stuck in the mind. The renderer's violet halo stays the read of "hexed";
// the pane says Arcane, and its silhouette says what kind:
//   whole    a recurring hex: it shatters when it triggers and forms again
//            (Backfire, Empathy, Wastrel's Demise, Mind Wrack, Panic, Visions)
//   cocked   a one-shot hex, leaning hard with a hairline already in it: it
//            shatters once and is gone (Diversion, Shame, Guilt, Mistrust,
//            Wastrel's Worry, Price of Pride)
//   frosted  a passive hex, the glass gone matte: nothing to trigger
//            (Ignorance, Power Flux's degeneration, the Conundrum's slowing)
// and the glyph on the pane says which hex. A trigger is always the same
// beat: the pane flashes and shatters toward the head, and what the hex does
// is drawn where it happens: damage is a pink spark at the head, a failed
// spell is the snap at the hand, lost energy is motes rising, stolen energy
// is motes on a thread to the caster's hand. Nothing shakes, nothing is
// drawn from the caster when a hex triggers: the caster may be across the
// map. A mark ends by dissolving into dust that settles at the feet.
//
// The pane is plum-edged like every Arcane shape, so it reads on pale
// floors; its glass highlight carries it on dark ones. Nothing on the body
// needs a floor rule, and nothing reaches the health bar at r+8.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { arcaneVocab } from "./arcane-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {"whole" | "cocked" | "frosted"} Kind */
/** @typedef {{ k?: number, a?: number, kind?: Kind, crack?: number, rnd?: Rnd, elite?: boolean, fill?: number, lit?: boolean, fan?: number }} MarkOpts */
/**
 * @typedef {"backfire" | "empathy" | "worry" | "demise" | "wrack" | "overload" | "diversion" | "shame" | "guilt" | "mistrust" | "ignorance" | "panic" | "conundrum" | "pride" | "flux" | "visions"} Glyph
 */

export const arcaneStatusVocab = (/** @type {number} */ S) => {
  const A = arcaneVocab(S);
  const {
    u,
    BODY,
    HEAD,
    ARCANE,
    along,
    hand,
    head,
    feet,
    sheet,
    ering,
    pane,
    cracks,
    shards,
    spark,
    dust,
    glyphRing,
    handRing,
    seal,
    thread,
    motes,
    snap,
    casting,
    echo,
    ghost,
  } = A;
  const TAU = Math.PI * 2;
  const R = BODY * S;
  const GOLD = ARCANE.eliteGold;
  const FRIEND = "#59c2ff";
  const FOE = "#ff7b72";
  const PANE_W = 5.2;
  const PANE_H = 7.2;

  /** The hex slot: beside the head, on the body's right, inside r+6. @param {Pt} b */
  const slot = (b) => /** @type {Pt} */ ([b[0] + R * 0.82, b[1] - R * 0.8]);
  /** Where a cocked pane hangs: the slot, a touch higher. @param {Pt} b @param {Kind} kind */
  const paneAt = (b, kind) => {
    const c = slot(b);
    return kind === "cocked" ? /** @type {Pt} */ ([c[0], c[1] - u(1)]) : c;
  };
  const tiltOf = (/** @type {Kind} */ kind) => (kind === "cocked" ? 0.5 : 0.25);

  /** A flash at `p`: glass white in a pink ring. @param {Pt} p @param {number} r @param {number} [a] */
  const flashAt = (p, r, a = 1) => {
    const al = Math.max(0, Math.min(1, a));
    return (
      disc(p[0], p[1], u(r), ARCANE.pane, 0.25 * al) +
      disc(p[0], p[1], u(r) * 0.6, ARCANE.glass, 0.6 * al) +
      disc(p[0], p[1], u(r) * 0.3, ARCANE.glass, 0.95 * al) +
      ering(p, u(r), u(r), ARCANE.pink, u(0.9), 0.8 * al)
    );
  };

  // ---- glyphs --------------------------------------------------------------------

  /** A glyph stroke: plum under glass, so it reads on the lilac pane. @param {Pt[]} pts @param {number} a @param {string} [col] */
  const gstroke = (pts, a, col = ARCANE.glass) =>
    line(pts, ARCANE.plum, u(1.5), 0.85 * a) + line(pts, col, u(0.7), 0.95 * a);
  /** Glyph points in pane units round `c`, scaled `s`. @param {Pt} c @param {number} s @param {Array<[number, number]>} pts */
  const at = (c, s, pts) =>
    pts.map(([x, y]) => /** @type {Pt} */ ([c[0] + u(x) * s, c[1] + u(y) * s]));
  /** An arc of points. @param {number} r @param {number} a0 @param {number} a1 @param {number} [n] */
  const arc = (r, a0, a1, n = 9) => {
    const pts = /** @type {Array<[number, number]>} */ ([]);
    for (let i = 0; i <= n; i++) {
      const t = a0 + ((a1 - a0) * i) / n;
      pts.push([Math.cos(t) * r, Math.sin(t) * r]);
    }
    return pts;
  };
  /** A small dot in a team colour: never large, it only says whose spell. @param {Pt} p @param {string} col @param {number} a */
  const teamDot = (p, col, a) =>
    disc(p[0], p[1], u(1.05), ARCANE.plum, 0.9 * a) + disc(p[0], p[1], u(0.65), col, 0.95 * a);
  /** The bar of "the next spell fails". @param {Pt} c @param {number} s @param {number} a */
  const bar = (c, s, a) =>
    gstroke(
      at(c, s, [
        [-1.5, -0.3],
        [1.5, -0.3],
      ]),
      a,
    );

  /** @type {Record<Glyph, (c: Pt, s: number, a: number) => string>} */
  const GLYPH = {
    // the cast turned back: a hook arrow pointing at the head
    backfire: (c, s, a) =>
      gstroke(
        at(c, s, [
          [1.3, 1.4],
          [1.3, -1.1],
          [-1.1, -1.1],
        ]),
        a,
      ) +
      gstroke(
        at(c, s, [
          [-0.3, -1.8],
          [-1.2, -1.1],
          [-0.3, -0.4],
        ]),
        a,
      ),
    // the blow turned back: a sword, blade diagonal, a short guard
    empathy: (c, s, a) =>
      gstroke(
        at(c, s, [
          [-1.4, 1.5],
          [1.3, -1.3],
        ]),
        a,
      ) +
      gstroke(
        at(c, s, [
          [-0.1, 1.2],
          [1.0, 0.2],
        ]),
        a,
      ),
    // the hourglass of a worry: sand still up
    worry: (c, s, a) =>
      gstroke(
        at(c, s, [
          [-1.1, -1.5],
          [1.1, -1.5],
          [-1.1, 1.5],
          [1.1, 1.5],
          [-1.1, -1.5],
        ]),
        a,
      ),
    // the hourglass of the demise: the lower bulb filled, the sand ran
    demise: (c, s, a) =>
      GLYPH.worry(c, s, a) +
      poly(
        at(c, s, [
          [0, 0.3],
          [-0.9, 1.4],
          [0.9, 1.4],
        ]),
        ARCANE.glass,
        0.95 * a,
      ),
    // the web: three glass hairlines from the centre, the first cracks of a mind
    wrack: (c, s, a) =>
      [0, 1, 2]
        .map((i) => {
          const t = -TAU / 4 + (i * TAU) / 3;
          return gstroke(
            at(c, s, [
              [0, 0],
              [Math.cos(t) * 1.6, Math.sin(t) * 1.6],
            ]),
            a,
          );
        })
        .join(""),
    // the burst: four short radial strokes
    overload: (c, s, a) =>
      [0, 1, 2, 3]
        .map((i) => {
          const t = TAU / 8 + (i * TAU) / 4;
          return gstroke(
            at(c, s, [
              [Math.cos(t) * 0.5, Math.sin(t) * 0.5],
              [Math.cos(t) * 1.6, Math.sin(t) * 1.6],
            ]),
            a,
          );
        })
        .join(""),
    // the recharge coil: an open ring with a barb
    diversion: (c, s, a) =>
      gstroke(at(c, s, arc(1.3, -TAU / 4, TAU * 0.55)), a) +
      gstroke(
        at(c, s, [
          [0.9, -1.6],
          [0.1, -1.3],
          [0.6, -0.5],
        ]),
        a,
      ),
    // the bar over the foe's ally: its spell on its own side fails
    shame: (c, s, a) => bar(c, s, a) + teamDot(at(c, s, [[0, 1.0]])[0], FOE, a),
    // the bar over our ally: its spell on our side fails
    guilt: (c, s, a) => bar(c, s, a) + teamDot(at(c, s, [[0, 1.0]])[0], FRIEND, a),
    // the bar, and the spark of the damage it deals round the foe
    mistrust: (c, s, a) => bar(c, s, a) + spark(at(c, s, [[0, 1.0]])[0], 1.5, a),
    // a signet's seal, barred, grey: no signets
    ignorance: (c, s, a) =>
      gstroke(
        at(c, s, [
          [0, -1.5],
          [1.3, 0],
          [0, 1.5],
          [-1.3, 0],
          [0, -1.5],
        ]),
        a,
        ARCANE.weary,
      ) +
      gstroke(
        at(c, s, [
          [-1.6, 0.9],
          [1.6, -0.9],
        ]),
        a,
      ),
    // three dots in a triangle, linked: one mind panics, the nearby minds with it
    panic: (c, s, a) => {
      const pts = at(c, s, [
        [0, -1.4],
        [1.3, 0.9],
        [-1.3, 0.9],
      ]);
      return (
        gstroke([...pts, pts[0]], a, ARCANE.violet) +
        pts.map((p) => disc(p[0], p[1], u(0.6) * s, ARCANE.glass, 0.95 * a)).join("")
      );
    },
    // the enchantment ring in miniature, brass, with a knot through it
    conundrum: (c, s, a) =>
      gstroke(at(c, s, arc(1.3, 0, TAU, 12)), a, ARCANE.brass) +
      gstroke(
        at(c, s, [
          [-0.9, 0.9],
          [0.9, -0.9],
        ]),
        a,
        ARCANE.brass,
      ),
    // a crown: three points on a base, gold
    pride: (c, s, a) =>
      gstroke(
        at(c, s, [
          [-1.4, 1.1],
          [-1.4, -0.6],
          [-0.7, 0.2],
          [0, -1.4],
          [0.7, 0.2],
          [1.4, -0.6],
          [1.4, 1.1],
          [-1.4, 1.1],
        ]),
        a,
        GOLD,
      ),
    // the drip: three motes falling, one under the other, smaller each
    flux: (c, s, a) =>
      [0, 1, 2]
        .map((i) => {
          const p = at(c, s, [[0, -1.3 + i * 1.3]])[0];
          const r = u(1.0 - i * 0.2) * s;
          return (
            poly(sheet(p, r * 2, r * 2, 0, 1), ARCANE.plum, 0.8 * a) +
            poly(sheet(p, r * 2, r * 2, 0, 0.65), ARCANE.mote, 0.95 * a)
          );
        })
        .join(""),
    // an eye: the mind watching its own regret
    visions: (c, s, a) =>
      gstroke(
        at(c, s, [
          [-1.6, 0],
          [-0.8, -0.9],
          [0.8, -0.9],
          [1.6, 0],
          [0.8, 0.9],
          [-0.8, 0.9],
          [-1.6, 0],
        ]),
        a,
      ) + disc(c[0], c[1], u(0.6) * s, ARCANE.glass, 0.95 * a),
  };

  // ---- the worn mark --------------------------------------------------------------

  /**
   * The lower `t` of the pane filled with lilac: Wastrel's Worry's sand
   * running. @param {Pt} p @param {number} tilt @param {number} t @param {number} a
   */
  const fillGlass = (p, tilt, t, a) => {
    const q = sheet(p, u(PANE_W), u(PANE_H), tilt, 0.82);
    const l = along(q[3], q[0], t),
      r = along(q[2], q[1], t);
    return (
      poly([l, r, q[2], q[3]], ARCANE.pane, 0.8 * a) + line([l, r], ARCANE.glass, u(0.9), 0.9 * a)
    );
  };

  /**
   * The worn Arcane hex: a pane of glass at the hex slot, `glyph` on it.
   * `k` below 1 forms it (the cast beat), `crack` above 0 cracks it (a
   * recurring hex between triggers, Mind Wrack's web growing), `fill` is
   * Wastrel's sand, `elite` adds the gold edge of an elite's first second,
   * `lit` flashes the pane (the trigger's first frame). `fan` is the pane's place
   * in a stack of several Arcane hexes: the `fan`th pane hangs up and left of
   * the first, behind it, so one slot holds them all.
   * @param {Pt} b @param {Glyph} glyph @param {MarkOpts} [o]
   */
  const mark = (b, glyph, o = {}) => {
    const {
      k = 1,
      a = 1,
      kind = "whole",
      crack = 0,
      rnd = () => 0.5,
      elite = false,
      fill = 0,
      lit = false,
      fan = 0,
    } = o;
    const on = Math.min(k, 1);
    const sc = 0.3 + 0.7 * on;
    const tilt = tiltOf(kind);
    const p0 = paneAt(b, kind);
    const p = /** @type {Pt} */ ([p0[0] - u(2.4) * fan, p0[1] - u(2.6) * fan]);
    let s = pane(p, PANE_W, PANE_H, on, a, tilt, rnd);
    if (fill > 0) s += fillGlass(p, tilt, fill, a);
    if (kind === "frosted")
      s += poly(sheet(p, u(PANE_W), u(PANE_H), tilt, sc * 0.84), ARCANE.weary, 0.55 * a);
    if (kind === "cocked" && crack === 0) {
      const q = sheet(p, u(PANE_W), u(PANE_H), tilt, sc * 0.9);
      s += line([p, along(q[0], q[1], 0.7)], ARCANE.plum, u(0.8), 0.8 * a);
      s += line([p, along(q[0], q[1], 0.7)], ARCANE.glass, u(0.35), 0.8 * a);
    }
    if (crack > 0)
      s += cracks(
        p,
        u(PANE_W) * sc * 0.5,
        u(PANE_H) * sc * 0.5,
        Math.min(6, Math.ceil(crack) + 1),
        rnd,
        a,
      );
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

  // ---- beats, drawn in the air layer -------------------------------------------

  /**
   * The cast: the glyph ring at the caster's hand and the thread of thought
   * to the hex slot, where the pane is forming. @param {Pt} c @param {Pt} t @param {Rnd} rnd @param {number} [a]
   */
  const castHex = (c, t, rnd, a = 1) => handRing(c, t, rnd, a) + thread(hand(c, t), slot(t), a);
  /**
   * The trigger: the pane shatters toward the head, the shards falling,
   * and the damage is a pink spark at the head point. `k` 1 is the burst,
   * 1.5 the shards falling. @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a] @param {boolean} [damage]
   */
  const shatter = (b, rnd, k = 1, a = 1, damage = true) => {
    const p = slot(b);
    let s = shards(p, 5, 6, rnd, k, a);
    if (damage) s += spark(head(b), 3.6, a * Math.max(0, 1.6 - k));
    return s;
  };
  /**
   * Backfire's trigger: the foe's own cast turned back, a pink thread from
   * its casting hand to its head. @param {Pt} b @param {Pt} toward @param {number} [a]
   */
  const turnedBack = (b, toward, a = 1) => {
    const h = hand(b, toward);
    return casting(b, toward, 0.5 * a) + thread(h, head(b), a);
  };
  /**
   * Empathy's trigger: the foe's swing (a short steel-white arc at its
   * hand) and the blow mirrored as a pink slash across its own head.
   * @param {Pt} b @param {Pt} toward @param {number} [a]
   */
  const blowBack = (b, toward, a = 1) => {
    const h = hand(b, toward);
    const hd = head(b);
    let s = "";
    s += `<path d="M ${f(h[0] - u(5))} ${f(h[1] + u(2))} A ${f(u(6))} ${f(u(6))} 0 0 1 ${f(h[0] + u(4))} ${f(h[1] - u(4))}" fill="none" stroke="#f4f6f8" stroke-width="${f(u(1.6))}" stroke-opacity="${f(0.8 * a)}" stroke-linecap="round"/>`;
    const p0 = /** @type {Pt} */ ([hd[0] - u(6), hd[1] + u(4)]),
      p1 = /** @type {Pt} */ ([hd[0] + u(6), hd[1] - u(5)]);
    s += line([p0, p1], ARCANE.plum, u(2.2), 0.85 * a);
    s += line([p0, p1], ARCANE.pink, u(0.9), 0.95 * a);
    return s;
  };
  /** A foe mid-swing, no hex trigger: the steel arc alone. @param {Pt} b @param {Pt} toward @param {number} [a] */
  const swing = (b, toward, a = 1) => {
    const h = hand(b, toward);
    return `<path d="M ${f(h[0] - u(5))} ${f(h[1] + u(2))} A ${f(u(6))} ${f(u(6))} 0 0 1 ${f(h[0] + u(4))} ${f(h[1] - u(4))}" fill="none" stroke="#f4f6f8" stroke-width="${f(u(1.6))}" stroke-opacity="${f(0.8 * a)}" stroke-linecap="round"/>`;
  };
  /**
   * The spell fails: the snap at the foe's hand, and the pane's flash.
   * @param {Pt} b @param {Pt} toward @param {number} [a]
   */
  const fail = (b, toward, a = 1) => snap(b, toward, a) + flashAt(slot(b), 4.5, 0.7 * a);
  /**
   * Stolen energy: `n` motes on a thread from the foe's head to the
   * caster's hand, `k` of the way there. @param {Pt} foe @param {Pt} caster @param {Rnd} rnd @param {number} [k] @param {number} [n] @param {number} [a]
   */
  const steal = (foe, caster, rnd, k = 0.5, n = 3, a = 1) => {
    const from = head(foe),
      to = hand(caster, foe);
    let s = thread(to, from, 0.45 * a);
    for (let i = 0; i < n; i++) {
      const t = Math.max(0, Math.min(1, k - i * 0.13));
      const c = along(from, to, t, -u(3) * Math.sin(t * Math.PI));
      c[0] += (rnd() - 0.5) * u(1.5);
      s += poly(sheet(c, u(2.8), u(2.8), 0, 1), ARCANE.plum, 0.7 * a);
      s += poly(sheet(c, u(2.8), u(2.8), 0, 0.7), ARCANE.mote, 0.95 * a);
    }
    return s;
  };
  /** Lost energy: motes rising off the head. @param {Pt} b @param {number} n @param {Rnd} rnd @param {number} [k] @param {number} [a] */
  const drain = (b, n, rnd, k = 1, a = 1) => motes(head(b), n, rnd, k, 1, a);
  /**
   * The end: the pane (drawn by the mark at `1 - k`) dissolving into motes
   * that fall from the slot to the feet, where dust settles. @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const leave = (b, rnd, k = 0.5, a = 1) => {
    const p = slot(b),
      ft = feet(b);
    let s = dust(ft, 7 * k, rnd, a * Math.min(1, k * 1.3));
    for (let i = 0; i < 3; i++) {
      const t = Math.max(0, Math.min(1, k * 1.2 - i * 0.2));
      const c = along(p, [ft[0] + u(6) - u(3) * i, ft[1]], t);
      const r = u(1.2) * (1 - 0.5 * t);
      s += poly(sheet(c, r * 2, r * 2, 0, 1), ARCANE.plum, 0.6 * a * (1 - t * 0.6));
      s += poly(sheet(c, r * 2, r * 2, 0, 0.65), ARCANE.dust, 0.9 * a * (1 - t * 0.6));
    }
    return s;
  };
  /**
   * Panic's link: hairlines from pane to pane across the hexed foes, the
   * shared mind. `lit` draws them pink: the moment one of them panics.
   * @param {Pt[]} bs @param {number} [a] @param {boolean} [lit]
   */
  const link = (bs, a = 1, lit = false) => {
    let s = "";
    for (let i = 0; i < bs.length; i++)
      for (let j = i + 1; j < bs.length; j++) {
        const p = slot(bs[i]),
          q = slot(bs[j]);
        s += line(
          [p, q],
          ARCANE.plum,
          u(1.4),
          0.5 * a,
          ` stroke-dasharray="${f(u(2))} ${f(u(2.5))}"`,
        );
        s += line(
          [p, q],
          lit ? ARCANE.pink : ARCANE.violet,
          u(0.6),
          (lit ? 0.95 : 0.7) * a,
          ` stroke-dasharray="${f(u(2))} ${f(u(2.5))}"`,
        );
      }
    return s;
  };
  /**
   * Diversion's trigger: the skill is not stopped, it is bound: a glyph
   * ring forms round the head and sinks into it, `k` of the way.
   * @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const bind = (b, k = 1, a = 1) => {
    const hd = head(b);
    const sink = /** @type {Pt} */ ([hd[0], hd[1] + u(5) * Math.max(0, k - 0.5) * 2]);
    return glyphRing(sink, 9 * (1 - 0.3 * Math.max(0, k - 0.5)), Math.min(1, k * 2), a, 5, k * 2);
  };
  /**
   * The Conundrum's slowing: the foe's enchantment cast, its glow frosted
   * and a second, lagging progress arc. @param {Pt} b @param {Pt} toward @param {number} [a]
   */
  const slowed = (b, toward, a = 1) => {
    const h = hand(b, toward);
    return (
      casting(b, toward, a) +
      disc(h[0], h[1], u(3.6), ARCANE.weary, 0.45 * a) +
      `<path d="M ${f(h[0] - u(6))} ${f(h[1])} A ${f(u(6))} ${f(u(6))} 0 0 1 ${f(h[0] - u(1))} ${f(h[1] - u(5.9))}" fill="none" stroke="${ARCANE.weary}" stroke-width="${f(u(1.2))}" stroke-opacity="${f(0.9 * a)}"/>`
    );
  };
  /** The foe's elite going off: #5274's gold edge flashing at r+5. @param {Pt} b @param {number} [a] */
  const eliteUsed = (b, a = 1) =>
    ering(b, R + u(5), R + u(5), GOLD, u(1.6), 0.9 * a) +
    ering(b, R + u(7), R + u(7), GOLD, u(0.8), 0.4 * a);
  /** A signet tried under Ignorance: the grey seal at the chest, barred. @param {Pt} b @param {number} [a] */
  const signetBarred = (b, a = 1) => {
    const c = /** @type {Pt} */ ([b[0], b[1] - u(5)]);
    return (
      seal(b, a, true) +
      line(
        [
          [c[0] - u(6), c[1] + u(4)],
          [c[0] + u(6), c[1] - u(4)],
        ],
        ARCANE.plum,
        u(2.2),
        0.85 * a,
      ) +
      line(
        [
          [c[0] - u(6), c[1] + u(4)],
          [c[0] + u(6), c[1] - u(4)],
        ],
        ARCANE.pink,
        u(0.9),
        0.95 * a,
      )
    );
  };
  /**
   * Visions of Regret's trigger: the foe's own skill seen again, a ghost of
   * the body stepping back out of it, `k` of the way. @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const regret = (b, k = 1, a = 1) => ghost(b, -u(5) * k, -u(3) * k, a * (1 - 0.4 * k));
  /** The head point: where damage sparks. @param {Pt} b */
  const headOf = head;

  return {
    u,
    BODY,
    HEAD,
    R,
    TAU,
    ARCANE,
    GOLD,
    TRAIN: A.TRAIN,
    HALL: A.HALL,
    SNOW: A.SNOW,
    WET_SAND: A.WET_SAND,
    HEAVENLY: A.HEAVENLY,
    hand,
    head: headOf,
    feet,
    slot,
    along,
    pane,
    spark,
    dust,
    motes,
    thread,
    glyphRing,
    handRing,
    seal,
    echo,
    casting,
    snap,
    flashAt,
    mark,
    castHex,
    shatter,
    turnedBack,
    blowBack,
    swing,
    fail,
    steal,
    drain,
    leave,
    link,
    bind,
    slowed,
    eliteUsed,
    signetBarred,
    regret,
    fallen: A.fallen,
    eliteSigil: A.eliteSigil,
    hexHalo: A.hexHalo,
  };
};
