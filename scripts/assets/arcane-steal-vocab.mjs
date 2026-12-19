// The Arcane marks of a status taken away and kept: Mesmer slice 5 of
// #5273, Inspiration Magic board B (the enchantment and hex steals), built
// on board A's siphon (`arcane-drain-vocab.mjs`: thread, motes, take, split,
// flood, arrive, feast, strip) and the interrupts board's borrowed pane
// (`arcane-lock-vocab.mjs`: a clear pane at the caster's hand slot, the
// copy riding the thread).
//
// Board A's rule was where the motes LEAVE: the head for Energy, the hand
// for a cast. This board adds a third source, the status itself:
//   the lift      the status leaving the body. An enchantment is the
//                 renderer's brass ring lifting and cracking (Feedback's
//                 strip); a hex is the pane leaving the slot and breaking
//                 (the hex board's shatter without the spark). Nothing on
//                 the body is hurt.
//   the pay       what the removal paid: motes forming IN the broken ring
//                 or pane, not off the head, and riding the thread to the
//                 Mesmer's hand. The foe loses nothing; the status paid.
//   the copy      Inspired and Revealed: the clear borrowed pane born in the
//                 crack and riding the same thread behind the motes to the
//                 Mesmer's hand slot, where it is held (the lock board's
//                 pane) with a hairline under it: brass for an enchantment,
//                 pane-violet for a hex.
//   the mend      a hex taken off an ally: the same lift from a blue body,
//                 the halo gone. The first blue body a Mesmer thread ends at.
//   the discharge the lift with nothing paid: the ring cracks and its shards
//                 drop straight to dust at the feet. Grounded, not stolen.
//   the stretch   Extend Conditions: a thread from the target's head to each
//                 nearby foe's head, the Mesmer at neither end, carrying
//                 glass sheets drawn out long. A mote is Energy, a pane is a
//                 skill, a stretched sheet is a condition's time.
import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { arcaneVocab } from "./arcane-study-vocab.mjs";
import { arcaneDrainVocab } from "./arcane-drain-vocab.mjs";
import { arcaneLockVocab } from "./arcane-lock-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {"enchantment" | "hex"} Taken */

export const arcaneStealVocab = (/** @type {number} */ S) => {
  const D = arcaneDrainVocab(S);
  const L = arcaneLockVocab(S);
  const A = arcaneVocab(S);
  const { sheet, shards, pane } = A;
  const { u, BODY, TAU, ARCANE, GOLD, hand, head, feet, slot, along, thread, flashAt } = D;
  const R = BODY * S;
  const BRASS = "#e8c27a"; // the renderer's enchantment ring
  const PANE_V = "#a77bff"; // the renderer's hex halo: the tint of a hex copy

  /** Unit vector from `a` to `b`. @param {Pt} a @param {Pt} b */
  const dir = (a, b) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return /** @type {Pt} */ ([(b[0] - a[0]) / len, (b[1] - a[1]) / len]);
  };

  /**
   * Where the lift takes from: the brass ring's point nearest the caster
   * for an enchantment, the hex slot for a hex. The thread ends here.
   * @param {Pt} b @param {Pt} caster @param {Taken} what
   */
  const source = (b, caster, what) => {
    if (what === "hex") return slot(b);
    const d = dir(b, caster);
    return /** @type {Pt} */ ([b[0] + d[0] * (R + u(3.25)), b[1] + d[1] * (R + u(3.25)) * 0.55]);
  };

  /**
   * The lift: the status leaving the body. `k` 1 is on the body, 1.2
   * lifted, 1.4 cracked and flying. An enchantment is board A's strip; a
   * hex is the pane breaking at the slot with no spark. @param {Pt} b @param {Pt} caster @param {Rnd} rnd @param {Taken} what @param {number} [k] @param {number} [a]
   */
  const lift = (b, caster, rnd, what, k = 1.4, a = 1) => {
    if (what === "enchantment") return D.strip(b, rnd, k, a);
    const p = slot(b);
    let s = "";
    if (k < 1.3)
      s += pane(
        p,
        5.2,
        7.2,
        1 + Math.max(0, k - 1) * 3,
        a * Math.min(1, (1.4 - k) * 2),
        0.22 + 0.5 * Math.max(0, k - 1),
        rnd,
      );
    if (k > 1.1) s += shards(p, u(5), 6, rnd, k - 0.3, a);
    if (k > 1.1 && k < 1.5) s += flashAt(p, 4, 0.6 * a);
    return s;
  };

  /**
   * The pay: `n` motes forming at `from` (the crack) and riding the thread to
   * the caster's hand, the first `k` of the way. Past the midpoint each is
   * `split` sheets. Nothing rises off the head. @param {Pt} from @param {Pt} caster @param {Rnd} rnd @param {number} n @param {{ k?: number, split?: number, a?: number }} [o]
   */
  const pay = (from, caster, rnd, n, o = {}) => {
    const { k = 0.5, split = 1, a = 1 } = o;
    const to = hand(caster, from);
    const d = dir(from, to);
    let s = thread(to, from, 0.5 * a);
    const shown = Math.min(n, 10);
    for (let i = 0; i < shown; i++) {
      const t = Math.max(0, Math.min(1, k - i * (0.42 / shown)));
      const c = along(from, to, t, -u(3) * Math.sin(t * Math.PI));
      c[0] += (rnd() - 0.5) * u(1.2);
      c[1] += (rnd() - 0.5) * u(1.2);
      s += D.mote(c, d, t > 0.5 ? split : 1, a * (0.55 + 0.45 * Math.min(1, t * 4)));
    }
    return s;
  };

  /**
   * The copy on its way: the clear pane with the foe's team dot, born in
   * the crack at `from` and riding behind the motes to the caster's hand
   * slot, `k` of the way. Small while it travels. @param {Pt} from @param {Pt} caster @param {string} team @param {Taken} what @param {number} [k] @param {number} [a]
   */
  const copy = (from, caster, team, what, k = 0.4, a = 1) => {
    const to = L.handSlot(caster);
    const c = along(from, to, k, -u(5) * Math.sin(k * Math.PI));
    let s = L.clearPane(c, 0.6 + 0.4 * k, 1, a, team);
    s += tint(c, what, 0.8 * a, 0.6 + 0.4 * k);
    return s;
  };

  /**
   * The hairline under a copy that says what it was: brass for an
   * enchantment, violet for a hex. @param {Pt} c @param {Taken} what @param {number} [a] @param {number} [sc]
   */
  const tint = (c, what, a = 1, sc = 1) => {
    const w = u(3.2) * sc;
    const y = c[1] + u(3.4) * sc;
    return line(
      [
        [c[0] - w, y],
        [c[0] + w, y],
      ],
      what === "hex" ? PANE_V : BRASS,
      u(0.9),
      a,
    );
  };

  /**
   * The copy held: the lock board's borrowed pane at the hand slot with the
   * tint under it. `t` is the life left of the 20 s. @param {Pt} b @param {string} team @param {Taken} what @param {{ t?: number, a?: number }} [o]
   */
  const held = (b, team, what, o = {}) => {
    const { t = 1, a = 1 } = o;
    const m = L.borrowed(b, team, { t, a });
    return /** @type {Mark} */ ({
      under: m.under,
      over: m.over + tint(L.handSlot(b), what, a * (0.4 + 0.6 * t)),
    });
  };

  /**
   * The copy spent or expired: the lock board's clear, the glint going out
   * at the hand slot. @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const spent = (b, k = 0.5, a = 1) => L.clear(b, k, a);

  /**
   * The discharge: the ring cracked and its shards dropping straight down,
   * `k` 1 the crack, 1.5 the shards at the feet as dust. @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const discharge = (b, rnd, k = 1, a = 1) => {
    let s = D.enchRing(b, a * Math.max(0, 1.5 - k), 1.1, rnd);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + 0.3;
      const x = b[0] + Math.cos(ang) * (R + u(3));
      const y0 = b[1] + Math.sin(ang) * (R + u(3)) * 0.55;
      const drop = Math.min(1, Math.max(0, k - 0.9)) * (feet(b)[1] - y0 + u(2));
      const y = y0 + drop;
      const sz = u(2.2) * (1 - 0.4 * Math.min(1, k - 0.9));
      s += poly(sheet([x, y], sz, sz * 1.4, 0.3 * (rnd() - 0.5), 1), ARCANE.plum, 0.6 * a);
      s += poly(sheet([x, y], sz, sz * 1.4, 0.3 * (rnd() - 0.5), 0.7), BRASS, 0.8 * a);
    }
    if (k > 1.2) s += D.dust(feet(b), R * 1.1, rnd, a * Math.min(1, (k - 1.2) * 3));
    return s;
  };

  /**
   * One stretched sheet: a glass mote drawn out along `d` to `len` units,
   * the shape of a condition's time. @param {Pt} c @param {Pt} d @param {number} len @param {number} [a]
   */
  const stretched = (c, d, len, a = 1) => {
    const hx = (d[0] * u(len)) / 2,
      hy = (d[1] * u(len)) / 2;
    const nx = -d[1] * u(1.9),
      ny = d[0] * u(1.9);
    const pts = /** @type {Pt[]} */ ([
      [c[0] - hx + nx, c[1] - hy + ny],
      [c[0] + hx + nx, c[1] + hy + ny],
      [c[0] + hx - nx, c[1] + hy - ny],
      [c[0] - hx - nx, c[1] - hy - ny],
    ]);
    const inner = pts.map(
      (p) => /** @type {Pt} */ ([c[0] + (p[0] - c[0]) * 0.7, c[1] + (p[1] - c[1]) * 0.7]),
    );
    return poly(pts, ARCANE.plum, 0.85 * a) + poly(inner, ARCANE.mote, 1 * a);
  };

  /**
   * The stretch: from the target's head a thread to each foe's head, the
   * Mesmer at neither end, with `n` stretched sheets riding each, `k` of
   * the way, each longer than the last (the time drawn out). @param {Pt} target @param {Pt[]} foes @param {Rnd} rnd @param {{ k?: number, n?: number, a?: number }} [o]
   */
  const stretch = (target, foes, rnd, o = {}) => {
    const { k = 0.5, n = 2, a = 1 } = o;
    const from = head(target);
    let s = "";
    for (const fo of foes) {
      const to = head(fo);
      const d = dir(from, to);
      s += thread(from, to, 0.5 * a);
      for (let i = 0; i < n; i++) {
        const t = Math.max(0.05, Math.min(0.95, k - i * 0.2));
        const c = along(from, to, t, -u(3) * Math.sin(t * Math.PI));
        c[1] += (rnd() - 0.5) * u(1);
        s += stretched(c, d, 5 + 2.5 * i + 4 * t, a);
      }
    }
    return s;
  };

  /**
   * The landed stretch: the sheets settled over each foe's head, long and
   * fading. @param {Pt[]} foes @param {number} [n] @param {number} [a]
   */
  const stretchedOn = (foes, n = 2, a = 1) => {
    let s = "";
    for (const fo of foes) {
      const h = head(fo);
      for (let i = 0; i < n; i++) {
        s += stretched(
          [h[0] + u(3.5) * (i - (n - 1) / 2), h[1] - u(3) - u(2) * i],
          [1, 0],
          8 + 2 * i,
          a * (0.8 - 0.2 * i),
        );
      }
    }
    return s;
  };

  /**
   * A point on the ring nearest the caster, lit: the thread's end on an
   * enchantment, so the cast reads as aimed at the ring, not the head.
   * @param {Pt} b @param {Pt} caster @param {number} [a]
   */
  const ringPoint = (b, caster, a = 1) => {
    const p = source(b, caster, "enchantment");
    return disc(p[0], p[1], u(1.4), BRASS, 0.9 * a) + flashAt(p, 2.6, 0.5 * a);
  };

  /** The hex slot lit: the thread's end on a hex. @param {Pt} b @param {number} [a] */
  const slotPoint = (b, a = 1) => flashAt(slot(b), 2.6, 0.5 * a);

  /** The ally's violet halo going out, `k` 1 whole, 0 gone. @param {Pt} b @param {number} k @param {number} [a] */
  const haloOut = (b, k, a = 1) => D.hexHalo(b, a * k, 1);

  return {
    ...D,
    handSlot: L.handSlot,
    borrowed: L.borrowed,
    clearPane: L.clearPane,
    copyTravel: L.copyTravel,
    lock: L.lock,
    band: L.band,
    clear: L.clear,
    BRASS,
    PANE_V,
    GOLD,
    dir,
    takenFrom: source,
    lift,
    pay,
    copy,
    tint,
    held,
    spent,
    discharge,
    stretched,
    stretch,
    stretchedOn,
    ringPoint,
    slotPoint,
    haloOut,
    f,
  };
};
