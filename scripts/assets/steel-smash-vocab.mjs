// The Steel smash vocabulary: Hammer Mastery board G (#5561, the smashes on
// the fallen and the plain blows) on top of board F's hammer shapes
// (`steel-hammer-vocab.mjs`), which sit on E's sweeps, D's axe and A's
// Steel. F's smash, print and dulling, E's crit mark and breaker, D's cue
// stand-ins and A's gash, glint and lying pose are reused unchanged.
// G adds the one idea the second half of the hammer brings: the payoff of
// a body already on the floor. Nothing here knocks down; five of the eleven
// pay off only on a foe the renderer already draws lying, and the smash is
// F's trail driven down onto that lying pose with the print on its near
// side. On top of that, four small marks for the payoffs the frame names:
// the wound (A's gash moved to the print, the Deep Wound), the ringing (the
// Dazed going on, three pale sparks thrown off the print along the blow),
// and the dust (Belly Smash's low tan cloud from the fallen body to each
// blinded neighbour, drawn from the hits). The renderer's Blind cue is
// copied in for context only.
//
// What the marks stay apart from: the ringing is thrown off in a line
// where the renderer's Dazed cue circles the head; the dust lies flat in
// D's cripple tan between two bodies where the renderer's Blind smoke is
// dark and sits at the eyes, and where F's quake is a dark iron line.
// The wound is A's own shape, only moved, so the Warrior keeps one Deep
// Wound look per weapon line.
//
// The clamps are F's: the smash's run stays under the Warrior's r+8 line
// and its hook out of every bar band, so it comes in from the Warrior's
// side, on a lying foe too. The dust lies on the floor, never above a
// neighbour's knee. The ringing's sparks go along the blow, not up.

import { disc, f, line } from "./skill-signature-study-lib.mjs";
import { steelHammerVocab } from "./steel-hammer-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

export const steelSmashVocab = (/** @type {number} */ S) => {
  const F = steelHammerVocab(S);
  const { u, BODY, STEEL, AXE, dir, rot, add, on, chest, star, lerp } = F;

  // G's own colours: the dust is D's cripple tan with a dark underside so
  // it holds on the palest floor; the smoke pair is the renderer's Blind
  // cue, copied for context and shipping nowhere.
  const SMASH = {
    dust: AXE.dust,
    dustShade: "#5c5346",
    smoke: "#14141f",
    smokeEdge: "#7d7d99",
  };

  const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  /** An SVG fragment moved by (dx, dy). @param {string} svg */
  const shifted = (svg, /** @type {number} */ dx, /** @type {number} */ dy) =>
    `<g transform="translate(${f(dx)} ${f(dy)})">${svg}</g>`;

  /**
   * Where the head lands on a body that lies: the lying pose's near side,
   * 5 u under the centre and 9 u toward the Warrior (F's `downAt`).
   * @param {Pt} t @param {Pt} c
   */
  const fallenAt = (t, c) => add(add(t, [0, 1], u(5)), dir(t, c), u(9));

  /**
   * The smash on the fallen: F's trail aimed at the lying pose's near side
   * and the print there at 0.9, no fall (nothing here knocks down). The
   * payoff on the body is what says it landed on a fallen foe; on a
   * standing one the caller draws F's plain smash instead.
   * @param {Pt} c @param {Pt} t
   * @param {{ heavy?: boolean, elite?: boolean, stop?: number }} [o]
   */
  const smashFallen = (c, t, o = {}, k = 0.9) => {
    const at = fallenAt(t, c);
    return F.smash(c, t, { ...o, at }) + F.print(t, c, k, at);
  };

  /**
   * The wound: the Deep Wound the blow opened. A's gash, the same three
   * strokes at the same widths (the stain's dark line, the wound's red,
   * the lit upper lip), with its middle at the print (`at`) and its
   * "down the chest" axis given by `up`: a standing body's is straight up,
   * a lying body's is along the lying pose, so the cut lies flat on the
   * body on the floor instead of standing off it. One Deep Wound look for
   * the hammer line; the renderer's stain is its own and already on the
   * body. Keyed on `applied` holding `deep-wound`.
   * @param {Pt} t @param {Pt} c @param {Pt} [at] @param {Pt} [up]
   */
  const wound = (t, c, at = chest(t, c), up = [0, -1]) => {
    const d = dir(c, t);
    const side = rot(d, Math.PI / 2);
    const top = add(add(at, side, -u(4)), up, u(5));
    const bot = add(add(at, side, u(5)), up, -u(4));
    const mid = add(lerp(top, bot, 0.5), d, u(1.5));
    return (
      line([top, mid, bot], STEEL.stain, u(3.4), 1) +
      line([top, mid, bot], STEEL.wound, u(1.6), 1) +
      line([add(top, side, -u(0.6)), add(mid, side, -u(0.8))], STEEL.edge, u(0.6), 0.8)
    );
  };

  /**
   * The lying pose's long axis, pointing away from the Warrior: the study's
   * stand-in lies across the screen; the renderer's lies along the hit's
   * `facing`. @param {Pt} t @param {Pt} c
   */
  const lyingAxis = (t, c) => /** @type {Pt} */ ([Math.sign(t[0] - c[0]) || 1, 0]);

  /** The renderer's Deep Wound stain on a lying body, for the panels: A's cue moved to the lying pose's centre. @param {Pt} t */
  const stainDown = (t) => shifted(F.stain(t), 0, u(8));

  /**
   * The ringing: the Dazed going on (Overbearing Smash's `applied`). Three
   * pale sparks thrown off the print along the blow and past the body, each
   * smaller and fainter, with a short lit tail back toward the print. The
   * renderer's Dazed cue (two sparks circling the head) follows on its own.
   * @param {Pt} t @param {Pt} c @param {Pt} [at]
   */
  const ringing = (t, c, at = chest(t, c), k = 1) => {
    const d = dir(c, t);
    const side = rot(d, Math.PI / 2);
    let s = "";
    for (let i = 0; i < 3; i++) {
      const p = add(add(at, d, u(6 + i * 5) * k), side, u((i - 1) * 3.2) * k);
      const tail = add(p, d, -u(3) * k);
      s += line([tail, p], STEEL.dazed, u(0.9) * k, 0.6 - i * 0.12);
      s += star(p, u(2.4 - i * 0.5) * k, STEEL.dazed, 1 - i * 0.2);
    }
    return s;
  };

  /**
   * The dust: Belly Smash's cloud. From the lying body's floor edge, one
   * low chain of tan puffs to each blinded neighbour's feet, growing and
   * thinning as it goes, each with a dark underside so it holds on pale
   * floors. Drawn from the hits whose `applied` holds `blind` (and
   * `targeted` false), never from a radius: a neighbour the Blind did not
   * reach gets no puff. Nothing rises above a neighbour's knee; the
   * renderer's Blind smoke at its eyes is not drawn here.
   * @param {Pt} t the fallen target @param {Pt[]} blinded the neighbours
   */
  const dust = (t, blinded, k = 1) => {
    const floor = /** @type {Pt} */ ([t[0], t[1] + u(6)]);
    // A body's bar band, as F's smash holds it: from its r+8 line up 16 u,
    // the bar's width to either side. A puff that would lie under a bar is
    // pushed out to the band's side, toward the neighbour it runs to.
    const BAND = u(16),
      HALF = u(17);
    const hold = (/** @type {Pt} */ p, /** @type {number} */ ry, /** @type {number} */ out) => {
      let x = p[0];
      for (const b of [t, ...blinded]) {
        const lineY = b[1] - u(BODY + 7);
        if (Math.abs(x - b[0]) <= HALF && p[1] - ry < lineY && p[1] + ry > lineY - BAND)
          x = b[0] + out * (HALF + u(2));
      }
      return /** @type {Pt} */ ([x, p[1]]);
    };
    let s = "";
    for (const b of blinded) {
      const out = Math.sign(b[0] - t[0]) || 1;
      const feet = /** @type {Pt} */ ([b[0], b[1] + u(BODY) * 0.55]);
      const d = dir(floor, feet);
      const L = dist(floor, feet);
      const from = u(BODY) * 1.1,
        to = Math.max(from + u(4), L - u(BODY) * 0.7);
      const n = 4;
      for (let i = 0; i < n; i++) {
        const q = i / (n - 1);
        const p = hold(add(floor, d, from + (to - from) * q), u(2.4) * k, out);
        const knee = b[1] + u(BODY) * 0.25;
        const y = Math.max(p[1], Math.min(knee, p[1] + u(2) * q));
        const rx = u(2.6 + 2.8 * q) * k,
          ry = u(1.3 + 1.1 * q) * k;
        s += `<ellipse cx="${f(p[0])}" cy="${f(y + ry * 0.45)}" rx="${f(rx)}" ry="${f(ry * 0.55)}" fill="${SMASH.dustShade}" fill-opacity="${f(0.45 - q * 0.15)}"/>`;
        s += `<ellipse cx="${f(p[0])}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${SMASH.dust}" fill-opacity="${f(0.88 - q * 0.4)}"/>`;
      }
    }
    return s;
  };

  /**
   * The renderer's Blind cue, for the panels only: four smoke blobs
   * circling the head, dark with a grey leading edge. @param {Pt} t
   */
  const blindCue = (t, phase = 0) => {
    const head = add(t, [0, -1], u(BODY * 0.85));
    let s = "";
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + phase;
      const p = on(head, u(4.2), a);
      s += disc(p[0], head[1] + (p[1] - head[1]) * 0.62, u(1.5), SMASH.smoke, 0.9);
      const e = on(head, u(4.2), a + 0.35);
      s += disc(e[0], head[1] + (e[1] - head[1]) * 0.62, u(0.6), SMASH.smokeEdge, 0.9);
    }
    return s;
  };

  return {
    ...F,
    SMASH,
    shifted,
    fallenAt,
    smashFallen,
    wound,
    lyingAxis,
    stainDown,
    ringing,
    dust,
    blindCue,
  };
};
