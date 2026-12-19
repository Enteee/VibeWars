// The arcane economy vocabulary: board D of the Mesmer Inspiration Magic
// slice (#5273, #5459), stacked on board C's mantras
// (`arcane-mantra-vocab.mjs`), and through it on board B's steals, board A's
// siphon and the interrupts board's lock. The last Inspiration board: the
// signets that pay or punish, the self-enchantments that promise Energy
// back, and the hexes that leak a foe's Energy on its own actions.
//
// Boards A to C hold: a mote is Energy, one a point; motes into the head
// are Energy gained, motes rising off a head are Energy lost, more than ten
// arriving are the flood; a pane is a skill; a sheet drawn out is time; the
// seal at the chest is a signet's cast; the lock at the hand slot is a
// disabled skill; the brass ring is an enchantment. This board adds:
//   the purse     a self-enchantment about Energy: a glass square at the
//                 chest (the seal's place), plum edged, inside the brass
//                 ring, holding what the enchantment promises. Full of
//                 motes, it pays on its end (Mantra of Recall, gold; Signet
//                 of Recall with a long sheet beside it: it pays when the
//                 time runs out). A pane and a mote in it: the next spell's
//                 cost back (Auspicious Incantation). One mote in a ring:
//                 one per foe in the area (Channeling). Four motes in a
//                 column, gold: regeneration (Lyssa's Aura).
//   the payout    the purse paying: it cracks, fades, and its motes rise
//                 from the chest into the head, two columns past ten.
//   the trickle   a regeneration worn: one mote at a time rising from the
//                 purse (or from the air at the chest) into the head, a loop.
//   the leak      a degeneration worn: one mote at a time rising off the
//                 head and fading, a loop. Board A's loss, slowed down.
//   the sealed    Signet of Humility's lock: the lock board's grey pane at
//   lock          the foe's hand slot, gold edged (the elite), with the
//                 seal's diamond on it where an interrupt's frozen snap would
//                 be: a signet put it there, nothing was interrupted.
//   the price     the same signet's cost on the Mesmer: the seal grey and a
//                 short shutter across its own hand slot.
//   the tithe     Channeling's pay: on a cast, one mote forms loose in the
//                 air beside every foe in the area and flies into the
//                 Mesmer's head. Nobody loses it; the crowd pays it.
//   the gather    Energy from nowhere: motes forming in a ring round the
//                 Mesmer's head and falling in (Ether Signet's eighteen).
//   the mend paid Hex Eater Signet: board B's mend (a hex lifted off a blue
//                 body) with the pay riding to the Mesmer's HEAD, not the
//                 hand: the hex paid Energy, not a copy.
//   the four      the ether and spirit hexes' panes at the slot: a crown of
//   glyphs        three squares (Ether Lord), an empty mote outline (Ether
//                 Phantom), a swing past a mote (Spirit of Failure), two bars
//                 over a mote (Spirit Shackles).
// Nothing shakes, nothing is red or blue. The purse fades with its ring
// when the enchantment runs out; a payout is the one loud frame.
import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { arcaneVocab } from "./arcane-study-vocab.mjs";
import { arcaneLockVocab } from "./arcane-lock-vocab.mjs";
import { arcaneMantraVocab } from "./arcane-mantra-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {"recall" | "signet-recall" | "auspicious" | "channeling" | "lyssa"} Purse */
/** @typedef {"lord" | "phantom" | "failure" | "shackles"} EtherGlyph */
/** @typedef {{ k?: number, a?: number, lit?: boolean, elite?: boolean, fan?: number, crack?: number, rnd?: Rnd }} HexOpts */
/** @typedef {{ k?: number, a?: number, lit?: number, t?: number, rnd?: Rnd }} PurseOpts */

export const arcaneEconomyVocab = (/** @type {number} */ S) => {
  const D = arcaneMantraVocab(S);
  const A = arcaneVocab(S);
  const L = arcaneLockVocab(S);
  const { u, BODY, TAU, ARCANE, GOLD, head, chest, slot, along, flashAt, mote, motes, seal } = D;
  const { pane, sheet, cracks, ering } = A;
  const R = BODY * S;
  const PURSE = 9; // the purse's side, in units: a touch under the seal's 11.2
  const PANE_W = 5.2;
  const PANE_H = 7.2;
  const TINY = 1.1; // a purse mote's side
  const LOCK = 4.4; // the lock board's lock side, in units

  /** A direction from `a` to `b`, unit length. @param {Pt} a @param {Pt} b */
  const dirTo = (a, b) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    return /** @type {Pt} */ ([dx / len, dy / len]);
  };

  // ---- the purse -----------------------------------------------------------------

  /** A tiny mote inside the purse. @param {Pt} c @param {number} a @param {number} [sz] */
  const tiny = (c, a, sz = TINY) =>
    poly(sheet(c, u(sz), u(sz), 0, 1), ARCANE.plum, 0.75 * a) +
    poly(sheet(c, u(sz), u(sz), 0, 0.62), ARCANE.mote, 0.95 * a);

  /** A grid of `n` tiny motes filling a square of side `side` units round `c`, top row first. @param {Pt} c @param {number} n @param {number} cols @param {number} a */
  const grid = (c, n, cols, a) => {
    const rows = Math.ceil(n / cols);
    const pitch = u(TINY * 1.25);
    let s = "";
    for (let i = 0; i < n; i++) {
      const col = i % cols,
        row = Math.floor(i / cols);
      const p = /** @type {Pt} */ ([
        c[0] + (col - (cols - 1) / 2) * pitch,
        c[1] + (row - (rows - 1) / 2) * pitch,
      ]);
      s += tiny(p, a);
    }
    return s;
  };

  /**
   * What the purse holds. `recall` 22 motes, `signet-recall` 19, `auspicious`
   * a pane and a mote, `channeling` one mote in a ring, `lyssa` four in a column.
   * @param {Pt} c @param {Purse} kind @param {number} sc @param {number} a
   */
  const contents = (c, kind, sc, a) => {
    switch (kind) {
      case "recall":
        return grid(c, 22, 5, a * sc);
      case "signet-recall":
        return grid(c, 19, 5, a * sc);
      case "auspicious": {
        const p = /** @type {Pt} */ ([c[0] - u(1.3) * sc, c[1] - u(0.3) * sc]);
        let s = poly(sheet(p, u(2.6) * sc, u(3.6) * sc, 0.25, 1), ARCANE.plum, 0.8 * a);
        s += poly(sheet(p, u(2.6) * sc, u(3.6) * sc, 0.25, 0.72), ARCANE.pane, 0.95 * a);
        // the hairline under the pane: the lock to come
        s += line(
          [
            [p[0] - u(1.4) * sc, c[1] + u(2.4) * sc],
            [p[0] + u(1.4) * sc, c[1] + u(2.4) * sc],
          ],
          L.GREY,
          u(0.6) * sc,
          0.9 * a,
        );
        s += tiny([c[0] + u(1.9) * sc, c[1] + u(0.6) * sc], a, 1.6);
        return s;
      }
      case "channeling":
        return (
          ering(c, u(2.8) * sc, u(2.8) * sc, ARCANE.plum, u(0.55) * sc, 0.8 * a) + tiny(c, a, 1.6)
        );
      case "lyssa": {
        let s = "";
        for (let i = 0; i < 4; i++) s += tiny([c[0], c[1] + (i - 1.5) * u(TINY * 1.3) * sc], a);
        return s;
      }
    }
  };

  /**
   * The purse: a glass square at the chest holding what an Energy
   * enchantment promises. `k` below 1 forms it (the cast), `t` is the life
   * left (the glass thins toward the end), `lit` flashes it, `elite` the gold edge.
   * @param {Pt} b @param {Purse} kind @param {PurseOpts & { elite?: boolean }} [o]
   */
  const purse = (b, kind, o = {}) => {
    const { k = 1, a = 1, lit = 0, t = 1, elite = kind === "recall" || kind === "lyssa" } = o;
    const on = Math.min(1, k);
    const sc = 0.35 + 0.65 * on;
    const c = chest(b);
    const side = u(PURSE) * sc;
    let s = poly(sheet(c, side, side, 0, 1), ARCANE.plum, 0.9 * a);
    s += poly(sheet(c, side, side, 0, 0.84), ARCANE.pane, (0.35 + 0.35 * t) * a);
    s += poly(sheet(c, side, side, 0, 0.84), ARCANE.glass, 0.18 * a);
    if (elite)
      s += poly(
        sheet(c, side, side, 0, 1.12),
        "none",
        0,
        ` stroke="${GOLD}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(0.8 * a)}" stroke-linejoin="round"`,
      );
    if (kind === "signet-recall") {
      // the seal's diamond as a watermark: a signet made this purse
      const r = side * 0.5;
      s += poly(
        [
          [c[0], c[1] - r * 0.55],
          [c[0] + r * 0.55, c[1]],
          [c[0], c[1] + r * 0.55],
          [c[0] - r * 0.55, c[1]],
        ],
        ARCANE.violet,
        0.3 * a,
      );
      // the long sheet beside it: it pays when the time runs out
      const q = /** @type {Pt} */ ([c[0] - u(PURSE) * 0.78, c[1]]);
      s += poly(sheet(q, u(1.6) * sc, u(PURSE) * 1.15 * sc * t, 0, 1), ARCANE.plum, 0.85 * a);
      s += poly(sheet(q, u(1.6) * sc, u(PURSE) * 1.15 * sc * t, 0, 0.6), ARCANE.glass, 0.95 * a);
    }
    s += contents(c, kind, sc, a * on);
    if (lit > 0) s += flashAt(c, 5.5, 0.7 * a * lit);
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  /**
   * `n` motes travelling from `from` to `to` in a line, the first `k` of the
   * way, the rest strung behind; two columns past ten; a mote that has gone in
   * is a soft glow at `to`. Board A's arrive, between any two points.
   * @param {Pt} from @param {Pt} to @param {number} n @param {Rnd} rnd @param {number} [k] @param {number} [a] @param {number} [arc]
   */
  const carry = (from, to, n, rnd, k = 0.6, a = 1, arc = 3) => {
    const d = dirTo(from, to);
    const streams = n > 10 ? 2 : 1;
    const per = Math.ceil(n / streams);
    const gap = Math.min(0.12, 0.85 / Math.max(1, per));
    let s = "";
    let gone = 0;
    for (let i = 0; i < n; i++) {
      const st = i % streams;
      const t = k - Math.floor(i / streams) * gap;
      if (t >= 1) {
        gone++;
        continue;
      }
      if (t < 0) continue;
      const c = along(from, to, t, u(arc) * Math.sin(t * Math.PI));
      const off = streams === 2 ? (st === 0 ? -1 : 1) * u(1.7) : 0;
      c[0] += -d[1] * off + (rnd() - 0.5) * u(0.8);
      c[1] += d[0] * off + (rnd() - 0.5) * u(0.8);
      s += mote(c, d, 1, a);
    }
    if (gone > 0) s += disc(to[0], to[1], u(3 + Math.min(3, gone * 0.25)), ARCANE.mote, 0.35 * a);
    return s;
  };

  /**
   * The payout: the purse cracks and fades while its `n` motes rise from the
   * chest into the head. `k` 0 is the purse whole and lit, 1 the last mote in.
   * @param {Pt} b @param {Purse} kind @param {Rnd} rnd @param {number} n @param {number} [k] @param {number} [a]
   */
  const payout = (b, kind, rnd, n, k = 0.5, a = 1) => {
    const c = chest(b);
    const side = u(PURSE);
    const left = Math.max(0, 1 - k * 1.3);
    let s = purse(b, kind, { a: a * left, lit: Math.max(0, 0.6 - k) * 1.6 }).over;
    if (k > 0.05) s += cracks(c, side * 0.5, side * 0.5, 4, rnd, a * Math.max(0, 1 - k));
    s += carry(c, head(b), n, rnd, 0.15 + k * 1.1, a, 2);
    return s;
  };

  /** The trickle: one mote rising from the chest into the head, `k` of the way, and the head's glow. @param {Pt} b @param {number} [k] @param {number} [a] */
  const trickle = (b, k = 0.5, a = 1) => {
    const from = /** @type {Pt} */ ([b[0], chest(b)[1] - u(PURSE) * 0.5]);
    const to = head(b);
    const d = dirTo(from, to);
    let s = disc(to[0], to[1], u(3), ARCANE.mote, 0.22 * a);
    const t = k % 1;
    s += mote(along(from, to, t, u(1.2) * Math.sin(t * Math.PI)), d, 1, a * (1 - t * 0.4), 2.2);
    return s;
  };

  /** The leak: `n` motes rising off the head and fading, a loop. Board A's loss slowed down. @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a] @param {number} [n] */
  const leak = (b, rnd, k = 0.5, a = 1, n = 1) => motes(head(b), n, rnd, k, 1, a * (1 - k * 0.5));

  // ---- the signets ---------------------------------------------------------------

  /**
   * The sealed lock: Signet of Humility's disable on the foe's elite. The lock
   * board's lock, gold edged, plain (no frozen snap), with the seal's diamond on it.
   * @param {Pt} b @param {{ k?: number, a?: number, t?: number, lit?: boolean, rnd?: Rnd }} [o]
   */
  const sealedLock = (b, o = {}) => {
    const { k = 1, a = 1, t = 1, lit = false, rnd = () => 0.5 } = o;
    const m = D.lock(b, { k, a, t, elite: true, plain: true, lit, rnd });
    const c = D.handSlot(b);
    const on = Math.min(k, 1);
    const r = u(LOCK) * (0.3 + 0.7 * on) * 0.42;
    const dia = poly(
      [
        [c[0], c[1] - r],
        [c[0] + r, c[1]],
        [c[0], c[1] + r],
        [c[0] - r, c[1]],
      ],
      ARCANE.violet,
      0.95 * a * on * (0.45 + 0.55 * t),
    );
    return /** @type {Mark} */ ({ under: m.under, over: m.over + dia });
  };

  /**
   * The price: the Mesmer's own non-Mesmer skills shut for 4 s. The seal grey
   * at the chest and the lock board's shutter across the hand slot.
   * @param {Pt} b @param {{ k?: number, a?: number, t?: number }} [o]
   */
  const price = (b, o = {}) => {
    const { k = 1, a = 1, t = 1 } = o;
    const sh = L.shutter(b, { k, a, t });
    return /** @type {Mark} */ ({
      under: sh.under,
      over: seal(b, a * (0.5 + 0.5 * t), true) + sh.over,
    });
  };

  /**
   * The tithe: one mote forming loose in the air beside each foe (at head
   * height, toward the Mesmer) and flying into the Mesmer's head, `k` of the way.
   * @param {Pt[]} foes @param {Pt} caster @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const tithe = (foes, caster, rnd, k = 0.5, a = 1) => {
    const to = head(caster);
    let s = "";
    let gone = 0;
    for (const foe of foes) {
      const hd = head(foe);
      const d = dirTo(hd, to);
      const from = /** @type {Pt} */ ([hd[0] + d[0] * u(7), hd[1] + d[1] * u(7) - u(2)]);
      if (k < 0.15) {
        // forming: a faint square gathering out of the air
        s += mote(from, d, 1, a * (k / 0.15) * 0.8, 2.8 * (0.4 + 0.6 * (k / 0.15)));
        continue;
      }
      const t = (k - 0.15) / 0.85;
      if (t >= 1) {
        gone++;
        continue;
      }
      const c = along(from, to, t, u(4) * Math.sin(t * Math.PI));
      c[0] += (rnd() - 0.5) * u(0.8);
      c[1] += (rnd() - 0.5) * u(0.8);
      s += mote(c, d, 1, a);
    }
    if (gone > 0) s += disc(to[0], to[1], u(3 + gone * 0.6), ARCANE.mote, 0.38 * a);
    return s;
  };

  /**
   * The gather: `n` motes forming in a ring round the head, radius 12 units,
   * and falling in. Energy from nowhere: nobody lost it.
   * @param {Pt} b @param {Rnd} rnd @param {number} n @param {number} [k] @param {number} [a]
   */
  const gather = (b, rnd, n, k = 0.5, a = 1) => {
    const to = head(b);
    let s = "";
    let gone = 0;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU - TAU / 4 + (rnd() - 0.5) * 0.2;
      const from = /** @type {Pt} */ ([
        to[0] + Math.cos(ang) * u(12),
        to[1] + Math.sin(ang) * u(10),
      ]);
      const t = k - (i % 3) * 0.12;
      if (t >= 1) {
        gone++;
        continue;
      }
      if (t < 0) continue;
      const d = dirTo(from, to);
      s += mote(along(from, to, t), d, 1, a * Math.min(1, 0.3 + t * 1.4));
    }
    if (gone > 0) s += disc(to[0], to[1], u(3 + Math.min(4, gone * 0.3)), ARCANE.mote, 0.4 * a);
    return s;
  };

  /**
   * The mend paid: a hex lifted off a blue body (board B's lift, `k` 1.4 is
   * cracked and flying) and `n` motes forming in the crack and riding to the
   * Mesmer's head. @param {Pt} ally @param {Pt} caster @param {Rnd} rnd @param {{ k?: number, n?: number, a?: number }} [o]
   */
  const mendPaid = (ally, caster, rnd, o = {}) => {
    const { k = 0.5, n = 3, a = 1 } = o;
    const lk = 1 + Math.min(0.4, k * 0.9);
    let s = D.lift(ally, caster, rnd, "hex", lk, a);
    if (k > 0.3) s += carry(slot(ally), head(caster), n, rnd, (k - 0.3) * 1.5, a, 5);
    return s;
  };

  // ---- the four hexes ------------------------------------------------------------

  /** The hex board's cast: the glyph ring at the caster's hand and the thread of thought to the foe's slot. @param {Pt} c @param {Pt} t @param {Rnd} rnd @param {number} [a] */
  const castHex = (c, t, rnd, a = 1) =>
    D.handRing(c, t, rnd, a) + D.thread(D.hand(c, t), slot(t), a);

  /** @type {Record<EtherGlyph, (c: Pt, sc: number, a: number) => string>} */
  const GLYPH = {
    // a crown: three small squares across the pane's upper half, the middle one higher
    lord: (c, sc, a) =>
      tiny([c[0] - u(1.6) * sc, c[1] - u(0.9) * sc], a, 1.2 * sc) +
      tiny([c[0], c[1] - u(1.9) * sc], a, 1.2 * sc) +
      tiny([c[0] + u(1.6) * sc, c[1] - u(0.9) * sc], a, 1.2 * sc) +
      line(
        [
          [c[0] - u(2.1) * sc, c[1] + u(0.4) * sc],
          [c[0] + u(2.1) * sc, c[1] + u(0.4) * sc],
        ],
        ARCANE.plum,
        u(0.7) * sc,
        0.85 * a,
      ),
    // an empty mote: the plum outline of one with nothing in it, Energy that is not there
    phantom: (c, sc, a) =>
      poly(
        sheet(c, u(2.6) * sc, u(2.6) * sc, 0, 1),
        "none",
        0,
        ` stroke="${ARCANE.plum}" stroke-width="${f(u(0.7) * sc)}" stroke-opacity="${f(0.9 * a)}" stroke-dasharray="${f(u(0.9) * sc)} ${f(u(0.6) * sc)}"`,
      ) + poly(sheet(c, u(2.6) * sc, u(2.6) * sc, 0, 0.5), ARCANE.glass, 0.25 * a),
    // a swing past a mote: a slanted bar that misses the square at its foot
    failure: (c, sc, a) =>
      line(
        [
          [c[0] - u(0.4) * sc, c[1] - u(2.6) * sc],
          [c[0] + u(1.8) * sc, c[1] + u(1.6) * sc],
        ],
        D.STEEL,
        u(0.9) * sc,
        0.9 * a,
      ) +
      line(
        [
          [c[0] - u(0.4) * sc, c[1] - u(2.6) * sc],
          [c[0] + u(1.8) * sc, c[1] + u(1.6) * sc],
        ],
        ARCANE.plum,
        u(0.3) * sc,
        0.6 * a,
      ) +
      tiny([c[0] - u(1.4) * sc, c[1] + u(1.6) * sc], a, 1.5 * sc),
    // two bars over a mote: the shackle, and the Energy it costs each swing
    shackles: (c, sc, a) =>
      line(
        [
          [c[0] - u(1.8) * sc, c[1] - u(1.9) * sc],
          [c[0] + u(1.8) * sc, c[1] - u(1.9) * sc],
        ],
        ARCANE.plum,
        u(0.8) * sc,
        0.9 * a,
      ) +
      line(
        [
          [c[0] - u(1.8) * sc, c[1] - u(0.5) * sc],
          [c[0] + u(1.8) * sc, c[1] - u(0.5) * sc],
        ],
        ARCANE.plum,
        u(0.8) * sc,
        0.9 * a,
      ) +
      tiny([c[0], c[1] + u(1.5) * sc], a, 1.5 * sc),
  };

  /**
   * One of the four hexes' panes at the slot: the hex board's pane with an
   * ether glyph. `k` forms it, `lit` flashes it (a trigger's first frame),
   * `crack` cracks it (an early end), `fan` is its place in a stack.
   * @param {Pt} b @param {EtherGlyph} glyph @param {HexOpts} [o]
   */
  const ether = (b, glyph, o = {}) => {
    const { k = 1, a = 1, lit = false, elite = false, fan = 0, crack = 0, rnd = () => 0.5 } = o;
    const on = Math.min(k, 1);
    const sc = 0.3 + 0.7 * on;
    const p0 = slot(b);
    const p = /** @type {Pt} */ ([p0[0] - u(2.4) * fan, p0[1] - u(2.6) * fan]);
    let s = pane(p, PANE_W, PANE_H, on, a, 0.25, rnd);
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
        sheet(p, u(PANE_W), u(PANE_H), 0.25, sc * 1.12),
        "none",
        0,
        ` stroke="${GOLD}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(0.8 * a)}" stroke-linejoin="round"`,
      );
    s += GLYPH[glyph](p, sc, a * on);
    if (lit) s += flashAt(p, 4.5, 0.7 * a);
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  return {
    ...D,
    L,
    PURSE,
    R,
    GLYPH,
    tiny,
    carry,
    purse,
    payout,
    trickle,
    leak,
    sealedLock,
    price,
    tithe,
    gather,
    mendPaid,
    castHex,
    ether,
  };
};
