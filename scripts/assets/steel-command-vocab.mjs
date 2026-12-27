// The Steel command vocabulary: Command board C (#5858, the Paragon's
// shouts) on top of Warrior L's shouts (`steel-shout-vocab.mjs`) and holding
// Paragon A's gold (`steel-spear-vocab.mjs`). L's plate, its place, its
// break, the bark, the breath and the glint are reused unchanged. C adds the
// Paragon's voice:
//
// - the gold's one place on a shout is its spine: one gold line along the
//   middle of the bark and one along the middle of the plate, as A runs it
//   down the javelin's head and the smear. The Warrior's have none.
// - four shapes for the twelve worn shouts, by what they do, cut in iron
//   over the spine: a chevron out (move), a bracket (guard), a sawtooth
//   (strike), a capped bar (life). L's shapes; the status icon names the shout.
// - three calls: the order (bark along the facing, earshot), the call (bark
//   turned to the one ally named), the taunt (no bark, the plate alone).
//
// No new hex: Steel's colours and A's Paragon gold.

import { f, line } from "./skill-signature-study-lib.mjs";
import { steelShoutVocab, RALLY } from "./steel-shout-vocab.mjs";
import { steelSpearVocab } from "./steel-spear-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {"move" | "guard" | "strike" | "life"} CommandKind */

/** The twelve worn Command shouts, sorted by status id as `worn` is, and each one's shape. */
export const COMMAND = /** @type {Array<[string, CommandKind]>} */ ([
  ["brace-yourself", "guard"],
  ["cant-touch-this", "guard"],
  ["fall-back", "move"],
  ["find-their-weakness", "strike"],
  ["go-for-the-eyes", "strike"],
  ["godspeed", "move"],
  ["help", "life"],
  ["incoming", "move"],
  ["make-haste", "move"],
  ["never-surrender", "life"],
  ["stand-your-ground", "guard"],
  ["we-shall-return", "life"],
]);

/** L's shape each kind borrows. */
const SHAPE = /** @type {const} */ ({
  move: "charge",
  guard: "shields",
  strike: "fear",
  life: "limit",
});

/** The plate's owner among `worn`, the Warrior's ids, the Paragon's and a later board's `more` together: the first by id. @param {string[]} worn @param {string[]} [more] */
export const plateOwner = (worn, more = []) =>
  [...worn]
    .sort()
    .find((id) => more.includes(id) || [...RALLY, ...COMMAND].some(([known]) => known === id));

export const steelCommandVocab = (/** @type {number} */ S) => {
  const L = steelShoutVocab(S);
  const { u, on, STEEL, RIM_IN, RIM_OUT, PLATE_HALF, rimArc, plateOf, glyph, atPlaces } = L;
  const { PARAGON } = steelSpearVocab(S);
  const RIM_MID = (RIM_IN + RIM_OUT) / 2;
  /** The spine's width on the plate and on the bark, u. */
  const SPINE = 1.1;
  /** A chant's two spines (board D): how far each is off the plate's middle, and its width, u. */
  const SUNG_OFF = 0.9;
  const SUNG_SPINE = 0.9;

  /** The spine between `a0` and `a1`, rad, on the plate's middle; `sung`, D's two either side of it. @param {Pt} c @param {number} a0 @param {number} a1 */
  const spine = (c, a0, a1, a = 1, sung = false) =>
    sung
      ? [-SUNG_OFF, SUNG_OFF]
          .map((d) => line(rimArc(c, u(RIM_MID + d), a0, a1, 6), PARAGON.gold, u(SUNG_SPINE), a))
          .join("")
      : line(rimArc(c, u(RIM_MID), a0, a1, 6), PARAGON.gold, u(SPINE), a);

  /**
   * The command plate: L's plate at L's place with the gold spine and
   * `kind`'s shape. `moving` lights a mover's outer edge as Charge's; `elite`
   * adds L's hairline (Incoming!); `sung` doubles the spine. @param {Pt} c @param {Pt} v the facing @param {CommandKind} kind
   * @param {{ moving?: boolean, elite?: boolean, sung?: boolean, a?: number }} [o]
   */
  const command = (c, v, kind, o = {}) =>
    atPlaces(
      v,
      (/** @type {number} */ a0) => {
        const lo = a0 - PLATE_HALF,
          hi = a0 + PLATE_HALF;
        const r = /** @type {Pt} */ ([Math.cos(a0), Math.sin(a0)]);
        const t = /** @type {Pt} */ ([-Math.sin(a0), Math.cos(a0)]);
        let s = plateOf(c, lo, hi) + spine(c, lo + 0.03, hi - 0.03, 1, o.sung);
        s += line(rimArc(c, u(RIM_OUT - 0.5), a0 - 0.19, a0 + 0.19, 6), STEEL.edge, u(0.5), 1);
        s += glyph(SHAPE[kind], on(c, u(RIM_MID), a0), r, t);
        if (o.elite)
          s += line(
            rimArc(c, u(RIM_IN + 0.5), a0 - 0.19, a0 + 0.19, 6),
            STEEL.eliteGold,
            u(0.5),
            1,
          );
        if (o.moving && kind === "move")
          s += line(rimArc(c, u(RIM_OUT - 0.2), lo, hi, 6), STEEL.spark, u(0.9), 1);
        return s;
      },
      o.a,
    );

  /** L's break with the spine snapped across it, a half on each piece; `t` 0..1. @param {Pt} c @param {Pt} v @param {number} t @param {{ sung?: boolean }} [o] */
  const commandBreak = (c, v, t, o = {}) =>
    atPlaces(v, (/** @type {number} */ a0) => {
      const gap = 0.04 + 0.2 * t;
      const a = 1 - t * 0.8;
      return (
        L.breakAt(c, a0, t) +
        spine(c, a0 - PLATE_HALF - gap + 0.03, a0 - gap - 0.03, a, o.sung) +
        spine(c, a0 + gap + 0.03, a0 + PLATE_HALF + gap - 0.03, a, o.sung)
      );
    });

  /** The Paragon's bark: C2's with the gold spine along its middle. @param {Pt} c @param {Pt} v @param {number} k @param {{ elite?: boolean }} [o] */
  const callBark = (c, v, k, o = {}) => {
    const a = Math.atan2(v[1], v[0]);
    const span = (0.42 - 0.12 * k) * 0.85;
    const r = L.BODY + 2 + 40 * k;
    return (
      L.bark(c, v, k, o) +
      `<g opacity="${f(1 - k * 0.4)}">${line(rimArc(c, u(r + 0.2), a - span, a + span), PARAGON.gold, u(SPINE), 1)}</g>`
    );
  };

  return { ...L, PARAGON, SPINE, spine, command, commandBreak, callBark };
};
