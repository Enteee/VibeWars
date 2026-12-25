/**
 * The Steel echoes (#5937), after `docs/art/5273-steel-echoes-study.md`:
 * Paragon board E, Leadership, the leader's word. A chant is sung as
 * Command's are (`steel-chants.ts`): the held word, the pair, the double
 * spine and the break are theirs, unchanged.
 *
 * The three chants (slice 1E1):
 *
 * - **The crest** (worn): Leadership's shape on the anthem plate, a filled
 *   iron spearhead where Command cuts its strike in strokes. One glyph,
 *   three states: bare for Anthem of Fury, hot-tipped for Anthem of Flame,
 *   between two posts for Defensive Anthem. One plate a body, shared with
 *   every shout (`RALLY`).
 * - **The break**: the bearer's attack skill spends Anthem of Flame and
 *   Defensive Anthem. Anthem of Fury is spent by any skill, in a message
 *   under its own skill id, which breaks the plate and sings nothing: the
 *   pair is the cast's alone.
 *
 * The elites, Defensive Anthem and Anthem of Fury, add A's hairline to the
 * word, the pair and the plate.
 *
 * Nothing here says the Burning, the block or the adrenaline: the first two
 * have their own cues, the last no field.
 */

import { capped } from "./signature-kit.js";
import type { SignatureTable } from "./skill-signatures.js";
import { chantPair, heldWord } from "./steel-chants.js";
import { wornWord } from "./steel-commands.js";

export const STEEL_ECHOES_SIGNATURES: SignatureTable = {
  "paragon.anthem-of-flame": capped({
    cast: heldWord(2, false),
    impact: chantPair(false),
    onBody: wornWord("hot", { breaks: true, sung: true }),
  }),
  "paragon.defensive-anthem": capped({
    cast: heldWord(2, true),
    impact: chantPair(true),
    onBody: wornWord("walled", { elite: true, breaks: true, sung: true }),
  }),
  "paragon.anthem-of-fury": capped({
    cast: heldWord(2, true),
    impact: chantPair(true, "anthem-of-fury"),
    onBody: wornWord("bare", {
      elite: true,
      sung: true,
      firedAs: "paragon.anthem-of-fury",
    }),
  }),
};
