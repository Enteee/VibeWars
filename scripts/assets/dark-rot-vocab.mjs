// The Curses' rot and conditions: the vocabulary of the third Necromancer
// slice's board C (#5273), on top of board A's curse kit, the Blood hex
// kit and #5332's Dark kit.
//
// The rule of this board: Dark puts a condition on by SMOTHERING. The
// cast's smoke lands on the body where the condition's cue lives (the
// weapon hand for Weakness, the breast for Cracked Armor, the upper flank
// for Poison), clings there as a deep CLOT for 400 ms, collapses, and sheds
// the first motes of the renderer's own cue in the cue's colour. After
// that the condition is the renderer's and nothing of the Necromancer's
// remains: a condition looks the same whoever put it on.
//
// A touch skill is a PALM: the caster's hand pressed on the chest, four
// fingers spread, a pale heart, 400 ms. A PLAGUE is the caster's own cues
// peeling off and riding a smoke thread into the foe. The rot hexes wear
// a mark of their own as every Dark hex does (the leech at the slot says
// Dark hex): the SORES on the belly (Suffering), the CRUST on the chest
// (Defile Flesh), the TICK at the nape (Parasitic Bond), the SHACKLES at
// the knees (Weaken Knees). Nothing goes past r+6.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { darkVocab } from "./dark-study-vocab.mjs";
import { darkCurseVocab } from "./dark-curse-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./dark-curse-vocab.mjs").Mark} Mark */

/** The renderer's condition cue colours (`body-conditions.ts`), so the clot's motes are the cue's. */
export const CUE = {
  weak: "#7a8088",
  weakFlake: "#aab0b8",
  poison: "#b4d62c",
  crack: "#f4f8ff",
  bleed: "#ff7b72",
  disease: "#8a7a2e",
};

export const darkRotVocab = (/** @type {number} */ S) => {
  const D = darkVocab(S);
  const K = darkCurseVocab(S);
  const { u, DARK, TAU, dir, step, perp } = D;
  const { R, LIT, ellipse, chest, strikeHand, slot } = K;

  // ---- places --------------------------------------------------------------------

  /** The breast: the front of the upper chest, where the plate cracks. @param {Pt} b */
  const breast = (b) => /** @type {Pt} */ ([b[0] - R * 0.3, b[1] - R * 0.12]);
  /** The upper flank on the facing side, where the poison bubbles rise. @param {Pt} b */
  const flank = (b) => /** @type {Pt} */ ([b[0] - R * 0.78, b[1] - R * 0.5]);
  /** The belly: low on the front, where the sores sit. @param {Pt} b */
  const belly = (b) => /** @type {Pt} */ ([b[0] - R * 0.28, b[1] + R * 0.4]);
  /** The nape: behind the head on the slot's side, where the tick bites. @param {Pt} b */
  const nape = (b) => /** @type {Pt} */ ([b[0] + R * 0.3, b[1] - R * 0.66]);
  /** The two knees: low on the rim either side of the feet. @param {Pt} b */
  const knees = (b) =>
    /** @type {[Pt, Pt]} */ ([
      [b[0] - R * 0.5, b[1] + R * 0.78],
      [b[0] + R * 0.5, b[1] + R * 0.78],
    ]);

  /** A lit upper edge along a span: the rule every mark on the body follows. */
  const litEdge = (/** @type {Pt} */ a, /** @type {Pt} */ b, w = 0.6, al = 1) =>
    line([a, b], LIT, u(w), 0.75 * al);

  // ---- the clot: a condition put on ----------------------------------------------

  /**
   * The clot: the cast's smoke clinging at `p`, collapsing from a loose
   * cloud (`k` 0) to a tight deep blot (`k` 1) that sheds three motes of
   * the cue's colour `col`. The lit edge is on top. 400 ms, then gone.
   * @param {Pt} p @param {string} col
   */
  const clot = (p, col, k = 1, a = 1) => {
    const r = u(2.4 + 1.2 * (1 - k));
    let s = "";
    s += disc(p[0] + u(0.6), p[1] + u(0.8), r * 1.55 * (1 - 0.45 * k), DARK.smoke, 0.35 * a);
    s += disc(p[0], p[1], r, DARK.deep, 0.92 * a);
    s += disc(p[0] - r * 0.25, p[1] - r * 0.3, r * 0.42, DARK.smoke, 0.6 * a);
    s += litEdge([p[0] - r * 0.75, p[1] - r * 0.7], [p[0] + r * 0.45, p[1] - r * 0.88], 0.6, a);
    for (let i = 0; i < 3; i++) {
      const an = TAU * (0.58 + i * 0.3);
      const d = /** @type {Pt} */ ([Math.cos(an), Math.sin(an)]);
      const q = step(p, d, r + u(0.8) + u(3) * k);
      s += disc(q[0] + u(0.4), q[1] + u(0.5), u(1.0), DARK.deep, 0.6 * k * a);
      s += disc(q[0], q[1], u(0.9), col, 0.95 * k * a);
    }
    return s;
  };

  // ---- the renderer's cues, as the study draws them ----------------------------------

  /** Weakness, as `body-conditions.ts` draws it: a dull grey blob over the weapon hand, flakes falling. @param {Pt} b */
  const weakCue = (b, a = 1) => {
    const h = strikeHand(b);
    let s = disc(h[0], h[1], u(2.4), CUE.weak, 0.95 * a);
    s += disc(h[0] - u(0.6), h[1] - u(0.7), u(1), CUE.weakFlake, 0.5 * a);
    for (let i = 0; i < 3; i++) {
      s += disc(
        h[0] - u(1.2) + u(1.2) * i,
        h[1] + u(3.2) + u(1.6) * (i % 2),
        u(0.7),
        CUE.weakFlake,
        0.85 * a,
      );
    }
    return s;
  };
  /** Cracked Armor's cue: a white crack down the breast plate, chips under it. @param {Pt} b */
  const crackCue = (b, a = 1) => {
    const p = breast(b);
    const pts = /** @type {Pt[]} */ ([
      [p[0] - u(0.4), p[1] - u(4)],
      [p[0] + u(0.9), p[1] - u(1.4)],
      [p[0] - u(0.6), p[1] + u(0.8)],
      [p[0] + u(0.5), p[1] + u(3.6)],
    ]);
    let s = line(pts, DARK.deep, u(1.6), 0.8 * a) + line(pts, CUE.crack, u(0.7), 0.95 * a);
    s += disc(p[0] - u(1.6), p[1] + u(5.6), u(0.6), CUE.crack, 0.8 * a);
    s += disc(p[0] + u(1.8), p[1] + u(6.4), u(0.5), CUE.crack, 0.7 * a);
    return s;
  };
  /** Disease's cue: five olive motes spiralling up the body. @param {Pt} b */
  const diseaseCue = (b, a = 1) => {
    let s = "";
    for (let i = 0; i < 5; i++) {
      const an = TAU * (0.1 + i * 0.22);
      const y = b[1] + R * (0.3 - 0.27 * i);
      s += disc(b[0] + Math.cos(an) * R * 0.85, y, u(0.8 + (i % 2) * 0.3), CUE.disease, 0.9 * a);
    }
    return s;
  };
  /** The study's heal on a body: a white pin with a soft ring, the Monk's art standing in. @param {Pt} b */
  const healPin = (b, a = 1) =>
    disc(b[0], b[1] - R * 0.2, u(2.6), "#ffffff", 0.9 * a) +
    `<circle cx="${f(b[0])}" cy="${f(b[1] - R * 0.2)}" r="${f(u(6))}" fill="none" stroke="#ffffff" stroke-width="${f(u(0.9))}" stroke-opacity="${f(0.45 * a)}"/>`;

  // ---- the touch: the palm -------------------------------------------------------------

  /**
   * The palm pressed on the chest: the Dark kit's palm flash (a violet-black
   * disc with a pale heart) with four deep fingers spread up and toward the
   * caster, lit along their tops. `k` 0..1 presses it; `a` fades it.
   * @param {Pt} b
   */
  const palm = (b, k = 1, a = 1) => {
    const c = chest(b);
    let s = D.darkPalm(c, k);
    for (let i = 0; i < 4; i++) {
      const an = TAU * (0.56 + i * 0.07);
      const d = /** @type {Pt} */ ([Math.cos(an), Math.sin(an)]);
      const root = step(c, d, u(2.2) * k);
      const tip = step(c, d, u(6.4 + (i === 1 || i === 2 ? 0.9 : 0)) * k);
      const n = perp(d);
      const w = u(1.05);
      s += poly(
        [
          [root[0] + n[0] * w, root[1] + n[1] * w],
          [tip[0] + n[0] * w * 0.45, tip[1] + n[1] * w * 0.45],
          [tip[0] - n[0] * w * 0.45, tip[1] - n[1] * w * 0.45],
          [root[0] - n[0] * w, root[1] - n[1] * w],
        ],
        DARK.deep,
        0.92 * a,
      );
      s += line([[root[0] + n[0] * w, root[1] + n[1] * w], tip], LIT, u(0.45), 0.7 * a);
    }
    return s;
  };

  // ---- the plague: cues riding the smoke ----------------------------------------------

  /**
   * The plague thread: a smoke tendril from `from` (the caster's hand) to
   * `to` (the foe's chest), bowed a little, with the caster's own cue motes
   * riding it, `cols` one per condition moved, phase `t` 0..1. `k` is how
   * far the thread has reached; `signet` draws the pale line instead of smoke.
   * @param {Pt} from @param {Pt} to @param {string[]} cols
   */
  const plagueThread = (from, to, cols, t = 0.5, k = 1, a = 1, signet = false) => {
    const d = dir(from, to);
    const n = perp(d);
    const L = Math.hypot(to[0] - from[0], to[1] - from[1]) * k;
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 6; i++) {
      const q = step(from, d, (L * i) / 6);
      const bow = Math.sin((i / 6) * Math.PI) * u(3.5);
      pts.push([q[0] + n[0] * bow, q[1] + n[1] * bow]);
    }
    let s = signet
      ? line(pts, DARK.deep, u(1.4), 0.6 * a) + line(pts, LIT, u(0.6), 0.9 * a)
      : D.tendril(pts, u(1.7), 0.9 * a, true);
    cols.forEach((col, i) => {
      const ph = (t + i * 0.27) % 1;
      if (ph > k) return;
      const q = step(from, d, L * (ph / k));
      const bow = Math.sin(ph * Math.PI) * u(3.5);
      const m = /** @type {Pt} */ ([q[0] + n[0] * bow, q[1] + n[1] * bow]);
      s += disc(m[0] + u(0.4), m[1] + u(0.5), u(1.4), DARK.deep, 0.7 * a);
      s += disc(m[0], m[1], u(1.2), col, 0.95 * a);
    });
    return s;
  };

  // ---- the rot hexes ---------------------------------------------------------------------

  /**
   * Suffering's sores: three deep pocks on the belly, each with a maroon
   * core and a lit upper edge; `k` grows them in, `weep` 0..1 drops a
   * maroon bead from the lowest toward the pool.
   * @param {Pt} b
   */
  const sores = (b, k = 1, weep = 0, a = 1) => {
    const c = belly(b);
    const at = /** @type {Pt[]} */ ([
      [c[0] - u(3.2), c[1] - u(1.2)],
      [c[0] + u(1.2), c[1] - u(2.6)],
      [c[0] + u(0.4), c[1] + u(2.4)],
    ]);
    let s = "";
    at.forEach((p, i) => {
      const r = u(1.9 + (i === 1 ? 0.4 : 0)) * k;
      s += disc(p[0], p[1], r * 1.3, DARK.smoke, 0.4 * a);
      s += disc(p[0], p[1], r, DARK.deep, 0.95 * a);
      s += disc(p[0], p[1] + r * 0.1, r * 0.5, DARK.maroonLit, 0.95 * a);
      s += litEdge([p[0] - r * 0.8, p[1] - r * 0.7], [p[0] + r * 0.5, p[1] - r * 0.85], 0.5, a);
    });
    if (weep > 0) {
      const p = at[2];
      s += D.droplet([p[0], p[1] + u(2) + u(5) * weep], u(1), [0, 1], weep, 0.9 * a);
    }
    return s;
  };

  /**
   * Defile Flesh's crust: a cracked scab over the chest, four deep plates
   * with lit seams between them, their outer edges flaking. `k` grows it.
   * @param {Pt} b
   */
  const crust = (b, k = 1, a = 1) => {
    const c = /** @type {Pt} */ ([b[0] - R * 0.1, b[1] - R * 0.1]);
    const w = u(5.6) * k,
      h = u(4.6) * k;
    const plates = /** @type {Pt[][]} */ ([
      [
        [c[0] - w, c[1] - h * 0.6],
        [c[0] - u(0.4), c[1] - h],
        [c[0] - u(0.2), c[1] - u(0.3)],
        [c[0] - w * 0.85, c[1] + u(0.2)],
      ],
      [
        [c[0] + u(0.4), c[1] - h * 0.9],
        [c[0] + w * 0.95, c[1] - h * 0.45],
        [c[0] + w * 0.7, c[1] + u(0.4)],
        [c[0] + u(0.3), c[1] - u(0.1)],
      ],
      [
        [c[0] - w * 0.8, c[1] + u(0.9)],
        [c[0] - u(0.3), c[1] + u(0.4)],
        [c[0] - u(0.6), c[1] + h * 0.9],
        [c[0] - w * 0.55, c[1] + h * 0.7],
      ],
      [
        [c[0] + u(0.5), c[1] + u(0.6)],
        [c[0] + w * 0.65, c[1] + u(1.1)],
        [c[0] + w * 0.35, c[1] + h],
        [c[0] - u(0.1), c[1] + h * 0.85],
      ],
    ]);
    let s = ellipse([c[0], c[1] + u(0.6)], w * 1.15, h * 1.15, DARK.smoke, 0.35 * a);
    for (const p of plates) {
      s += poly(p, DARK.deep, 0.94 * a);
      s += line([p[0], p[1]], LIT, u(0.5), 0.7 * a);
    }
    s += line(
      [
        [c[0] - u(0.3), c[1] - h],
        [c[0] + u(0.1), c[1] + h * 0.95],
      ],
      LIT,
      u(0.4),
      0.45 * a,
    );
    return s;
  };

  /**
   * Parasitic Bond's tick at the nape: a deep body swelling with `swell`
   * 0..1 as it feeds, lit along its back, three legs a side gripping the
   * rim, a maroon head toward the body. `off` 0..1 lifts it away, engorged,
   * at the end.
   * @param {Pt} b
   */
  const tick = (b, swell = 0, off = 0, a = 1) => {
    const n0 = nape(b);
    const c = /** @type {Pt} */ ([n0[0] + u(7) * off, n0[1] - u(5) * off]);
    const rx = u(2.3 + 1.6 * swell),
      ry = u(1.7 + 1.3 * swell);
    let s = "";
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const an = TAU * (0.5 + side * (0.1 + i * 0.1));
        const p0 = step(c, [Math.cos(an), Math.sin(an)], rx * 0.8);
        const p1 = step(c, [Math.cos(an), Math.sin(an)], rx * 0.8 + u(2.2));
        const p2 = /** @type {Pt} */ ([p1[0], p1[1] + u(1.4)]);
        s += line([p0, p1, p2], DARK.deep, u(0.7), 0.9 * a);
      }
    }
    s += ellipse(c, rx, ry, DARK.deep, 0.95 * a);
    s += ellipse([c[0] - rx * 0.2, c[1] - ry * 0.25], rx * 0.55, ry * 0.45, DARK.smoke, 0.55 * a);
    s += litEdge([c[0] - rx * 0.8, c[1] - ry * 0.7], [c[0] + rx * 0.6, c[1] - ry * 0.85], 0.55, a);
    s += disc(c[0] - rx * 1.05, c[1] + ry * 0.45, u(1.0), DARK.maroonLit, 0.95 * a);
    return s;
  };

  /**
   * Weaken Knees' shackles: a deep band round each knee on the lower rim (3.8 by 2.2 u),
   * lit along its top, a short chain of three links slung between them.
   * `k` grows them in; `pulse` 0..1 lights the bands at the pulse.
   * @param {Pt} b
   */
  const shackles = (b, k = 1, pulse = 0, a = 1) => {
    const [kl, kr] = knees(b);
    let s = "";
    for (const p of [kl, kr]) {
      const w = u(3.8) * k,
        h = u(2.2) * k;
      s += ellipse(p, w, h, DARK.deep, 0.95 * a);
      s += ellipse([p[0], p[1] - h * 0.35], w * 0.85, h * 0.45, DARK.smoke, 0.55 * a);
      s += litEdge([p[0] - w * 0.8, p[1] - h * 0.9], [p[0] + w * 0.75, p[1] - h], 0.9, a);
      if (pulse > 0) s += ellipse(p, w * 1.1, h * 1.2, LIT, 0.55 * pulse * a);
    }
    for (let i = 0; i < 3; i++) {
      const t = 0.25 + i * 0.25;
      const x = kl[0] + (kr[0] - kl[0]) * t;
      const y = kl[1] + u(1.2) * Math.sin(t * Math.PI);
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(u(1.1))}" fill="none" stroke="${DARK.deep}" stroke-width="${f(u(0.9))}" stroke-opacity="${f(0.95 * a)}"/>`;
      s += `<circle cx="${f(x)}" cy="${f(y - u(0.25))}" r="${f(u(1.1))}" fill="none" stroke="${LIT}" stroke-width="${f(u(0.35))}" stroke-opacity="${f(0.6 * a)}"/>`;
    }
    return s;
  };

  /** The study's motion ghosts behind a body moving left: two faint rings trailing right. @param {Pt} b @param {string} team */
  const motionGhost = (b, team, a = 1) =>
    [1, 2]
      .map(
        (i) =>
          `<circle cx="${f(b[0] + u(4.5) * i)}" cy="${f(b[1])}" r="${f(R)}" fill="none" stroke="${team}" stroke-width="${f(u(1.2))}" stroke-opacity="${f((0.3 / i) * a)}"/>`,
      )
      .join("");

  // ---- Envenom's tear and Feast's take --------------------------------------------------

  /** Envenom's tear: Strip Enchantment's tear with green wisps rising from the break. @param {Pt} b @param {number} k @param {Rnd} rnd */
  const envenomTear = (b, k, rnd) => {
    let s = K.tear(b, k, rnd);
    for (let i = 0; i < 3; i++) {
      const x = b[0] - R * 0.9 + R * 0.5 * i + (rnd() - 0.5) * u(2);
      const y = b[1] - R * 1.05 - u(3) * k - u(1.5) * i;
      s += disc(x, y, u(1.1 - 0.2 * i), CUE.poison, (0.9 - 0.2 * i) * k);
    }
    return s;
  };

  /**
   * Feast of Corruption on a hexed body: the Dark burst at the chest and
   * Blood's bite, beads drawn out of the chest toward the caster's hand at
   * `to`; the life thread itself is the board's to draw when the caster is
   * a hit. `k` 0..1.
   * @param {Pt} b @param {Pt} to @param {Rnd} rnd
   */
  const feast = (b, to, rnd, k = 0.6) =>
    D.burst(chest(b), R * 0.55, rnd, 0.9) + K.bite(b, to, rnd, k);

  return {
    ...K,
    D,
    CUE,
    breast,
    flank,
    belly,
    nape,
    knees,
    clot,
    weakCue,
    crackCue,
    diseaseCue,
    healPin,
    palm,
    plagueThread,
    sores,
    crust,
    tick,
    shackles,
    motionGhost,
    envenomTear,
    feast,
    slot,
  };
};
