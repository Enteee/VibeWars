// The Steel finale vocabulary: Motivation board H (#5977, the Paragon's
// Motivation echoes, shouts, signet and skills) on top of board G's chants
// (`steel-motivation-vocab.mjs`, and through it E's echoes, D's chants and
// C's shouts) and board F's clasp and gathering
// (`steel-leadership-vocab.mjs`). H adds one thing:
//
// - the bead on the arc: E's closed echo arc with G's gold bead set in its
//   middle. The arc says a word that stays, the bead says Motivation. It
//   swells on Mending Refrain, which pays while worn, and goes in to the
//   chest on Finale of Restoration's fifth fire.
//
// No new hex: Steel's colours and A's Paragon gold.

import { line } from "./skill-signature-study-lib.mjs";
import { ECHOES } from "./steel-echo-vocab.mjs";
import { steelLeadershipVocab } from "./steel-leadership-vocab.mjs";
import { steelMotivationVocab } from "./steel-motivation-vocab.mjs";

/** @typedef {[number, number]} Pt */

/** The four Motivation echoes, sorted by status id as `worn` is. */
export const FINALES = [
  "energizing-finale",
  "finale-of-restoration",
  "mending-refrain",
  "purifying-finale",
];

/** E's owner test with H's echoes in the list: one arc a body, the first by id. @param {string[]} worn */
export const arcOwner = (worn) =>
  [...worn].sort().find((id) => FINALES.includes(id) || ECHOES.some(([known]) => known === id));

export const steelFinaleVocab = (/** @type {number} */ S) => {
  const G = steelMotivationVocab(S);
  const { clasp, gathering, heldSpear } = steelLeadershipVocab(S);
  const { u, on, ARC_AT, PARAGON } = G;

  /**
   * The Motivation echo: E's closed arc, bare, with the bead in its middle.
   * `swell` is the bead's size, `pulse` 0..1 a renewal's run along the gold,
   * `full: false` the arc its bead has left. @param {Pt} c @param {Pt} v the facing
   * @param {{ full?: boolean, swell?: number, pulse?: number }} [o]
   */
  const finale = (c, v, o = {}) =>
    G.echo(c, v, "haste", { pulse: o.pulse }) +
    ((o.full ?? true) ? G.bead(on(c, u(ARC_AT), G.arcAngle(v)), o.swell) : "");

  /**
   * The fifth fire: the bead runs from the arc to the chest with G's gold
   * tail, the bare arc going out behind it, `t` 0..1 over 250 ms.
   * @param {Pt} c @param {Pt} v @param {number} t
   */
  const finaleTaken = (c, v, t) => {
    const at = (/** @type {number} */ k) => on(c, u(ARC_AT * (1 - Math.max(0, k))), G.arcAngle(v));
    return (
      `<g opacity="${String(1 - t * 0.8)}">${finale(c, v, { full: false })}</g>` +
      line([at(t - 0.35), at(t)], PARAGON.gold, u(1.3), 0.9) +
      G.bead(at(t))
    );
  };

  return { ...G, clasp, gathering, heldSpear, finale, finaleTaken };
};
