// The Soul Reaping marks: the last Necromancer board of #5273, stacked on
// the curses' vocabulary (`dark-curse-vocab.mjs`: the leech, the pool, the
// snap) and through it on the statuses' and #5332's.
//
// Blood takes the blood, a maroon thread to the hand. Soul Reaping takes
// the soul: a pale wisp that leaves a body's chest and arrives at the
// Necromancer's EYES. It flies only on a real gain (`energy`, or the
// caster's own `healed`); a skill that found nothing leaves the bare puff.
// The wisp is body scale, a 3.4 u head on a 12 u tail, since 2-3 px shapes
// collapse at game zoom. Worn marks stay inside r+6, the eyes' light
// inside r+4, so the bar at r+8 is never touched. The disc is a body seen
// flat; a figure in play stands `TALL` up from the same point, and its eyes
// are placed by that height (`standBrow`), never by the radius.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { darkVocab } from "./dark-study-vocab.mjs";
import { darkCurseVocab } from "./dark-curse-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

export const darkSoulsVocab = (/** @type {number} */ S) => {
  const D = darkVocab(S);
  const K = darkCurseVocab(S);
  const { u, TAU, DARK, dir, step, perp, along, darkSmoke, darkPulse, tendril } = D;
  const { R, LIT, BRASS, PALE, rimOn, ring, chest, poolAt, lerp } = K;
  const CORE = "#f1eaff";

  /** Between the eyes of a flat disc, where every wisp arrives. @param {Pt} b */
  const brow = (b) => /** @type {Pt} */ ([b[0], b[1] - R * 0.58]);
  /** A standing figure's height over its point: two radii (`STACK_HEIGHT`). */
  const TALL = 2 * R;
  /** A point `share` of a standing figure's height up. @param {Pt} b */
  const upBody = (b, /** @type {number} */ share) =>
    /** @type {Pt} */ ([b[0], b[1] - TALL * share]);
  /** Between the eyes of a standing figure: `EYES_AT`, 0.8 of its height. @param {Pt} b */
  const standBrow = (b) => upBody(b, 0.8);

  // ---- the wisp ------------------------------------------------------------------

  /**
   * A soul: a pale head with a bright core and a tail that tapers behind it
   * against `d`, its heading, over a smoke shadow.
   * @param {Pt} p @param {Pt} d
   */
  const wisp = (p, d, size = 1, a = 1) => {
    const n = perp(d);
    const back = (/** @type {number} */ k, /** @type {number} */ side) =>
      step(step(p, d, -u(k) * size), n, u(side) * size);
    const tail = (/** @type {number} */ w, /** @type {number} */ len) =>
      /** @type {Pt[]} */ ([
        step(p, n, u(w) * size),
        back(len * 0.5, w * 0.75),
        back(len, -1.6),
        back(len * 0.5, -w * 0.45),
        step(p, n, -u(w) * size),
      ]);
    return (
      poly(tail(4.2, 14), DARK.deep, 0.5 * a) +
      disc(p[0], p[1], u(4.4) * size, DARK.deep, 0.5 * a) +
      poly(tail(3, 12), PALE, 0.7 * a) +
      disc(p[0], p[1], u(3.4) * size, PALE, 0.95 * a) +
      disc(p[0], p[1], u(1.7) * size, CORE, a)
    );
  };

  /**
   * The wisp on its way from `from` to `to`, `t` 0..1, bowed `bow` units to
   * its left, on the smoke it has drawn out behind it.
   * @param {Pt} from @param {Pt} to
   */
  const flight = (from, to, t = 0.6, bow = 8, a = 1) => {
    const n = perp(dir(from, to));
    const on = (/** @type {number} */ q) =>
      step(along(from, to, q), n, Math.sin(q * Math.PI) * u(bow));
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 12; i++) pts.push(on((i / 12) * t));
    const heading = dir(on(Math.max(0, t - 0.08)), on(Math.min(1, t + 0.02)));
    return (
      tendril(pts, 2, 0.8 * a, rimOn.value) +
      line(pts, PALE, u(0.7), 0.55 * a) +
      wisp(on(t), heading, 1, a)
    );
  };

  /** The arrival: both eyes lit pale round `c`, `k` 0..1 how bright. @param {Pt} b */
  const soulEyes = (b, k = 1, c = brow(b)) => {
    let s = disc(c[0], c[1], u(7), DARK.deep, 0.45 * k);
    for (const side of [-1, 1]) {
      const p = /** @type {Pt} */ ([c[0] + side * R * 0.32, c[1]]);
      s += disc(p[0], p[1], u(3.2), PALE, 0.9 * k) + disc(p[0], p[1], u(1.6), CORE, k);
    }
    return s;
  };

  /** Where a soul was torn out: a hollow ring at the chest `c`. @param {Pt} b */
  const torn = (b, a = 1, c = chest(b)) => {
    return disc(c[0], c[1], u(6), DARK.deep, 0.8 * a) + ring(c, u(6), u(6), PALE, u(1.4), 0.8 * a);
  };

  /** Nothing came: a shut puff of smoke on the chest, no pale in it. @param {Pt} b @param {Rnd} rnd */
  const bare = (b, rnd, a = 1) => {
    const c = chest(b);
    return (
      disc(c[0], c[1], u(5), DARK.deep, 0.6 * a) +
      disc(c[0], c[1], u(3.6), DARK.smoke, 0.9 * a) +
      darkSmoke(c, 2, b[1] + R * 0.8, rnd, 0.4, false, 0.8 * a)
    );
  };

  // ---- the takes -------------------------------------------------------------------

  /** Signet of Sorrow: two pale tears run from the foe's eyes `c` down the body for `run`, `k` 0..1. @param {Pt} b */
  const tears = (b, k = 1, a = 1, c = brow(b), run = R * 1.35) => {
    let s = "";
    for (const side of [-1, 1]) {
      const p = /** @type {Pt} */ ([c[0] + side * R * 0.36, c[1]]);
      const q = /** @type {Pt} */ ([p[0], p[1] + run * k]);
      s += line([p, q], DARK.deep, u(3.6), 0.85 * a) + line([p, q], PALE, u(1.4), 0.8 * a);
      s += disc(q[0], q[1], u(2.4), PALE, 0.95 * a) + disc(q[0], q[1], u(1.1), CORE, a);
    }
    return s;
  };

  /**
   * Gaze of Contempt: the brass ring breaks to one mote per enchantment
   * lost, four at most, which drop round the body into the pool, `k` 0..1.
   * None goes to the caster. @param {Pt} b @param {number} count @param {Rnd} rnd
   */
  const motes = (b, count, k, rnd, a = 1) => {
    const n = Math.min(4, count);
    let s = "";
    for (let i = 0; i < n; i++) {
      const an = TAU * (0.58 + ((i + 0.5) / n) * 0.84);
      const p = /** @type {Pt} */ ([
        b[0] + Math.cos(an) * (R + u(3.25)),
        b[1] + Math.sin(an) * (R + u(3.25)) + k * R * 0.7,
      ]);
      s += darkSmoke(p, 1, p[1] + u(8), rnd, 0.4, rimOn.value, 0.7 * a);
      s += disc(p[0], p[1], u(3.4), DARK.deep, 0.7 * a) + disc(p[0], p[1], u(2.4), BRASS, a);
    }
    return s;
  };

  /**
   * Grenth's Balance: one pour from the giver's chest to the taker's, the
   * same size either way: a hollow where it leaves, a swell where it lands,
   * three souls on it headed the way it runs. @param {Pt} giver @param {Pt} taker @param {Rnd} rnd
   */
  const pour = (giver, taker, rnd, k = 1, a = 1) => {
    const from = chest(giver),
      to = chest(taker);
    const pts = D.wavePath(from, to, 2, 4, rnd, k);
    let s = tendril(pts, 5, 0.9 * a, rimOn.value) + torn(giver, a);
    for (const q of [0.25, 0.52, 0.8]) {
      const p = /** @type {Pt} */ (pts[Math.round(q * (pts.length - 1))]);
      s += wisp(p, dir(from, to), 0.8, a);
    }
    if (k >= 1) s += darkPulse(to, 7, a);
    return s;
  };

  /**
   * Icy Veins' death: the soul bursts from the corpse and runs low along the
   * ground to the feet of each splashed foe, `k` 0..1. @param {Pt} corpse @param {Pt[]} foes
   */
  const soulBurst = (corpse, foes, k = 1, a = 1) => {
    const low = /** @type {Pt} */ ([corpse[0], corpse[1] + u(6)]);
    let s = K.ellipse(low, u(25) * k, u(14) * k, DARK.deep, 0.55 * a);
    s += ring(low, u(25) * k, u(14) * k, PALE, u(1.4), 0.75 * a);
    for (const foe of foes) {
      const d = dir(low, poolAt(foe));
      const end = lerp(low, step(poolAt(foe), d, -(R + u(3))), k);
      s +=
        tendril([low, end], 2.6, 0.9 * a, rimOn.value) + line([low, end], PALE, u(0.7), 0.55 * a);
      s += wisp(end, d, 1, a);
    }
    return s;
  };

  // ---- the worn --------------------------------------------------------------------

  /**
   * Reaper's Mark: a sickle laid over the body, its blade a crescent down
   * the left half from the crown to the hip, pale on the cutting edge.
   * @param {Pt} b
   */
  const sickle = (b, k = 1, a = 1) => {
    const outer = /** @type {Pt[]} */ ([]),
      inner = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const an = -TAU * 0.2 - t * TAU * 0.46 * k;
      const w = Math.sin(t * Math.PI) * 0.34;
      outer.push([b[0] + Math.cos(an) * R * 0.9, b[1] + Math.sin(an) * R * 0.9]);
      inner.push([b[0] + Math.cos(an) * R * (0.9 - w), b[1] + Math.sin(an) * R * (0.9 - w)]);
    }
    return (
      poly([...outer, ...[...inner].reverse()], LIT, 0.6 * a) +
      line(outer, DARK.deep, u(1.2), 0.9 * a) +
      line(inner, PALE, u(1.3), 0.95 * a)
    );
  };

  /**
   * Icy Veins: pale veins branching from the heart to the rim, five trunks
   * with one fork each. No frost: that is the chill board's. @param {Pt} b
   */
  const paleVeins = (b, k = 1, a = 1) => {
    const c = chest(b);
    let s = "";
    for (let i = 0; i < 5; i++) {
      const an = -TAU / 4 + (i / 5) * TAU + 0.25;
      const on = (/** @type {number} */ q, /** @type {number} */ da) =>
        /** @type {Pt} */ ([
          c[0] + (b[0] - c[0]) * q + Math.cos(an + da) * R * 0.9 * q * k,
          c[1] + (b[1] - c[1]) * q + Math.sin(an + da) * R * 0.9 * q * k,
        ]);
      const trunk = [c, on(0.5, 0.22), on(1, -0.05)];
      const fork = [on(0.5, 0.22), on(0.95, 0.5)];
      for (const pts of [trunk, fork]) {
        s += line(pts, DARK.deep, u(2.8), 0.8 * a) + line(pts, PALE, u(1.2), 0.9 * a);
      }
    }
    return s + disc(c[0], c[1], u(2.4), PALE, 0.95 * a);
  };

  /**
   * Wail of Doom: the body hollowed out, a mouth of dark over most of the
   * chest with a lit lip and three wails hanging from it. @param {Pt} b
   */
  const hollow = (b, k = 1, a = 1) => {
    const c = /** @type {Pt} */ ([b[0], b[1] - R * 0.1]);
    let s = "";
    for (const side of [-1, 0, 1]) {
      const x = c[0] + side * R * 0.3;
      const pts = /** @type {Pt[]} */ ([
        [x, c[1] + R * 0.3],
        [x + side * u(1.5), c[1] + R * (side === 0 ? 0.95 : 0.8) * k],
      ]);
      s += line(pts, DARK.deep, u(3), 0.9 * a) + line(pts, LIT, u(0.8), 0.7 * a);
    }
    s += K.ellipse(c, R * 0.42 * k, R * 0.56 * k, "#07050a", 0.98 * a);
    return s + ring(c, R * 0.42 * k, R * 0.56 * k, LIT, u(1.5), 0.95 * a);
  };

  /**
   * Masochism: a soul coiled round the heart, one turn and a half, waiting
   * for the next price. @param {Pt} b
   */
  const coil = (b, k = 1, a = 1, c = chest(b)) => {
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const an = TAU * 0.3 + t * TAU * 1.5 * k;
      const r = R * (0.62 - 0.42 * t);
      pts.push([c[0] + Math.cos(an) * r, c[1] + Math.sin(an) * r]);
    }
    const head = /** @type {Pt} */ (pts[24]);
    return (
      line(pts, DARK.deep, u(3.4), 0.8 * a) +
      line(pts, PALE, u(1.5), 0.85 * a) +
      disc(head[0], head[1], u(2.6), PALE, a) +
      disc(head[0], head[1], u(1.2), CORE, a)
    );
  };

  /**
   * Hexer's Vigor: two souls held at the hips, tails up the flanks. `flung`
   * 0..1 is its end by a non-hex skill: both tear off outward and down; run
   * out, they only fade. @param {Pt} b
   */
  const hipSouls = (b, a = 1, flung = 0) => {
    let s = "";
    for (const side of [-1, 1]) {
      const p = /** @type {Pt} */ ([
        b[0] + side * (R * 0.86 + flung * u(12)),
        b[1] + R * 0.5 + flung * u(6),
      ]);
      const L = Math.hypot(0.25 + flung, 1);
      s += wisp(p, [(side * (flung - 0.25)) / L, 1 / L], 0.85, a * (1 - flung * 0.5));
    }
    return s;
  };

  /** The dashed r+8 bar line of the close-ups, not drawn in game. @param {Pt} b */
  const barLine = (b) =>
    `<line x1="${f(b[0] - R * 1.6)}" y1="${f(b[1] - R - u(8))}" x2="${f(b[0] + R * 1.6)}" y2="${f(b[1] - R - u(8))}" stroke="${LIT}" stroke-width="1" stroke-dasharray="3 3"/>`;

  return {
    ...D,
    ...K,
    CORE,
    brow,
    TALL,
    upBody,
    standBrow,
    wisp,
    flight,
    soulEyes,
    torn,
    bare,
    tears,
    motes,
    pour,
    soulBurst,
    sickle,
    paleVeins,
    hollow,
    coil,
    hipSouls,
    barLine,
  };
};
