/**
 * The Steel finales (1H1, #5983; 1H2, #5984), after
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
 * The signet, the two elite shouts and her two skills (1H2):
 *
 * - **Signet of Synergy**: Leadership's clasp on the cast, and the breath on
 *   each body it healed, both in one beat; enchanted, she has none.
 * - **"The Power Is Yours!"**: Command's elite order, and the cup on a shout's
 *   one spine, its bead swelling as Song of Power's does.
 * - **"It's Just a Flesh Wound."**: Command's elite call, one wipe however many
 *   conditions go, and the move plate. A clean ally gets the call alone.
 * - **Leader's Zeal**: Leadership's gathering, then the glint, for Energy; always
 *   six strokes, as no count is sent.
 * - **Inspirational Speech**: the call, with no ring, as it is no shout. Nothing
 *   lands: no client is told the adrenaline arrived.
 *
 * Nothing gained shows nothing: no message comes.
 */

import { capped, CASTER_HAND } from "./signature-kit.js";
import type { ImpactArt, SignatureTable, SkillSignature } from "./skill-signatures.js";
import {
  BLOW_SECONDS,
  GLINT_AT,
  glintAlpha,
  handBounds,
  paintGlint,
  paintGlintAt,
} from "./steel-blows.js";
import { heldWord } from "./steel-chants.js";
import {
  command,
  commandBark,
  commandCall,
  giftedOf,
  giftedHandBounds,
  isCastOf,
  wornWord,
} from "./steel-commands.js";
import { echoArc } from "./steel-echoes.js";
import { CLASP, gathering, gatheringBounds } from "./steel-leadership.js";
import { type Answer, BREATH_ANSWER, landingAndAnswer, WIPE_ANSWER } from "./steel-motivation.js";
import { BREATH } from "./steel-signets.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { CASTER_TALL } from "./steel-vocab.js";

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

/** Signet of Synergy's land: the breath on each body it healed, neither first. */
const TWO_BREATHS: ImpactArt = {
  ...BREATH_ANSWER,
  takes: BREATH_ANSWER.paid,
  paintGround() {
    // The breath is all over the bodies.
  },
  bounds: (x, y, radius) => BREATH.bounds(x, y, radius),
};

const ELITE_CALL = commandCall(undefined, true);

/** "It's Just a Flesh Wound."'s land: the elite call, and in the same message the wipe on whoever lost a condition. */
const CALL_AND_WIPE: ImpactArt = {
  ...ELITE_CALL,
  ...WIPE_ANSWER,
  life: (frame) => Math.max(ELITE_CALL.life(frame), WIPE_ANSWER.life(frame)),
};

/** When Leader's Zeal's glint starts, s: half through the gathering, which it ends. */
export const ZEAL_GLINT_AT = FADE_SECONDS / 2;
const ZEAL_SECONDS = ZEAL_GLINT_AT + BLOW_SECONDS;
const ZEAL_GATHERING = gathering(
  ({ energy, casterFeet }) => (energy ? casterFeet : undefined),
  ZEAL_SECONDS,
);

/** Leader's Zeal's land, at the leader: the gathering, then the glint. */
const GATHERED_GLINT: ImpactArt = {
  ...ZEAL_GATHERING,
  takes: ({ energy }) => energy,
  // Held still it needs no time for the glint to follow: Leader's Comfort's life.
  life: ({ reducedMotion }) => (reducedMotion ? FADE_SECONDS : ZEAL_SECONDS),
  paintAir(painter, frame) {
    ZEAL_GATHERING.paintAir(painter, frame);
    paintGlint(painter, { ...frame, age: frame.age - ZEAL_GLINT_AT + GLINT_AT });
  },
  casterBounds(hand) {
    const glint = handBounds(hand);
    const strokes = gatheringBounds(hand.x, hand.y + CASTER_TALL * CASTER_HAND);
    return {
      left: Math.min(glint.left, strokes.left),
      top: Math.min(glint.top, strokes.top),
      right: Math.max(glint.right, strokes.right),
      bottom: Math.max(glint.bottom, strokes.bottom),
    };
  },
};

export const STEEL_FINALES_SIGNATURES: SignatureTable = {
  // 1H1, the echoes.
  "paragon.finale-of-restoration": finale("finale-of-restoration", BREATH_ANSWER),
  "paragon.mending-refrain": { cast: heldWord(1, false), onBody: echoArc("bead") },
  "paragon.purifying-finale": finale("purifying-finale", WIPE_ANSWER),
  "paragon.energizing-finale": finale("energizing-finale", GLINT_ANSWER),
  // 1H2, the signet, the shouts and the skills.
  "paragon.signet-of-synergy": capped({ cast: CLASP, impact: TWO_BREATHS }),
  "paragon.the-power-is-yours": capped({
    impact: commandBark(true),
    onBody: wornWord("cup", { elite: true, swells: true }),
  }),
  "paragon.its-just-a-flesh-wound": capped({
    impact: CALL_AND_WIPE,
    onBody: command("move", { elite: true }),
  }),
  "paragon.leaders-zeal": capped({ impact: GATHERED_GLINT }),
  "paragon.inspirational-speech": capped({ impact: commandCall() }),
};
