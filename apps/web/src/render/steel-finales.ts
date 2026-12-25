/**
 * The Steel finales (1H1, #5983), after
 * `docs/art/5273-steel-finales-study.md`: Paragon board H, Motivation, a word
 * that stays for you. The held arc and the call are Command's, the worn arc
 * Leadership's (`steel-echoes.ts`), and the bead and the answers Motivation's
 * own chants' (`steel-motivation.ts`), all unchanged.
 *
 * The four echoes:
 *
 * - **The beaded arc** (worn): the closed arc with the bead in its middle, one
 *   look for four. Mending Refrain's bead swells, because it pays all the
 *   while; it is the singer's own and calls nobody.
 * - **The answer** (a word ended on the bearer): at the bearer, the breath for
 *   Health, the wipe for a condition, the glint for Energy. The arc never
 *   flares and the bead stays.
 * - **The bead taken** (Finale of Restoration's fifth fire): it runs in to the
 *   chest, the bare arc going out behind it. Every other end is the fade.
 *
 * Nothing gained shows nothing: no message comes.
 */

import { capped } from "./signature-kit.js";
import type { SignatureTable, SkillSignature } from "./skill-signatures.js";
import { BLOW_SECONDS, GLINT_AT, glintAlpha, handBounds, paintGlintAt } from "./steel-blows.js";
import { heldWord } from "./steel-chants.js";
import { commandCall, giftedOf, giftedHandBounds, isCastOf } from "./steel-commands.js";
import { echoArc } from "./steel-echoes.js";
import { type Answer, BREATH_ANSWER, landingAndAnswer, WIPE_ANSWER } from "./steel-motivation.js";

/** The glint at the hand of whoever got the Energy: an ally is a hit, the singer under her own finale the caster. */
const GLINT_ANSWER: Answer = {
  paid: ({ hits, energy }) => energy || hits.some((hit) => hit.energyGained),
  life: () => GLINT_AT + BLOW_SECONDS,
  paintAir(painter, frame) {
    const alpha = glintAlpha(frame);
    if (alpha <= 0) {
      return;
    }
    for (const { hand, chest } of giftedOf(frame)) {
      paintGlintAt(painter, hand, chest, alpha);
    }
  },
  casterBounds: handBounds,
  hitBounds: giftedHandBounds,
  energyGainHits: true,
  energyOnly: true,
};

/** An echo given to an ally, by its status id: the call as it is cast, `answer` as it fires. */
function finale(status: string, answer: Answer): SkillSignature {
  return capped({
    cast: heldWord(1, false),
    impact: landingAndAnswer(commandCall(status), (strike) => isCastOf(status, strike), answer),
    onBody: echoArc("bead"),
  });
}

export const STEEL_FINALES_SIGNATURES: SignatureTable = {
  "paragon.finale-of-restoration": finale("finale-of-restoration", BREATH_ANSWER),
  "paragon.mending-refrain": { cast: heldWord(1, false), onBody: echoArc("bead") },
  "paragon.purifying-finale": finale("purifying-finale", WIPE_ANSWER),
  "paragon.energizing-finale": finale("energizing-finale", GLINT_ANSWER),
};
