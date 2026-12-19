// The arcane tempo vocabulary: board A of the Mesmer Fast Casting slice
// (#5273, #5469), stacked on Inspiration board D (`arcane-economy-vocab.mjs`)
// and through it on the mantras, the steals, the siphon and the lock. The
// family's first board about time: cast speed, recharge and borrowed skills.
// Almost none of that reaches the frame, so the vocabulary is small and worn.
//
// The family holds: a sheet drawn out is time; a pane is a skill; the seal
// at the chest is a signet's cast; the snap at the hand is an interrupt; the
// hoop is a stance, the brass ring an enchantment; a charm hung on the hoop's
// top says which. This board adds, all at the charm point unless said:
//   the dial      a glass ring with one pink hand: time bent. Alone on the
//                 hoop it is Mantra of Recovery (spells recharge faster).
//   the seal dial the dial over a small seal: Symbolic Posture (the next
//                 signet recharges faster).
//   the quick     a small seal with two pink speed ticks beside it: Symbolic
//   seal          Celerity (signets cast from Fast Casting).
//   the rebound   a small ring with the snap's jag caught inside it:
//                 Persistence of Memory (interrupted, the spell comes back).
//   the keystone  a gold seal with five pips in an arc over it: Keystone
//                 Signet's twenty seconds. The pips never count down: the
//                 frame has no count.
//   the echo      a pane with its ghost behind it: Echo. A plum mote in the
//   charm         front pane is Arcane Echo (spells only).
//   the crown     a gold-edged pane with the foe's team dot: Symbols of
//                 Inspiration worn (the copied elite cast from Fast Casting).
//   the slow      a hex pane glyph: a sheet with a second, longer sheet drawn
//                 out beside it. Stolen Speed: the foe's casts take twice
//                 the time.
//   the languor   a hex pane glyph: a mote under a lid. Arcane Languor: each
//                 spell lowers the ceiling (overcast).
//   the shock     a ground ring thrown out from a knocked-down foe to the
//                 adjacent foes it takes down with it: Psychic Instability.
//   the refund    two motes into the FOE's head: Power Return's pay to the
//                 one it interrupted. Board A's gain, given away.
// Nothing shakes, nothing is red or blue. A charm fades with its ring.
import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { arcaneVocab } from "./arcane-study-vocab.mjs";
import { arcaneEconomyVocab } from "./arcane-economy-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {"recovery" | "posture" | "celerity" | "memory" | "keystone" | "echo" | "arcane-echo" | "symbols"} Tempo */
/** @typedef {"slow" | "languor"} TempoGlyph */
/** @typedef {{ k?: number, a?: number, lit?: number, t?: number, stance?: boolean, team?: string, hand?: number }} TempoOpts */
/** @typedef {{ k?: number, a?: number, lit?: boolean, elite?: boolean, fan?: number, crack?: number, rnd?: Rnd }} HexOpts */

export const arcaneTempoVocab = (/** @type {number} */ S) => {
  const D = arcaneEconomyVocab(S);
  const A = arcaneVocab(S);
  const { u, R, TAU, ARCANE, GOLD, charmPoint, flashAt, slot } = D;
  const PINK = ARCANE.pink;
  const PLUM = ARCANE.plum;
  const GLASS = ARCANE.glass;
  const PANE_W = 5.2;
  const PANE_H = 7.2;

  // ---- the charms ----------------------------------------------------------------

  /** The charm's centre: a little above the hoop's top, as the lozenge hangs. @param {Pt} b */
  const charmAt = (b) => {
    const c = charmPoint(b);
    return /** @type {Pt} */ ([c[0], c[1] - u(2.6)]);
  };

  /**
   * The dial: a glass ring with one pink hand. `hand` 0..1 is where the hand
   * points (0 straight up), `lit` flashes it.
   * @param {Pt} c @param {{ a?: number, lit?: number, hand?: number, r?: number }} [o]
   */
  const dial = (c, o = {}) => {
    const { a = 1, lit = 0, hand = 0.2, r = 3 } = o;
    const rr = u(r);
    const ang = -TAU / 4 + hand * TAU;
    let s = "";
    if (lit > 0) s += flashAt(c, r + 2, 0.8 * lit * a);
    s += disc(c[0], c[1], rr, PLUM, 0.5 * a);
    s += A.ering(c, rr, rr, GLASS, u(0.7), 0.95 * a);
    s += line(
      [
        [c[0], c[1] - rr],
        [c[0], c[1] - rr + u(1)],
      ],
      GLASS,
      u(0.6),
      a,
    );
    s += line(
      [c, [c[0] + Math.cos(ang) * rr * 0.8, c[1] + Math.sin(ang) * rr * 0.8]],
      PINK,
      u(0.8),
      a,
    );
    s += disc(c[0], c[1], u(0.6), PINK, a);
    return s;
  };

  /** A small seal diamond at `c`: the family's signet mark, charm-sized. @param {Pt} c @param {number} sz @param {number} a @param {string} [edge] */
  const smallSeal = (c, sz, a, edge = PLUM) =>
    poly(
      A.sheet(c, u(sz), u(sz * 1.3), 0, 1).map((p, i) =>
        i % 2 === 0 ? [c[0], p[1]] : [p[0], c[1]],
      ),
      edge,
      0.9 * a,
    ) +
    poly(
      A.sheet(c, u(sz), u(sz * 1.3), 0, 0.6).map((p, i) =>
        i % 2 === 0 ? [c[0], p[1]] : [p[0], c[1]],
      ),
      GLASS,
      0.95 * a,
    );

  /** The seal dial: Symbolic Posture. @param {Pt} c @param {number} a @param {number} lit @param {number} hand */
  const sealDial = (c, a, lit, hand) =>
    smallSeal([c[0], c[1] + u(0.6)], 4.4, a) + dial([c[0], c[1] - u(1.2)], { a, lit, hand, r: 2 });

  /** The quick seal: Symbolic Celerity. @param {Pt} c @param {number} a @param {number} lit */
  const quickSeal = (c, a, lit) => {
    let s = lit > 0 ? flashAt(c, 5, 0.8 * lit * a) : "";
    s += smallSeal(c, 4.2, a);
    for (const dy of [-1.1, 1.1]) {
      s += line(
        [
          [c[0] - u(5.6), c[1] + u(dy)],
          [c[0] - u(3.4), c[1] + u(dy)],
        ],
        PINK,
        u(0.7),
        0.95 * a,
      );
    }
    return s;
  };

  /** The rebound: Persistence of Memory, the snap's jag caught in a ring. @param {Pt} c @param {number} a @param {number} lit */
  const rebound = (c, a, lit) => {
    const rr = u(3);
    let s = lit > 0 ? flashAt(c, 5, 0.8 * lit * a) : "";
    s += disc(c[0], c[1], rr, PLUM, 0.5 * a);
    s += A.ering(c, rr, rr, GLASS, u(0.7), 0.95 * a);
    s += line(
      [
        [c[0] - u(1.8), c[1] + u(1.4)],
        [c[0] - u(0.3), c[1] - u(0.4)],
        [c[0] + u(0.5), c[1] + u(0.5)],
        [c[0] + u(1.8), c[1] - u(1.5)],
      ],
      PINK,
      u(0.7),
      a,
    );
    return s;
  };

  /** The keystone: a gold seal with five pips over it. @param {Pt} c @param {number} a @param {number} lit */
  const keystone = (c, a, lit) => {
    let s = lit > 0 ? flashAt(c, 6, 0.8 * lit * a) : "";
    s += smallSeal([c[0], c[1] + u(0.8)], 4.6, a, GOLD);
    for (let i = 0; i < 5; i++) {
      const ang = Math.PI + (Math.PI * (i + 0.5)) / 5;
      s += disc(
        c[0] + Math.cos(ang) * u(4.6),
        c[1] + u(0.8) + Math.sin(ang) * u(4),
        u(0.65),
        GOLD,
        0.95 * a,
      );
    }
    return s;
  };

  /** The echo charm: a pane with its ghost behind it; `arcane` adds the mote. @param {Pt} c @param {number} a @param {boolean} arcane @param {number} lit */
  const echoCharm = (c, a, arcane, lit) => {
    const w = u(3.2),
      h = u(4.4);
    const back = /** @type {Pt} */ ([c[0] + u(1.4), c[1] - u(1.2)]);
    let s = lit > 0 ? flashAt(c, 5, 0.8 * lit * a) : "";
    s += poly(A.sheet(back, w, h, 0.25, 1), PLUM, 0.45 * a);
    s += poly(A.sheet(c, w, h, 0.25, 1), PLUM, 0.9 * a);
    s += poly(A.sheet(c, w, h, 0.25, 0.68), ARCANE.pane, 0.95 * a);
    if (arcane) s += disc(c[0], c[1], u(0.8), PLUM, a);
    return s;
  };

  /** The crown: Symbols of Inspiration worn, a gold-edged pane with the foe's team dot. @param {Pt} c @param {number} a @param {string} team @param {number} lit */
  const crown = (c, a, team, lit) => {
    const w = u(3.2),
      h = u(4.4);
    let s = lit > 0 ? flashAt(c, 5, 0.8 * lit * a) : "";
    s += poly(A.sheet(c, w, h, 0.25, 1), PLUM, 0.9 * a);
    s += poly(A.sheet(c, w, h, 0.25, 0.68), GLASS, 0.95 * a);
    s += poly(
      A.sheet(c, w, h, 0.25, 1.15),
      "none",
      0,
      ` stroke="${GOLD}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(0.9 * a)}" stroke-linejoin="round"`,
    );
    s += disc(c[0], c[1], u(0.9), team, a);
    return s;
  };

  /**
   * A tempo skill worn: the charm at the hoop's top, with the hoop itself
   * when `stance` (Mantra of Recovery, Symbolic Posture). `k` forms it, `lit`
   * flashes it, `t` is the life left, `hand` the dial's hand.
   * @param {Pt} b @param {Tempo} kind @param {TempoOpts} [o]
   */
  const tempo = (b, kind, o = {}) => {
    const { k = 1, a = 1, lit = 0, t = 1, stance = false, team = PINK, hand = 0.2 } = o;
    const c = charmAt(b);
    const ca = a * Math.max(0, Math.min(1, (k - 0.35) / 0.65)) * (0.55 + 0.45 * t);
    const hoop = stance ? D.band(b, { k: Math.min(1, k / 0.7), a, t, lit: lit > 0.5 }) : undefined;
    let s = hoop === undefined ? "" : hoop.under + hoop.over;
    if (ca > 0) {
      switch (kind) {
        case "recovery":
          s += dial(c, { a: ca, lit, hand });
          break;
        case "posture":
          s += sealDial(c, ca, lit, hand);
          break;
        case "celerity":
          s += quickSeal(c, ca, lit);
          break;
        case "memory":
          s += rebound(c, ca, lit);
          break;
        case "keystone":
          s += keystone(c, ca, lit);
          break;
        case "echo":
          s += echoCharm(c, ca, false, lit);
          break;
        case "arcane-echo":
          s += echoCharm(c, ca, true, lit);
          break;
        case "symbols":
          s += crown(c, ca, team, lit);
          break;
      }
    }
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  // ---- the hex panes -------------------------------------------------------------

  /** The two tempo glyphs, drawn inside a pane at `p` scaled `sc`. */
  const GLYPH = {
    /** The slow: a sheet with a longer one drawn out beside it. @param {Pt} p @param {number} sc @param {number} a */
    slow: (p, sc, a) => {
      const w = u(1.6) * sc;
      const l = /** @type {Pt} */ ([p[0] - u(1.1) * sc, p[1] + u(0.6) * sc]);
      const r = /** @type {Pt} */ ([p[0] + u(1.1) * sc, p[1] - u(0.2) * sc]);
      return (
        poly(A.sheet(l, w, u(2.4) * sc, 0.25, 1), PINK, 0.9 * a) +
        poly(A.sheet(r, w, u(4.6) * sc, 0.25, 1), PINK, 0.9 * a)
      );
    },
    /** The languor: a mote under a lid. @param {Pt} p @param {number} sc @param {number} a */
    languor: (p, sc, a) =>
      disc(p[0], p[1] + u(0.9) * sc, u(1.1) * sc, ARCANE.mote, 0.95 * a) +
      line(
        [
          [p[0] - u(1.9) * sc, p[1] - u(1.2) * sc],
          [p[0] + u(1.9) * sc, p[1] - u(1.2) * sc],
        ],
        PINK,
        u(0.8) * sc,
        0.95 * a,
      ),
  };

  /**
   * A tempo hex's pane at the slot: board D's ether pane with a tempo glyph.
   * `k` forms it, `lit` flashes it, `crack` cracks it, `fan` stacks it.
   * @param {Pt} b @param {TempoGlyph} glyph @param {HexOpts} [o]
   */
  const tempoHex = (b, glyph, o = {}) => {
    const { k = 1, a = 1, lit = false, elite = false, fan = 0, crack = 0, rnd = () => 0.5 } = o;
    const on = Math.min(k, 1);
    const sc = 0.3 + 0.7 * on;
    const p0 = slot(b);
    const p = /** @type {Pt} */ ([p0[0] - u(2.4) * fan, p0[1] - u(2.6) * fan]);
    let s = A.pane(p, PANE_W, PANE_H, on, a, 0.25, rnd);
    if (crack > 0)
      s += A.cracks(
        p,
        u(PANE_W) * sc * 0.5,
        u(PANE_H) * sc * 0.5,
        Math.min(6, Math.ceil(crack) + 1),
        rnd,
        a,
      );
    if (elite)
      s += poly(
        A.sheet(p, u(PANE_W), u(PANE_H), 0.25, sc * 1.12),
        "none",
        0,
        ` stroke="${GOLD}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(0.8 * a)}" stroke-linejoin="round"`,
      );
    s += GLYPH[glyph](p, sc, a * on);
    if (lit) s += flashAt(p, 4.5, 0.7 * a);
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  // ---- the payoffs ---------------------------------------------------------------

  /**
   * The shock: a ground ring thrown out from a knocked-down foe, `k` 0..1 its
   * travel to the adjacent reach (R + 4 body radii), fading as it goes.
   * @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const shock = (b, k = 0.6, a = 1) => {
    const reach = R * 2.9; // the adjacent reach: RANGE_MELEE, 40 u, on a 14 u body
    const r = R * 0.6 + (reach - R * 0.6) * k;
    const fa = a * (1 - k * 0.7);
    return (
      A.groundRing(b, r, PINK, u(1.2), 0.9 * fa) + A.groundRing(b, r * 0.72, PLUM, u(0.8), 0.6 * fa)
    );
  };

  /** The refund: two motes into the foe's head, board A's gain given away. @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a] */
  const refund = (b, rnd, k = 0.6, a = 1) => D.gainTwo(b, rnd, k, a);

  /** The foe's elite going off: #5274's gold edge flashing at r+5, as the statuses board drew it. @param {Pt} b @param {number} [a] */
  const eliteUsed = (b, a = 1) =>
    A.ering(b, R + u(5), R + u(5), GOLD, u(1.6), 0.9 * a) +
    A.ering(b, R + u(7), R + u(7), GOLD, u(0.8), 0.4 * a);

  /**
   * The keystone burst: at the signet's target, the gold seal flashing on the
   * ground and the snap on every adjacent foe.
   * @param {Pt} t @param {Pt[]} foes @param {number} [k] @param {number} [a]
   */
  const burst = (t, foes, k = 0.5, a = 1) => {
    let s = A.groundRing(t, R * (0.8 + 2.2 * k), GOLD, u(1.1), 0.9 * a * (1 - k * 0.5));
    s += flashAt(t, 5, 0.7 * a * (1 - k));
    for (const fo of foes) s += D.snap(fo, t, a);
    return s;
  };

  return {
    ...D,
    A,
    PINK,
    GLYPH,
    charmAt,
    dial,
    smallSeal,
    tempo,
    tempoHex,
    shock,
    refund,
    burst,
    eliteUsed,
  };
};
